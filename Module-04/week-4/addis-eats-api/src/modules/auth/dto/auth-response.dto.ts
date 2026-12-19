import { SafeUserDto } from "../../users/entities/user.entities";

export interface TokenPairDto {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface AuthSessionDto extends TokenPairDto {
  user: SafeUserDto;
}
