import { Module } from '@nestjs/common';
import { InMemoryRestaurantRepository } from './repositories/in-memory-restaurant.repository';
import { RESTAURANT_REPOSITORY } from './repositories/restaurant.repository.interface';
import { RestaurantsController } from './restaurants.controller';
import { RestaurantsService } from './restaurants.service';

@Module({
  controllers: [RestaurantsController],
  providers: [
    RestaurantsService,
    {
      provide: RESTAURANT_REPOSITORY,
      useClass: InMemoryRestaurantRepository,
    },
  ],
  exports: [RestaurantsService],
})
export class RestaurantsModule {}