import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AdminTransactionLedgerService } from '../application/admin-transaction-ledger.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import { TransactionType, TransactionStatus } from '../../transactions/domain/transaction.entity';

/**
 * Admin Transaction Ledger Controller
 * 
 * Provides virtual ledger views of bundled transactions for admin reporting.
 * Transforms paymentSplits JSONB into normalized ledger rows.
 * 
 * All endpoints are READ-ONLY and do not mutate transaction data.
 */
@Controller('admin/transactions/ledger')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminTransactionLedgerController {
  constructor(
    private readonly ledgerService: AdminTransactionLedgerService,
  ) {}

  /**
   * Get virtual ledger with filtering
   * 
   * Transforms bundled transactions into normalized ledger rows showing:
   * - Fan → Creator payments
   * - Creator → Platform fees
   * - Creator → Agent commissions
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async getLedger(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('transactionType') transactionType?: TransactionType,
    @Query('transactionStatus') transactionStatus?: TransactionStatus,
    @Query('creatorId') creatorId?: string,
    @Query('creatorEmail') creatorEmail?: string,
    @Query('creatorUserId') creatorUserId?: string,
    @Query('agentId') agentId?: string,
    @Query('agentEmail') agentEmail?: string,
    @Query('agentUserId') agentUserId?: string,
    @Query('logicalToRole') logicalToRole?: 'creator' | 'agent' | 'platform',
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    return this.ledgerService.getLedger({
      startDate,
      endDate,
      transactionType,
      transactionStatus,
      creatorId,
      creatorEmail,
      creatorUserId,
      agentId,
      agentEmail,
      agentUserId,
      logicalToRole,
      page: page || 1,
      pageSize: pageSize || 20,
    });
  }

  /**
   * Get agent earnings
   * 
   * Returns total earnings for an agent, broken down by:
   * - Creator (which creators they earned from)
   * - Transaction type (subscription, ppv, tip)
   */
  @Get('agents/:agentId/earnings')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getAgentEarnings(
    @Param('agentId') agentId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.ledgerService.getAgentEarnings(agentId, startDate, endDate);
  }

  /**
   * Get creator earnings
   * 
   * Returns total earnings for a creator, broken down by:
   * - Transaction type (subscription, ppv, tip)
   * - Time period (monthly)
   */
  @Get('creators/:creatorId/earnings')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getCreatorEarnings(
    @Param('creatorId') creatorId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.ledgerService.getCreatorEarnings(creatorId, startDate, endDate);
  }

  /**
   * Get platform fees collected
   * 
   * Returns total platform fees, broken down by:
   * - Time period (daily or monthly)
   * - Transaction type
   */
  @Get('platform/fees')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getPlatformFees(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('groupBy') groupBy?: 'day' | 'month',
  ) {
    return this.ledgerService.getPlatformFees(startDate, endDate, groupBy || 'day');
  }

  /**
   * Get complete money flow for a transaction
   * 
   * Shows the step-by-step flow of money for a single transaction:
   * 1. Fan → Creator (total payment)
   * 2. Creator → Platform (platform fee)
   * 3. Creator → Agent (agent commission, if applicable)
   */
  @Get('flow/:txHash')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getTransactionFlow(@Param('txHash') txHash: string) {
    return this.ledgerService.getTransactionFlow(txHash);
  }
}
