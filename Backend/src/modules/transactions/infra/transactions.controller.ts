import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
  Req,
  Query,
  Header,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { TransactionsService } from '../application/transactions.service';
import { TransactionsPaymentInfoService } from '../application/transactions-paymentInfo.service';
import { SolanaTransactionService } from '../application/solana-transaction.service';
import { CreateTransactionDto } from '../dto/create-transaction.dto';
import { GetPaymentInfoDto } from '../dto/payment-info.dto';
import { ConfirmPaymentDto } from '../dto/confirm-payment.dto';
import { GenerateQrDto } from '../dto/generate-qr.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { Console } from 'console';

@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly transactionsService: TransactionsService,
    private readonly transactionsPaymentInfoService: TransactionsPaymentInfoService,
    private readonly solanaTransactionService: SolanaTransactionService,
  ) {}
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMine(@Req() req: Request) {
    const user = req.user as JwtPayload;
    return this.transactionsService.findByUser(user.sub);
  }
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  getById(@Param('id') id: string) {
    return this.transactionsService.findById(id);
  }
  @Post('payment-info')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async getPaymentInfo(@Body() dto: GetPaymentInfoDto) {
    return this.transactionsPaymentInfoService.getPaymentInfo(
      dto.creatorId,
      dto.subscriptionTierId,
      dto.contentId,
      dto.coin ,
    );
  }
  @Post('confirm-payment')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async confirmPayment(@Req() req: Request, @Body() dto: ConfirmPaymentDto) {
    const user = req.user as JwtPayload;
    return this.transactionsService.confirmPayment(Number(user.sub), dto);
  }
  private async handleCommissionTx(
    creatorId: string,
    subscriptionTierId: string | undefined,
    contentId: string | undefined,
    coin: string | undefined,
    account: string | undefined,
    reference: string | undefined,
    req: Request | undefined,
    method: string,
  ) {
    const finalAccount = account || (req as any)?.body?.account || (req as any)?.body?.payer;
    const finalReference = reference || this.solanaTransactionService.generateReference();
    if (!creatorId) {
      throw new BadRequestException('creatorId is required');
    }
    const result = await this.solanaTransactionService.buildCommissionTransaction(
      finalReference,
      creatorId,
      subscriptionTierId,
      contentId,
      finalAccount, 
      coin!,
    );
    if (!result?.transaction) {
      throw new BadRequestException('Failed to build transaction');
    }
    const baseUrl = process.env.BASE_URL;
    if (!baseUrl) {
      throw new Error('BASE_URL environment variable is not set');
    }
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    const iconUrl = `${cleanBaseUrl}/assets/icon.png`;
    if (!result.transaction || typeof result.transaction !== 'string') {
      console.error('❌ [CONTROLLER] Invalid transaction in result');
      throw new BadRequestException('Invalid transaction data');
    }
    if (result.transaction.length < 100) {
      console.error('❌ [CONTROLLER] Transaction too short, likely invalid');
      throw new BadRequestException('Transaction data appears to be invalid');
    }
    const response = {
      transaction: result.transaction,
      message: result.message,
      label: result.label,
      icon: iconUrl,
    };
    return response;
  }

  @Get('solana/commission-tx')
  @Header('Content-Type', 'application/json')
  @Header('Access-Control-Allow-Origin', '*')
  @Header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  @Header('Access-Control-Allow-Headers', 'Content-Type')
  async getCommissionTx(
    @Query('creatorId') creatorId: string | undefined,
    @Query('subscriptionTierId') subscriptionTierId?: string,
    @Query('contentId') contentId?: string,
    @Query('coin') coin?: string,
    @Query('account') account?: string, 
    @Query('reference') reference?: string, 
    @Req() req?: Request,
  ) {
    if (!creatorId) {
      throw new BadRequestException('creatorId is required');
    }
    const accountForRequest = account || '11111111111111111111111111111111'; 
    try {
      return await this.handleCommissionTx(
        creatorId,
        subscriptionTierId,
        contentId,
        coin,
        accountForRequest, 
        reference, 
        req,
        'GET',
      );
    } catch (error) {
      console.error('❌ [GET] Error in /transactions/solana/commission-tx:', error);
      throw error;
    }
  }
  @Post('solana/commission-tx')
  @Header('Content-Type', 'application/json')
  @Header('Access-Control-Allow-Origin', '*')
  @Header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  @Header('Access-Control-Allow-Headers', 'Content-Type, Authorization, ngrok-skip-browser-warning')
  async postCommissionTx(
    @Query('creatorId') queryCreatorId: string | undefined,
    @Query('subscriptionTierId') querySubscriptionTierId?: string,
    @Query('contentId') queryContentId?: string,
    @Query('coin') queryCoin?: string,
    @Query('account') queryAccount?: string,
    @Query('reference') queryReference?: string, 
    @Body() body?: any,
    @Req() req?: Request,
  ) {
    const creatorId = queryCreatorId || body?.creatorId || body?.account?.creatorId;
    const subscriptionTierId = querySubscriptionTierId || body?.subscriptionTierId;
    const contentId = queryContentId || body?.contentId;
    const coin = queryCoin || body?.coin;
    const account = queryAccount || body?.account || body?.payer;
    const reference = queryReference;

    if (!creatorId) {
      throw new BadRequestException('creatorId is required');
    }
    return this.handleCommissionTx(
      creatorId,
      subscriptionTierId,
      contentId,
      coin,
      account,
      reference, 
      req,
      'POST',
    );
  }
  @Post('generate-qr')
  @Header('Content-Type', 'application/json')
  @Header('Access-Control-Allow-Origin', '*')
  @Header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  @Header('Access-Control-Allow-Headers', 'Content-Type')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async generateQr(@Body() dto: GenerateQrDto) {
    if (!dto.subscriptionTierId && !dto.contentId) {
      throw new BadRequestException('Either subscriptionTierId or contentId must be provided');
    }
    if (dto.subscriptionTierId && dto.contentId) {
      throw new BadRequestException('Cannot provide both subscriptionTierId and contentId');
    }
    const reference = this.solanaTransactionService.generateReference();
    const selectedCoin = dto?.coin ;
    const baseUrl = process.env.BASE_URL;
    
    if (!baseUrl) {
      throw new Error('BASE_URL environment variable is not set');
    }
    const cleanBackendUrl = baseUrl.replace(/\/$/, '');
    const params = new URLSearchParams({
      reference,
      creatorId: dto.creatorId,
      coin: selectedCoin!,
    });
    if (dto.subscriptionTierId) {
      params.append('subscriptionTierId', dto.subscriptionTierId);
    }
    if (dto.contentId) {
      params.append('contentId', dto.contentId);
    }
    if (dto.amount) {
      params.append('amount', dto.amount);
    }

    const transactionUrl = `${cleanBackendUrl}/transactions/solana/commission-tx?${params.toString()}`;
    const solanaPayUrl = `solana:${encodeURIComponent(transactionUrl)}`;
    return {
      qrUrl: solanaPayUrl,
      reference: reference,
      transactionUrl: transactionUrl, 
    };
  }
  @Get('solana/verify')
  async verifyTransaction(@Query('signature') signature: string) {
    return this.solanaTransactionService.verifyTransaction(signature);
  }
  @Get('solana/transaction')
  async getTransaction(@Query('signature') signature: string) {
    return this.solanaTransactionService.getTransaction(signature);
  }
  @Get('solana/status')
  @Header('Content-Type', 'application/json')
  @Header('Access-Control-Allow-Origin', '*')
  @Header('Access-Control-Allow-Methods', 'GET, OPTIONS')
  @Header('Access-Control-Allow-Headers', 'Content-Type')
  async checkTransactionStatus(@Query('reference') reference: string) {
    if (!reference) {
      throw new BadRequestException('reference query parameter is required');
    }
    return this.solanaTransactionService.checkTransactionByReference(reference);
  }
}
