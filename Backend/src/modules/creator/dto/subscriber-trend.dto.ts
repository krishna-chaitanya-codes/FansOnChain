export class SubscriberTrendDataPoint {
  date: Date;
  newSubscribers: number;
  churnedSubscribers: number;
  totalSubscribers: number;
}

export class SubscriberTrendDto {
  period: 'weekly' | 'monthly' | 'yearly';
  data: SubscriberTrendDataPoint[];
  currentTotal: number;
  newSubscribersTotal: number;
  churnedTotal: number;
  growthRate: number;
}
