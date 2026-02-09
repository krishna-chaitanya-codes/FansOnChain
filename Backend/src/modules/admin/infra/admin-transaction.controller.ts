import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { AdminTransactionService } from '../application/admin-transaction.service';
import { TransactionFilterDto } from '../dto/transaction-filter.dto';
import {
  AddTransactionNoteDto,
  ResolveTransactionDto,
  RetryTransactionDto,
  RefundTransactionDto,
  UpdateTransactionStatusDto,
} from '../dto/transaction-action.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { TransactionType, TransactionStatus } from '../../transactions/domain/transaction.entity';

/**
 * Admin Transaction Controller
 * Handles all transaction management operations for admins
 */
@Controller('admin/transactions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminTransactionController {
  constructor(
    private readonly adminTransactionService: AdminTransactionService,
  ) {}

  // ==================== LIST & FILTER ENDPOINTS ====================

  /**
   * Get all transactions with advanced filtering
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async getAllTransactions(@Query() filters: TransactionFilterDto) {
    return this.adminTransactionService.getAllTransactions(filters);
  }

  /**
   * Get transaction statistics
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Get('stats')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getTransactionStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.adminTransactionService.getTransactionStats(startDate, endDate);
  }

  /**
   * Get failed transactions
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Get('failed')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getFailedTransactions(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.adminTransactionService.getFailedTransactions(page, pageSize);
  }

  /**
   * Get stuck transactions (success but subscription not activated)
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Get('stuck')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getStuckTransactions(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.adminTransactionService.getStuckTransactions(page, pageSize);
  }

  /**
   * Get transactions by type
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Get('by-type/:type')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getTransactionsByType(
    @Param('type') type: TransactionType,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.adminTransactionService.getTransactionsByType(
      type,
      page,
      pageSize,
    );
  }

  /**
   * Get transactions by status
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Get('by-status/:status')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getTransactionsByStatus(
    @Param('status') status: TransactionStatus,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.adminTransactionService.getTransactionsByStatus(
      status,
      page,
      pageSize,
    );
  }

  /**
   * Get user's full transaction history
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Get('user/:userId')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getUserTransactionHistory(
    @Param('userId') userId: string,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.adminTransactionService.getUserTransactionHistory(
      userId,
      page,
      pageSize,
    );
  }

  /**
   * Get single transaction by ID
   * Accessible by: ADMIN, SUB_ADMIN
   * 
   * Note: This route only matches numeric IDs. Reserved paths like "ledger" 
   * are handled by AdminTransactionLedgerController.
   */
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getTransactionById(@Param('id') id: string) {
    // Prevent route conflict with ledger endpoints and other reserved paths
    const reservedPaths = ['ledger', 'stats', 'failed', 'stuck', 'by-type', 'by-status', 'user', 'notes', 'resolve', 'retry', 'refund', 'status'];
    if (reservedPaths.includes(id.toLowerCase())) {
      throw new NotFoundException(`Transaction not found: ${id}`);
    }
    
    // Validate that ID is numeric (transaction IDs are bigint)
    if (!/^\d+$/.test(id)) {
      throw new NotFoundException(`Invalid transaction ID format: ${id}`);
    }
    
    return this.adminTransactionService.getTransactionById(id);
  }

  // ==================== ACTION ENDPOINTS ====================

  /**
   * Add internal note to a transaction
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Post(':id/notes')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async addTransactionNote(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() dto: AddTransactionNoteDto,
  ) {
    const admin = req.user as JwtPayload;
    return this.adminTransactionService.addTransactionNote(id, admin.sub, dto);
  }

  /**
   * Manually resolve a stuck/failed transaction
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Patch(':id/resolve')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async resolveTransaction(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() dto: ResolveTransactionDto,
  ) {
    const admin = req.user as JwtPayload;
    return this.adminTransactionService.resolveTransaction(id, admin.sub, dto);
  }

  /**
   * Retry a transaction webhook update
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Post(':id/retry')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async retryTransaction(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() dto: RetryTransactionDto,
  ) {
    const admin = req.user as JwtPayload;
    return this.adminTransactionService.retryTransaction(id, admin.sub, dto);
  }

  /**
   * Mark a transaction as refunded
   * Accessible by: ADMIN only (not SUB_ADMIN)
   */
  @Patch(':id/refund')
  @Roles(UserRole.ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async refundTransaction(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() dto: RefundTransactionDto,
  ) {
    const admin = req.user as JwtPayload;
    return this.adminTransactionService.refundTransaction(
      id,
      admin.sub,
      admin.role,
      dto,
    );
  }

  /**
   * Update transaction status
   * Accessible by: ADMIN, SUB_ADMIN
   */
  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async updateTransactionStatus(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() dto: UpdateTransactionStatusDto,
  ) {
    const admin = req.user as JwtPayload;
    return this.adminTransactionService.updateTransactionStatus(
      id,
      admin.sub,
      dto,
    );
  }
}

