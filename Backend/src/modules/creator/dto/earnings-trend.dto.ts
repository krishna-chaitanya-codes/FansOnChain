export class EarningsTrendDataPoint {
  date: Date;
  amount: number;
  currency: string;
  subscribers?: number; // Optional subscriber count for this period
}

export class EarningsTrendDto {
  period: 'weekly' | 'monthly' | 'yearly';
  data: EarningsTrendDataPoint[];
  totalAmount: number;
  averageAmount: number;
  highestAmount: number;
  lowestAmount: number;
  monthlySubscribersGained: number;
  monthlySubscribersLost: number;
  currentSubscriberTotal: number;
  monthlyEarnings: number;
}
