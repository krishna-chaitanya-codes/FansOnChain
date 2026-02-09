import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UsePipes, ValidationPipe,UseGuards } from '@nestjs/common';
import { WsJwtAuthGuard } from '../../../common/guards/ws-jwt-auth.guard';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@WebSocketGateway({
  namespace: '/realtime',
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;
  async handleConnection(@ConnectedSocket() client: Socket) {
  }
  handleDisconnect(@ConnectedSocket() client: Socket) {
  }
  @SubscribeMessage('join-content')
  @UseGuards(WsJwtAuthGuard)
  handleJoinContent(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { contentId: number | string },
  ) {
    const contentId = typeof data === 'object' && data?.contentId 
      ? String(data.contentId) 
      : String(data);
    const room = `content-${contentId}`;
    client.join(room);
    return { success: true, room };
  }
  @SubscribeMessage('leave-content')
  @UseGuards(WsJwtAuthGuard)
  handleLeaveContent(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { contentId: number | string },
  ) {
    const contentId = typeof data === 'object' && data?.contentId 
      ? String(data.contentId) 
      : String(data);
    const room = `content-${contentId}`;
    client.leave(room);
    return { success: true, room };
  }
  @SubscribeMessage('join-notifications')
  @UseGuards(WsJwtAuthGuard)
  handleJoinNotifications(@ConnectedSocket() client: Socket) {
    const user = client.data.user as JwtPayload;
    const userId = user.sub;
    const room = `user-${userId}`;
    client.join(room);
    return { success: true, room };
  }
  broadcastNewComment(contentId: string | number, comment: any, commentCount?: number) {
    const room = `content-${contentId}`;
    this.server.to(room).emit('new-comment', comment);
    if (commentCount !== undefined) {
      this.server.to(room).emit('comment-count-updated', {
        contentId: String(contentId),
        commentCount,
      });
    }
  }
  broadcastCommentDeleted(contentId: string | number, commentId: number, commentCount?: number) {
    const room = `content-${contentId}`;
    this.server.to(room).emit('comment-deleted', { commentId, contentId });
    if (commentCount !== undefined) {
      this.server.to(room).emit('comment-count-updated', {
        contentId: String(contentId),
        commentCount,
      });
    }
  }
  broadcastCommentLiked(contentId: string | number, data: any) {
    const room = `content-${contentId}`;
    this.server.to(room).emit('comment-liked', data);
  }
  broadcastContentLiked(contentId: string | number, data: any) {
    const room = `content-${contentId}`;
    this.server.to(room).emit('content-liked', data);
  }
  broadcastNotification(userId: number, notification: any, unreadCount?: number) {
    const room = `user-${userId}`;
    this.server.to(room).emit('new-notification', notification);
    if (unreadCount !== undefined) {
      this.server.to(room).emit('notification-count-updated', {
        unreadCount,
      });
    }
  }
  broadcastNotificationRead(userId: number, notificationId: number, unreadCount?: number) {
    const room = `user-${userId}`;
    this.server.to(room).emit('notification-read', { notificationId });
    if (unreadCount !== undefined) {
      this.server.to(room).emit('notification-count-updated', {
        unreadCount,
      });
    }
  }
  broadcastNotificationCountUpdate(userId: number, unreadCount: number) {
    const room = `user-${userId}`;
    this.server.to(room).emit('notification-count-updated', {
      unreadCount,
    });
  }
}

