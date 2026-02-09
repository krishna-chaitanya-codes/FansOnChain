export class NotificationDto {
  id: string;
  type:
    | 'subscriber'
    | 'content_approved'
    | 'content_rejected'
    | 'payout'
    | 'message'
    | 'milestone'
    | 'system';
  title: string;
  message: string;
  icon?: string;
  actionUrl?: string;
  isRead: boolean;
  createdAt: Date;
  data?: Record<string, unknown>;
}

export class NotificationListDto {
  items: NotificationDto[];
  unreadCount: number;
  total: number;
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
