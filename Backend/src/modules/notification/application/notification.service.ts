import { Injectable, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Notification } from '../domain/notification.entity';
import { SendNotificationDto } from '../dto/send-notification.dto';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { User } from '../../user/domain/user.entity';
import { Content } from '../../content/domain/content.entity';
import { formatTimeAgo } from '../../../common/utils/time-ago.util';
import { RealtimeGateway } from '../../realtime/infra/realtime.gateway';

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @Inject(forwardRef(() => RealtimeGateway))
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async sendContentUploadNotification(creatorId: number, contentId: number, title: string) {
    // Get all active subscriptions for this creator
    const subs = await this.subscriptionRepo.find({ 
      where: { 
        creatorUserId: creatorId, 
        status: 'active',
      },
    });
    if (!subs.length) return { notified: 0 };
    // Create notifications for each subscriber
    const notifications = subs.map(sub => this.notificationRepo.create({
      reciverdFrmUs: sub.subscriberUserId,
      linkTo: `/content/${contentId}`,
      notificationType: 'new_content',
      title,
      message: `New content uploaded by creator you follow.`,
      creatorUserId: creatorId
    }));
    await this.notificationRepo.save(notifications);
    
    // Broadcast notifications to each subscriber in real-time
    for (const notification of notifications) {
      const creator = await this.userRepo.findOneBy({ id: creatorId.toString() });
      const notificationData = {
        id: notification.id,
        isRead: notification.isRead,
        profileUrl: creator?.profileImage || '',
        userName: creator?.username || '',
        note: 'posted new content',
        title: notification.title,
        timeAgo: formatTimeAgo(notification.createdAt),
        linkTo: notification.linkTo || null,
        notificationType: notification.notificationType,
      };
      
      // Get unread count for this user
      const unreadCount = await this.notificationRepo.count({
        where: { reciverdFrmUs: notification.reciverdFrmUs, isRead: false },
      });
      
      this.realtimeGateway.broadcastNotification(
        notification.reciverdFrmUs,
        notificationData,
        unreadCount,
      );
    }
    
    return { notified: notifications.length };
  }

  async sendNotification(dto: SendNotificationDto) {
    const notification = this.notificationRepo.create({
      reciverdFrmUs: dto.reciverdFrmUs,
      notificationType: dto.notificationType,
      title: dto.title,
      message: dto.message,
      linkTo: dto.linkTo,
      creatorUserId: dto.creatorUserId,
    });
    const saved = await this.notificationRepo.save(notification);
    
    // Get sender info for notification display
    let notificationData: any = {
      id: saved.id,
      isRead: saved.isRead,
      title: saved.title,
      timeAgo: formatTimeAgo(saved.createdAt),
      linkTo: saved.linkTo || null,
      notificationType: saved.notificationType,
    };
    
    // Get sender profile info if creatorUserId is provided
    if (saved.creatorUserId) {
      const sender = await this.userRepo.findOneBy({ id: saved.creatorUserId.toString() });
      if (sender) {
        notificationData.profileUrl = sender.profileImage || '';
        notificationData.userName = sender.username || '';
      } else {
        notificationData.profileUrl = '';
        notificationData.userName = '';
      }
    } else {
      notificationData.profileUrl = '';
      notificationData.userName = '';
    }
    
    // Set note based on notification type
    if (saved.notificationType === 'new_content') {
      notificationData.note = 'posted new content';
    } else {
      notificationData.note = saved.message || '';
    }
    
    // Get unread count for this user
    const unreadCount = await this.notificationRepo.count({
      where: { reciverdFrmUs: dto.reciverdFrmUs, isRead: false },
    });
    
    // Broadcast notification in real-time with unread count
    this.realtimeGateway.broadcastNotification(
      dto.reciverdFrmUs,
      notificationData,
      unreadCount,
    );
    
    return saved;
  }

  async getUserNotifications(userId: number) {
    const notifications = await this.notificationRepo.find({ 
      where: { reciverdFrmUs: userId }, 
      order: { createdAt: 'DESC' },
    });
    if (!notifications.length) return [];
    
    // Get all creatorUserIds from notifications
    const creatorIds = notifications
      .map((n) => n.creatorUserId)
      .filter((id): id is number => typeof id === 'number')
      .map((id) => id.toString());

    // Get creators using In operator (replaces deprecated findByIds)
    const creators = creatorIds.length > 0 
      ? await this.userRepo.find({ where: { id: In(creatorIds) } })
      : [];
    return await Promise.all(notifications.map(async n => {
      let creator: User | null = null;
      if (n.notificationType === 'new_content') {
        if (n.creatorUserId) {
          creator = creators.find(u => String(u.id) === String(n.creatorUserId)) || null;
        } else if (n.linkTo) {
          // Try to get contentId from linkTo
          const match = (n.linkTo as string).match(/\/content\/(\d+)/);
          if (match) {
            const content = await this.contentRepo.findOneBy({ id: match[1] });
            if (content) {
              creator = await this.userRepo.findOneBy({ id: content.userId });
            }
          }
        }
      }
      return {
        id: n.id,
        isRead: n.isRead,
        profileUrl: creator?.profileImage || '',
        userName: creator?.username || '',
        note: n.notificationType === 'new_content' ? 'posted new content' : n.message || '',
        title: n.title,
        timeAgo: formatTimeAgo(n.createdAt),
        linkTo: n.linkTo || null,
        notificationType: n.notificationType,
      };
    }));
  }

  async markAsRead(notificationId: number, userId: number) {
    const notification = await this.notificationRepo.findOneBy({ 
      id: notificationId, 
      reciverdFrmUs: userId,
    });
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }
    notification.isRead = true;
    await this.notificationRepo.save(notification);
    
    // Get updated unread count
    const unreadCount = await this.notificationRepo.count({
      where: { reciverdFrmUs: userId, isRead: false },
    });
    
    // Broadcast notification read status and updated unread count
    this.realtimeGateway.broadcastNotificationRead(userId, notificationId, unreadCount);
    
    return { marked: true };
  }

  async markAllAsRead(userId: number) {
    await this.notificationRepo.update({ reciverdFrmUs: userId, isRead: false }, { isRead: true });
    
    // Broadcast updated unread count (should be 0 after marking all as read)
    this.realtimeGateway.broadcastNotificationCountUpdate(userId, 0);
    
    return { markedAll: true };
  }

  async getUnreadCount(userId: number) {
    return this.notificationRepo.count({ where: { reciverdFrmUs: userId, isRead: false } });
  }
}
