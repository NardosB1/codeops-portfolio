import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { UserEntity } from "../entities/user.entities";
import { CreateUserInput, UserRepository } from "./user.repository.interface";

@Injectable()
export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, UserEntity>();

  async findByEmail(email: string): Promise<UserEntity | null> {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === normalized) {
        return user;
      }
    }
    return null;
  }

  async findById(id: string): Promise<UserEntity | null> {
    return this.users.get(id) ?? null;
  }

  async create(input: CreateUserInput): Promise<UserEntity> {
    const entity: UserEntity = {
      id: randomUUID(),
      email: input.email.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      passwordHash: input.passwordHash,
      roles: [...input.roles],
      isActive: true,
      createdAt: new Date(),
    };
    this.users.set(entity.id, entity);
    return entity;
  }
}
