import { Role } from "../../../common/interfaces/auth.types";
import { UserEntity } from "../entities/user.entities";

export const USER_REPOSITORY = "USER_REPOSITORY";

export interface CreateUserInput {
  email: string;
  fullName: string;
  passwordHash: string;
  roles: Role[];
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserEntity | null>;
  findById(id: string): Promise<UserEntity | null>;
  create(input: CreateUserInput): Promise<UserEntity>;
}
