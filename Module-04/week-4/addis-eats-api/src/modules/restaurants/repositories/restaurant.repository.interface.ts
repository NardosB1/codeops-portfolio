import { MenuItemEntity } from '../entities/menu-item.entity';
import { RestaurantEntity } from '../entities/restaurant.entity';

export const RESTAURANT_REPOSITORY = 'RESTAURANT_REPOSITORY';

export interface RestaurantRepository {
  findAllRestaurants(): Promise<RestaurantEntity[]>;
  findRestaurantById(id: string): Promise<RestaurantEntity | null>;
  saveRestaurant(entity: RestaurantEntity): Promise<RestaurantEntity>;
  deleteRestaurant(id: string): Promise<void>;

  findMenuByRestaurantId(restaurantId: string): Promise<MenuItemEntity[]>;
  findMenuItemById(menuItemId: string): Promise<MenuItemEntity | null>;
  saveMenuItem(entity: MenuItemEntity): Promise<MenuItemEntity>;
  deleteMenuItem(menuItemId: string): Promise<void>;
}