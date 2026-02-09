import {
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { FanTransactionHistoryService } from '../application/fan-transaction-history.service';
import { TransactionType } from '../domain/transaction.entity';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

class GetTransactionHistoryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number = 20;

  @IsOptional()
  @IsEnum(TransactionType)
  transactionType?: TransactionType;
}

/**
 * Fan Transaction History Controller
 * Handles endpoints for fans to view their transaction history
 * Accessible by: Authenticated users (fans)
 */
@Controller('fan/transactions')
@UseGuards(JwtAuthGuard)
export class FanTransactionHistoryController {
  constructor(
    private readonly fanTransactionHistoryService: FanTransactionHistoryService,
  ) {}

  /**
   * Get transaction history for the authenticated fan
   * GET /fan/transactions/history
   *
   * Query Parameters:
   * - page: Page number (default: 1)
   * - pageSize: Items per page (default: 20)
   * - transactionType: Filter by type (subscription, ppv, tip)
   *
   * Returns:
   * - List of transactions with creator info, amounts, dates
   * - Includes subscription and PPV details
   */
  @Get('history')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async getTransactionHistory(
    @Req() req: Request,
    @Query() query: GetTransactionHistoryQueryDto,
  ) {
    const user = req.user as JwtPayload;
    return this.fanTransactionHistoryService.getTransactionHistory(
      user.sub,
      query.page,
      query.pageSize,
      query.transactionType,
    );
  }

  /**
   * Get transaction statistics for the authenticated fan
   * GET /fan/transactions/stats
   *
   * Returns:
   * - Total transactions count
   * - Total spent (crypto and USD)
   * - Count by transaction type (subscriptions, PPV, tips)
   */
  @Get('stats')
  async getTransactionStats(@Req() req: Request) {
    const user = req.user as JwtPayload;
    return this.fanTransactionHistoryService.getTransactionStats(user.sub);
  }
}

