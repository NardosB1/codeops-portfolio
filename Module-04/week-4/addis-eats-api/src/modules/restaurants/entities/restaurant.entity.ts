export interface RestaurantEntity {
  id: string;
  ownerId: string;
  name: string;
  area: string;
  address: string;
  isOpen: boolean;
  isVerified: boolean;
  imageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}