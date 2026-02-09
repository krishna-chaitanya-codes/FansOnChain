export class EarningsHistoryItem {
  id: string;
  date: Date;
  amount: number;
  type: 'subscription' | 'tip' | 'purchase' | 'referral';
  description: string;
  currency: string;
}

export class EarningsHistoryDto {
  items: EarningsHistoryItem[];
  total: number;
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
