export enum Role {
  CUSTOMER = 'CUSTOMER',
  VENDOR = 'VENDOR',
  COURIER = 'COURIER',
  ADMIN = 'ADMIN',
}

export interface AuthenticatedUser {
  sub: string;
  email: string;
  roles: Role[];
}

export interface JwtAccessPayload extends AuthenticatedUser {
  iss: string;
  iat?: number;
  exp?: number;
}

export interface JwtRefreshPayload {
  sub: string;
  jti: string;
  iss: string;
  iat?: number;
  exp?: number;
}