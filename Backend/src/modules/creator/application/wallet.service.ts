import { Injectable } from '@nestjs/common';

@Injectable()
export class WalletService {
  async getWalletBalance(
    walletAddress: string,
    networkType?: string,
  ): Promise<number> {
    if (!walletAddress) return 0;

    return 0;
  }
}
