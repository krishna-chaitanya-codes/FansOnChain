import { Controller, Post, Body, Get, Param, UseGuards, Req } from '@nestjs/common';
import { NotificationService } from '../application/notification.service';
import { SendNotificationDto } from '../dto/send-notification.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import type { Request } from 'express';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@Controller('notification')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post('send')
  async send(@Body() dto: SendNotificationDto) {
    return this.notificationService.sendNotification(dto);
  }

  @Get('user')
  @UseGuards(JwtAuthGuard)
  async getUserNotifications(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.notificationService.getUserNotifications(Number(jwt.sub));
  }

@Post('mark-read/:id')
  @UseGuards(JwtAuthGuard)
  async markAsRead(@Req() req: Request, @Param('id') id: number) {
    const jwt = req.user as JwtPayload;
    return this.notificationService.markAsRead(id, Number(jwt.sub));
  }

  @Post('mark-all-read')
  @UseGuards(JwtAuthGuard)
  async markAllAsRead(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.notificationService.markAllAsRead(Number(jwt.sub));
  }

  @Get('unread-count')
  @UseGuards(JwtAuthGuard)
  async getUnreadCount(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.notificationService.getUnreadCount(Number(jwt.sub));
  }
}
