import { Role } from '../../../common/interfaces/auth.types';

export interface UserEntity {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  roles: Role[];
  isActive: boolean;
  createdAt: Date;
}

export interface SafeUserDto {
  id: string;
  email: string;
  fullName: string;
  roles: Role[];
  isActive: boolean;
  createdAt: Date;
}

export function toSafeUser(user: UserEntity): SafeUserDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    roles: user.roles,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}