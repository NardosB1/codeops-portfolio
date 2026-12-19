export interface MenuItemEntity {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  priceCents: number; // Stored in integer santim
  isAvailable: boolean;
  aiTags: string[];
  imageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}