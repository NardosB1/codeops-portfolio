import { Injectable } from '@nestjs/common';
import { MenuItemEntity } from '../entities/menu-item.entity';
import { RestaurantEntity } from '../entities/restaurant.entity';
import { RestaurantRepository } from './restaurant.repository.interface';

@Injectable()
export class InMemoryRestaurantRepository implements RestaurantRepository {
  private readonly restaurants = new Map<string, RestaurantEntity>();
  private readonly menuItems = new Map<string, MenuItemEntity>();

  async findAllRestaurants(): Promise<RestaurantEntity[]> {
    return Array.from(this.restaurants.values());
  }

  async findRestaurantById(id: string): Promise<RestaurantEntity | null> {
    return this.restaurants.get(id) ?? null;
  }

  async saveRestaurant(entity: RestaurantEntity): Promise<RestaurantEntity> {
    this.restaurants.set(entity.id, entity);
    return entity;
  }

  async deleteRestaurant(id: string): Promise<void> {
    this.restaurants.delete(id);
    for (const [itemId, item] of this.menuItems.entries()) {
      if (item.restaurantId === id) {
        this.menuItems.delete(itemId);
      }
    }
  }

  async findMenuByRestaurantId(restaurantId: string): Promise<MenuItemEntity[]> {
    return Array.from(this.menuItems.values()).filter(
      (item) => item.restaurantId === restaurantId,
    );
  }

  async findMenuItemById(menuItemId: string): Promise<MenuItemEntity | null> {
    return this.menuItems.get(menuItemId) ?? null;
  }

  async saveMenuItem(entity: MenuItemEntity): Promise<MenuItemEntity> {
    this.menuItems.set(entity.id, entity);
    return entity;
  }

  async deleteMenuItem(menuItemId: string): Promise<void> {
    this.menuItems.delete(menuItemId);
  }
}