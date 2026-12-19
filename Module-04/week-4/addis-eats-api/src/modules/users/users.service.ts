import { Inject, Injectable } from "@nestjs/common";
import { UserEntity } from "./entities/user.entities";
import {
  CreateUserInput,
  USER_REPOSITORY,
  UserRepository,
} from "./repositories/user.repository.interface";

@Injectable()
export class UsersService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepo: UserRepository,
  ) {}

  findByEmail(email: string): Promise<UserEntity | null> {
    return this.userRepo.findByEmail(email);
  }

  findById(id: string): Promise<UserEntity | null> {
    return this.userRepo.findById(id);
  }

  create(input: CreateUserInput): Promise<UserEntity> {
    return this.userRepo.create(input);
  }
}
