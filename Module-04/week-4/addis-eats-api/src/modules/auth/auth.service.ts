import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as argon2 from "argon2";
import { randomUUID } from "node:crypto";
import { JWT_ISSUER } from "../../common/guards/jwt-auth.guards";
import {
  JwtAccessPayload,
  JwtRefreshPayload,
  Role,
} from "../../common/interfaces/auth.types";
import {
  SafeUserDto,
  toSafeUser,
  UserEntity,
} from "../users/entities/user.entities";
import { UsersService } from "../users/users.service";
import { AuthSessionDto, TokenPairDto } from "./dto/auth-response.dto";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import {
  REFRESH_TOKEN_REPOSITORY,
  RefreshTokenRepository,
} from "./repositories/refresh-token.repository.interface";

const ACCESS_TTL_SECONDS = 15 * 60; // 15 minutes
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepo: RefreshTokenRepository,
  ) {}

  async register(dto: RegisterDto): Promise<SafeUserDto> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException("Unable to register with the provided email");
    }

    const passwordHash = await argon2.hash(dto.password);
    const assignedRole = dto.role ?? Role.CUSTOMER;

    const user = await this.usersService.create({
      email: dto.email,
      fullName: dto.fullName,
      passwordHash,
      roles: [assignedRole],
    });

    return toSafeUser(user);
  }

  async login(dto: LoginDto): Promise<AuthSessionDto> {
    const user = await this.usersService.findByEmail(dto.email);
    // Collapse "no such user" and "wrong password" into a single error (anti-enumeration)
    const valid =
      user !== null &&
      user.isActive &&
      (await argon2.verify(user.passwordHash, dto.password));

    if (!valid) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const tokens = await this.issueTokenPair(user);
    return { ...tokens, user: toSafeUser(user) };
  }

  async refresh(refreshToken: string): Promise<TokenPairDto> {
    const payload = await this.verifyRefreshJwt(refreshToken);
    const record = await this.refreshTokenRepo.findByJti(payload.jti);

    if (!record || record.userId !== payload.sub) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    // Reuse detection: a previously revoked token was replayed -> revoke all sessions
    if (record.revokedAt !== null) {
      await this.refreshTokenRepo.revokeAllForUser(record.userId);
      throw new UnauthorizedException(
        "Refresh token reuse detected. All sessions revoked.",
      );
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      await this.refreshTokenRepo.markRevoked(record.jti);
      throw new UnauthorizedException("Refresh token expired");
    }

    const hashMatches = await argon2.verify(record.tokenHash, refreshToken);
    if (!hashMatches) {
      await this.refreshTokenRepo.revokeAllForUser(record.userId);
      throw new UnauthorizedException("Invalid refresh token");
    }

    const user = await this.usersService.findById(record.userId);
    if (!user || !user.isActive) {
      await this.refreshTokenRepo.revokeAllForUser(record.userId);
      throw new UnauthorizedException("Account is inactive or not found");
    }

    // Rotate: issue new pair, then revoke the old refresh token linked to the new jti
    const newJti = randomUUID();
    const tokens = await this.issueTokenPair(user, newJti);
    await this.refreshTokenRepo.markRevoked(record.jti, newJti);
    return tokens;
  }

  async logout(userId: string): Promise<{ loggedOut: true }> {
    await this.refreshTokenRepo.revokeAllForUser(userId);
    return { loggedOut: true };
  }

  private async issueTokenPair(
    user: UserEntity,
    forcedJti?: string,
  ): Promise<TokenPairDto> {
    const accessSecret =
      this.configService.getOrThrow<string>("JWT_ACCESS_SECRET");
    const refreshSecret =
      this.configService.getOrThrow<string>("JWT_REFRESH_SECRET");
    const jti = forcedJti ?? randomUUID();

    const accessPayload: JwtAccessPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      iss: JWT_ISSUER,
    };

    const refreshPayload: JwtRefreshPayload = {
      sub: user.id,
      jti,
      iss: JWT_ISSUER,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: accessSecret,
        algorithm: "HS256",
        expiresIn: ACCESS_TTL_SECONDS,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: refreshSecret,
        algorithm: "HS256",
        expiresIn: "7d",
      }),
    ]);

    const tokenHash = await argon2.hash(refreshToken);
    await this.refreshTokenRepo.save({
      jti,
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      revokedAt: null,
      replacedByJti: null,
      createdAt: new Date(),
    });

    return {
      accessToken,
      refreshToken,
      expiresInSeconds: ACCESS_TTL_SECONDS,
    };
  }

  private async verifyRefreshJwt(token: string): Promise<JwtRefreshPayload> {
    try {
      const refreshSecret =
        this.configService.getOrThrow<string>("JWT_REFRESH_SECRET");
      return await this.jwtService.verifyAsync<JwtRefreshPayload>(token, {
        secret: refreshSecret,
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
      });
    } catch {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }
  }
}
