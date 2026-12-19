import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AuthenticatedUser, Role } from '../../common/interfaces/auth.types';
import { Page } from '../../common/interfaces/pagination.types';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { FindRestaurantsQueryDto } from './dto/find-restaurants-query.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { MenuItemEntity } from './entities/menu-item.entity';
import { RestaurantEntity } from './entities/restaurant.entity';
import {
  RESTAURANT_REPOSITORY,
  RestaurantRepository,
} from './repositories/restaurant.repository.interface';

@Injectable()
export class RestaurantsService {
  constructor(
    @Inject(RESTAURANT_REPOSITORY)
    private readonly repo: RestaurantRepository,
  ) {}

  async create(
    dto: CreateRestaurantDto,
    actor: AuthenticatedUser,
  ): Promise<RestaurantEntity> {
    const now = new Date();
    const entity: RestaurantEntity = {
      id: randomUUID(),
      ownerId: actor.sub,
      name: dto.name.trim(),
      area: dto.area.trim(),
      address: dto.address.trim(),
      isOpen: dto.isOpen ?? true,
      isVerified: actor.roles.includes(Role.ADMIN),
      imageUrl: null,
      createdAt: now,
      updatedAt: now,
    };
    return this.repo.saveRestaurant(entity);
  }

  async findAll(query: FindRestaurantsQueryDto): Promise<Page<RestaurantEntity>> {
    // 1. Filter first
    let rows = await this.repo.findAllRestaurants();
    if (query.area) {
      const targetArea = query.area.trim().toLowerCase();
      rows = rows.filter((r) => r.area.toLowerCase() === targetArea);
    }
    if (query.isOpen !== undefined) {
      const expectedOpen = query.isOpen === 'true';
      rows = rows.filter((r) => r.isOpen === expectedOpen);
    }

    // 2. Sort a copy (never mutate the backing store in place)
    rows = [...rows].sort((a, b) => a[query.sort].localeCompare(b[query.sort]));

    // 3. Count total before slicing, then paginate
    const total = rows.length;
    const items = rows.slice(query.offset, query.offset + query.limit);

    return { items, total, limit: query.limit, offset: query.offset };
  }

  async findOpen(): Promise<RestaurantEntity[]> {
    const rows = await this.repo.findAllRestaurants();
    return rows.filter((r) => r.isOpen);
  }

  async findById(id: string): Promise<RestaurantEntity> {
    const restaurant = await this.repo.findRestaurantById(id);
    if (!restaurant) {
      throw new NotFoundException(`Restaurant ${id} not found`);
    }
    return restaurant;
  }

  async update(
    id: string,
    dto: UpdateRestaurantDto,
    actor: AuthenticatedUser,
  ): Promise<RestaurantEntity> {
    const restaurant = await this.findById(id);
    this.assertOwnershipOrAdmin(restaurant, actor);

    const updated: RestaurantEntity = {
      ...restaurant,
      name: dto.name !== undefined ? dto.name.trim() : restaurant.name,
      area: dto.area !== undefined ? dto.area.trim() : restaurant.area,
      address: dto.address !== undefined ? dto.address.trim() : restaurant.address,
      isOpen: dto.isOpen !== undefined ? dto.isOpen : restaurant.isOpen,
      updatedAt: new Date(),
    };
    return this.repo.saveRestaurant(updated);
  }

  async remove(id: string, actor: AuthenticatedUser): Promise<void> {
    const restaurant = await this.findById(id);
    this.assertOwnershipOrAdmin(restaurant, actor);
    await this.repo.deleteRestaurant(id);
  }

  async getMenu(restaurantId: string): Promise<MenuItemEntity[]> {
    // Validate parent existence first so unknown IDs return 404, not []
    await this.findById(restaurantId);
    return this.repo.findMenuByRestaurantId(restaurantId);
  }

  async addMenuItem(
    restaurantId: string,
    dto: CreateMenuItemDto,
    actor: AuthenticatedUser,
  ): Promise<MenuItemEntity> {
    const restaurant = await this.findById(restaurantId);
    this.assertOwnershipOrAdmin(restaurant, actor);

    const now = new Date();
    const item: MenuItemEntity = {
      id: randomUUID(),
      restaurantId,
      name: dto.name.trim(),
      description: dto.description?.trim() ?? '',
      priceCents: dto.priceCents,
      isAvailable: dto.isAvailable ?? true,
      aiTags: [],
      imageUrl: null,
      createdAt: now,
      updatedAt: now,
    };
    return this.repo.saveMenuItem(item);
  }

  async updateMenuItem(
    restaurantId: string,
    menuItemId: string,
    dto: UpdateMenuItemDto,
    actor: AuthenticatedUser,
  ): Promise<MenuItemEntity> {
    const restaurant = await this.findById(restaurantId);
    this.assertOwnershipOrAdmin(restaurant, actor);

    const item = await this.repo.findMenuItemById(menuItemId);
    if (!item || item.restaurantId !== restaurantId) {
      throw new NotFoundException(`Menu item ${menuItemId} not found`);
    }

    const updated: MenuItemEntity = {
      ...item,
      name: dto.name !== undefined ? dto.name.trim() : item.name,
      description:
        dto.description !== undefined ? dto.description.trim() : item.description,
      priceCents: dto.priceCents !== undefined ? dto.priceCents : item.priceCents,
      isAvailable:
        dto.isAvailable !== undefined ? dto.isAvailable : item.isAvailable,
      updatedAt: new Date(),
    };
    return this.repo.saveMenuItem(updated);
  }

  async removeMenuItem(
    restaurantId: string,
    menuItemId: string,
    actor: AuthenticatedUser,
  ): Promise<void> {
    const restaurant = await this.findById(restaurantId);
    this.assertOwnershipOrAdmin(restaurant, actor);

    const item = await this.repo.findMenuItemById(menuItemId);
    if (!item || item.restaurantId !== restaurantId) {
      throw new NotFoundException(`Menu item ${menuItemId} not found`);
    }

    await this.repo.deleteMenuItem(menuItemId);
  }

  async findMenuItemById(menuItemId: string): Promise<MenuItemEntity | null> {
    return this.repo.findMenuItemById(menuItemId);
  }

  private assertOwnershipOrAdmin(
    restaurant: RestaurantEntity,
    actor: AuthenticatedUser,
  ): void {
    const isAdmin = actor.roles.includes(Role.ADMIN);
    if (!isAdmin && restaurant.ownerId !== actor.sub) {
      throw new ForbiddenException('You do not own this restaurant');
    }
  }
}