import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";
import { JWT_ISSUER } from "../../common/guards/jwt-auth.guards";
import {
  AuthenticatedUser,
  JwtAccessPayload,
} from "../../common/interfaces/auth.types";
import { OrderEntity } from "../orders/entities/order.entity";

interface AuthedSocket extends Socket {
  data: { user?: AuthenticatedUser };
}

@WebSocketGateway({
  namespace: "/ws/orders",
  cors: { origin: true, credentials: true },
})
export class OrdersGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  private server!: Server;

  private readonly logger = new Logger(OrdersGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async handleConnection(client: AuthedSocket): Promise<void> {
    const token =
      (client.handshake.auth?.token as string | undefined) ??
      this.extractBearer(client.handshake.headers.authorization);

    if (!token) {
      this.logger.warn(`WS rejected (missing token): ${client.id}`);
      client.disconnect(true);
      return;
    }

    try {
      const secret = this.configService.getOrThrow<string>("JWT_ACCESS_SECRET");
      const payload = await this.jwtService.verifyAsync<JwtAccessPayload>(
        token,
        {
          secret,
          algorithms: ["HS256"],
          issuer: JWT_ISSUER,
        },
      );

      client.data.user = {
        sub: payload.sub,
        email: payload.email,
        roles: payload.roles,
      };
      // Automatically join a private user room for personal notifications
      await client.join(`user:${payload.sub}`);
      this.logger.log(`WS connected: ${client.id} (user=${payload.sub})`);
    } catch {
      this.logger.warn(`WS rejected (invalid token): ${client.id}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthedSocket): void {
    this.logger.log(`WS disconnected: ${client.id}`);
  }

  @SubscribeMessage("order.subscribe")
  async handleSubscribe(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: { orderId: string },
  ): Promise<{ subscribed: boolean; orderId?: string }> {
    if (!client.data.user || !payload?.orderId) {
      return { subscribed: false };
    }
    const room = `order:${payload.orderId}`;
    await client.join(room);
    return { subscribed: true, orderId: payload.orderId };
  }

  emitOrderStatusChanged(order: OrderEntity): void {
    const eventPayload = {
      orderId: order.id,
      status: order.status,
      courierId: order.courierId,
      updatedAt: order.updatedAt.toISOString(),
    };
    this.server
      .to(`order:${order.id}`)
      .emit("order.status_changed", eventPayload);
    this.server
      .to(`user:${order.customerId}`)
      .emit("order.status_changed", eventPayload);
  }

  emitCourierAssigned(order: OrderEntity): void {
    if (!order.courierId) return;
    const eventPayload = {
      orderId: order.id,
      courierId: order.courierId,
      status: order.status,
      updatedAt: order.updatedAt.toISOString(),
    };
    this.server
      .to(`user:${order.courierId}`)
      .emit("order.assigned", eventPayload);
    this.server.to(`order:${order.id}`).emit("order.assigned", eventPayload);
  }

  private extractBearer(header?: string): string | undefined {
    if (!header) return undefined;
    const [scheme, token] = header.split(" ");
    return scheme === "Bearer" && token ? token : undefined;
  }
}
