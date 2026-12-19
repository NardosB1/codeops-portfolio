import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser, Role } from '../../common/interfaces/auth.types';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { FindRestaurantsQueryDto } from './dto/find-restaurants-query.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { RestaurantsService } from './restaurants.service';

@ApiTags('restaurants')
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  // Static route MUST be declared above parameterized (:id) routes
  @Public()
  @Get('open')
  @ApiOperation({ summary: 'List all currently open restaurants' })
  @ApiOkResponse({ description: 'Open restaurants list' })
  findOpen() {
    return this.restaurantsService.findOpen();
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List restaurants with filtering, sorting, and pagination' })
  findAll(@Query() query: FindRestaurantsQueryDto) {
    return this.restaurantsService.findAll(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get a single restaurant by ID' })
  @ApiNotFoundResponse({ description: 'Restaurant not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.restaurantsService.findById(id);
  }

  @Post()
  @Roles(Role.VENDOR, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new restaurant owned by the current vendor' })
  @ApiCreatedResponse({ description: 'Restaurant created' })
  create(
    @Body() dto: CreateRestaurantDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.restaurantsService.create(dto, user);
  }

  @Patch(':id')
  @Roles(Role.VENDOR, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update restaurant details (owner or admin only)' })
  @ApiForbiddenResponse({ description: 'Caller does not own this restaurant' })
  @ApiNotFoundResponse({ description: 'Restaurant not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRestaurantDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.restaurantsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.VENDOR, Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a restaurant (owner or admin only)' })
  @ApiNoContentResponse({ description: 'Restaurant deleted' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.restaurantsService.remove(id, user);
  }

  @Public()
  @Get(':id/menu')
  @ApiOperation({ summary: 'List menu items for a specific restaurant' })
  @ApiNotFoundResponse({ description: 'Parent restaurant not found' })
  getMenu(@Param('id', ParseUUIDPipe) restaurantId: string) {
    return this.restaurantsService.getMenu(restaurantId);
  }

  @Post(':id/menu')
  @Roles(Role.VENDOR, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add a dish to a restaurant menu (owner or admin only)' })
  addMenuItem(
    @Param('id', ParseUUIDPipe) restaurantId: string,
    @Body() dto: CreateMenuItemDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.restaurantsService.addMenuItem(restaurantId, dto, user);
  }

  @Patch(':id/menu/:itemId')
  @Roles(Role.VENDOR, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a menu item (owner or admin only)' })
  updateMenuItem(
    @Param('id', ParseUUIDPipe) restaurantId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() dto: UpdateMenuItemDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.restaurantsService.updateMenuItem(restaurantId, itemId, dto, user);
  }

  @Delete(':id/menu/:itemId')
  @Roles(Role.VENDOR, Role.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a menu item (owner or admin only)' })
  async removeMenuItem(
    @Param('id', ParseUUIDPipe) restaurantId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.restaurantsService.removeMenuItem(restaurantId, itemId, user);
  }
}