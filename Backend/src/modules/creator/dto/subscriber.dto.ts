export class SubscriberDto {
  id: string;
  username: string;
  email: string;
  profileImage?: string;
  subscribedAt: Date;
  subscriptionTier: string;
  isActive: boolean;
  monthlySpent: number;
  totalSpent: number;
  lastActivityAt: Date;
}

export class SubscriberListDto {
  items: SubscriberDto[];
  total: number;
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
