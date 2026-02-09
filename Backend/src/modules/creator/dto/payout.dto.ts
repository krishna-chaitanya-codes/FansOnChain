export class PayoutBalance {
  availableBalance: number;
  pendingBalance: number;
  totalEarnings: number;
  minimumPayoutThreshold: number;
  currency: string;
  lastPayoutAt?: Date;
  nextPayoutEligibleAt?: Date;
}

export class PayoutRequestDto {
  amount: number;
  paymentMethod: 'bank_transfer' | 'wallet' | 'check';
  bankDetails?: {
    accountNumber: string;
    accountHolderName: string;
    bankName: string;
    routingNumber?: string;
  };
  walletAddress?: string;
}

export class PayoutDto {
  id: string;
  amount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  paymentMethod: string;
  requestedAt: Date;
  processedAt?: Date;
  fee: number;
  netAmount: number;
  currency: string;
  failureReason?: string;
}

export class PayoutHistoryDto {
  items: PayoutDto[];
  total: number;
  totalAmount: number;
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
