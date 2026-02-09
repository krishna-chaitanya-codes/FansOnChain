import { Injectable, HttpException, HttpStatus, Inject, forwardRef } from '@nestjs/common';
import axios from 'axios';
import { AdminTokenService } from '../../admin/application/admin-token.service';
@Injectable()
export class TokenPriceService {
   private readonly BIRDEYE_API_URL = 'https://public-api.birdeye.so/defi/price';
  private readonly BIRDEYE_API_KEY = '5ec9ea982d784485af6e2a23dfe4e152';
  private priceCache: Map<string, { price: number; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 1 * 60 * 1000;
  constructor(
    @Inject(forwardRef(() => AdminTokenService))
    private readonly adminTokenService: AdminTokenService,
    ) {}
  private async getTokenAddress(coin: string ): Promise<string> {
    const token = await this.adminTokenService.getTokenBySymbol(coin);
    if (!token) {
      throw new HttpException(
        `Token ${coin} not found in database. Please add it via admin panel.`,
        HttpStatus.NOT_FOUND,
      );
    }
    if (!token.isActive) {
      throw new HttpException(
        `Token ${coin} is not active. Please activate it via admin panel.`,
        HttpStatus.BAD_REQUEST,
      );
    }
    return token.address;
  }
  async getTokenPrice(coin: string): Promise<number> {
    const cached = this.priceCache.get(coin);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.price;
    }
    const tokenAddress = await this.getTokenAddress(coin);
    const maxRetries = 3;
    let lastError: any;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const response = await axios.get(this.BIRDEYE_API_URL, {
          params: { address: tokenAddress },
          headers: {
            'X-API-KEY': this.BIRDEYE_API_KEY,
            'x-chain': 'solana',
          },
          timeout: 10000,
        });
        const tokenPrice = response.data?.data?.value;
        if (!tokenPrice || typeof tokenPrice !== 'number') {
          throw new Error(`${coin} price not found in Birdeye API response`);
        }
        this.priceCache.set(coin, { price: tokenPrice, timestamp: Date.now() });
        return tokenPrice;
      } catch (error) {
        lastError = error;
        if (axios.isAxiosError(error) && error.response?.status === 429) {
          const waitTime = Math.pow(2, attempt) * 1000;
          if (attempt < maxRetries - 1) {
            await new Promise((resolve) => setTimeout(resolve, waitTime));
            continue;
          }
        }
        if (attempt === maxRetries - 1) {
          console.error(`Failed to fetch ${coin} price from Birdeye API after ${maxRetries} attempts`, error)
          if (cached) {
            console.warn(`Using stale cached price for ${coin} due to API error`);
            return cached.price;
          }
          if (axios.isAxiosError(error)) {
            if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
              throw new HttpException(
                `Network error: Could not connect to Birdeye API for ${coin}`,
                HttpStatus.SERVICE_UNAVAILABLE,
              );
            }
            if (error.response) {
              throw new HttpException(
                `Birdeye API returned status ${error.response.status}: ${error.response.statusText}. Please try again in a moment.`,
                HttpStatus.SERVICE_UNAVAILABLE,
              );
            }
            if (error.request) {
              throw new HttpException(
                `No response received from Birdeye API for ${coin}`,
                HttpStatus.SERVICE_UNAVAILABLE,
              );
            }
          }
          throw new HttpException(
            `Could not fetch ${coin} price from Birdeye API. Please try again later.`,
            HttpStatus.SERVICE_UNAVAILABLE,
          );
        }
      }
    }
    throw lastError;
  }
}

