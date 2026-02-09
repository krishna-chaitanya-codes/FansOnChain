import { Injectable, NotFoundException, BadRequestException, Inject, forwardRef, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Transaction, TransactionType, PaymentSplit, ChainNetwork, TransactionStatus } from '../domain/transaction.entity';
import { CreateTransactionDto } from '../dto/create-transaction.dto';
import { ConfirmPaymentDto, PaymentMethod, CoinType } from '../dto/confirm-payment.dto';
import { User, UserRole } from '../../user/domain/user.entity';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { Content, ContentVisibility } from '../../content/domain/content.entity';
import { SubscriptionTier, SubscriptionBillingCycle } from '../../subscription/domain/subscription-tier.entity';
import { AgentRelationshipService } from '../../agent/application/agent-relationship.service';
import { FollowService } from '../../follow/application/follow.service';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly repository: Repository<Transaction>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    @InjectRepository(Content)
    private readonly contentRepository: Repository<Content>,
    @InjectRepository(SubscriptionTier)
    private readonly subscriptionTierRepository: Repository<SubscriptionTier>,
    private readonly dataSource: DataSource,
    @Inject(forwardRef(() => AgentRelationshipService))
    private readonly agentRelationshipService: AgentRelationshipService,
    private readonly followService: FollowService,
  ) {}

  async create(payload: CreateTransactionDto): Promise<Transaction> {
    // Ensure fromId is provided (should be set by controller from JWT)
    if (!payload.fromId) {
      throw new BadRequestException('From ID (payer) is required');
    }

    // Validate that fromId (sender) and toId (receiver) exist
    const [sender, receiver] = await Promise.all([
      this.userRepository.findOne({ where: { id: payload.fromId } }),
      this.userRepository.findOne({ where: { id: payload.toId } }),
    ]);

    if (!sender) {
      throw new NotFoundException('Sender user not found');
    }

    if (!receiver) {
      throw new NotFoundException('Receiver (creator) not found');
    }

    // CRITICAL: Ensure transactions only flow from fans to creators (not vice versa)
    // Prevent creators from sending money to fans
    if (sender.role === UserRole.CREATOR && receiver.role === UserRole.FAN) {
      throw new BadRequestException(
        'Transactions can only flow from fans to creators, not vice versa',
      );
    }

    // Ensure the sender is a fan (or user) and receiver is a creator
    // Allow FAN or USER roles to send money, but receiver must be CREATOR
    const allowedSenderRoles = [UserRole.FAN, UserRole.USER];
    if (!allowedSenderRoles.includes(sender.role)) {
      throw new BadRequestException(
        'Only fans or users can initiate transactions to creators',
      );
    }

    if (receiver.role !== UserRole.CREATOR) {
      throw new BadRequestException(
        'Transactions can only be sent to creators',
      );
    }

    // Prevent self-transactions
    if (payload.fromId === payload.toId) {
      throw new BadRequestException('Cannot create transaction to yourself');
    }

    // Validate subscriptionId if provided (for subscription transactions)
    if (payload.subscriptionId) {
      if (payload.transactionType !== TransactionType.SUBSCRIPTION) {
        throw new BadRequestException(
          'subscriptionId can only be provided for subscription transactions',
        );
      }
      const subscription = await this.subscriptionRepository.findOne({
        where: { id: Number(payload.subscriptionId) },
      });
      if (!subscription) {
        throw new NotFoundException(
          `Subscription with ID ${payload.subscriptionId} not found`,
        );
      }
      // Verify the subscription belongs to the correct user and creator
      if (
        subscription.subscriberUserId.toString() !== payload.fromId ||
        subscription.creatorUserId.toString() !== payload.toId
      ) {
        throw new BadRequestException(
          'Subscription does not match the transaction sender and receiver',
        );
      }
    }

    // Validate referencedContentId if provided (for PPV transactions)
    if (payload.referencedContentId) {
      if (payload.transactionType !== TransactionType.PPV) {
        throw new BadRequestException(
          'referencedContentId can only be provided for PPV transactions',
        );
      }
      const content = await this.contentRepository.findOne({
        where: { id: payload.referencedContentId },
      });
      if (!content) {
        throw new NotFoundException(
          `Content with ID ${payload.referencedContentId} not found`,
        );
      }
      // Verify the content belongs to the creator
      if (content.userId !== payload.toId) {
        throw new BadRequestException(
          'Content does not belong to the specified creator',
        );
      }
    }

    // Convert paymentSplits DTO to entity format
    const paymentSplits: PaymentSplit[] | null = payload.paymentSplits
      ? payload.paymentSplits.map((split) => ({
          recipientId: split.recipientId ?? null,
          recipientType: split.recipientType,
          amountCrypto: split.amountCrypto,
          amountUsd: split.amountUsd ?? null,
          walletAddress: split.walletAddress,
          txHash: split.txHash ?? null,
          percentage: split.percentage,
          agentRelationshipId: split.agentRelationshipId,
        }))
      : null;

    const entity = this.repository.create({
      fromId: payload.fromId,
      toId: payload.toId,
      transactionType: payload.transactionType,
      totalAmountCrypto: payload.totalAmountCrypto.toString(),
      totalAmountUsd: payload.totalAmountUsd?.toString() ?? null,
      cryptoSymbol: payload.cryptoSymbol,
      paymentSplits: paymentSplits,
      chainNetwork: payload.chainNetwork,
      txHash: payload.txHash,
      fromWallet: payload.fromWallet,
      confirmations: payload.confirmations ?? 0,
      status: payload.status,
      gasFee:
        payload.gasFee !== undefined && payload.gasFee !== null
          ? payload.gasFee.toString()
          : null,
      referencedContentId: payload.referencedContentId ?? null,
      subscriptionId: payload.subscriptionId ?? null,
      tierId: payload.tierId ?? null,
    });

    return this.repository.save(entity);
  }

  async findById(id: string): Promise<Transaction> {
    const tx = await this.repository.findOne({ where: { id } });
    if (!tx) {
      throw new NotFoundException('Transaction not found');
    }
    return tx;
  }

  async findByUser(userId: string): Promise<Transaction[]> {
    return this.repository.find({
      where: { fromId: userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findByCreator(creatorId: string): Promise<Transaction[]> {
    return this.repository.find({
      where: { toId: creatorId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Helper to get creator earnings from a transaction
   * Extracts from paymentSplits JSONB if available
   */
  getCreatorEarningsFromTransaction(tx: Transaction): number {
    if (tx.paymentSplits && tx.paymentSplits.length > 0) {
      const creatorSplit = tx.paymentSplits.find(
        (split) => split.recipientType === 'creator',
      );
      if (creatorSplit) {
        return Number(creatorSplit.amountUsd ?? creatorSplit.amountCrypto ?? 0);
      }
    }
    // Fallback to total amount if no splits
    return Number(tx.totalAmountUsd ?? tx.totalAmountCrypto ?? 0);
  }

  /**
   * Helper to get agent earnings from a transaction
   */
  getAgentEarningsFromTransaction(tx: Transaction): number {
    if (tx.paymentSplits && tx.paymentSplits.length > 0) {
      const agentSplit = tx.paymentSplits.find(
        (split) => split.recipientType === 'agent',
      );
      if (agentSplit) {
        return Number(agentSplit.amountUsd ?? agentSplit.amountCrypto ?? 0);
      }
    }
    return 0;
  }

  /**
   * Helper to get platform fee from a transaction
   */
  getPlatformFeeFromTransaction(tx: Transaction): number {
    if (tx.paymentSplits && tx.paymentSplits.length > 0) {
      const platformSplit = tx.paymentSplits.find(
        (split) => split.recipientType === 'platform',
      );
      if (platformSplit) {
        return Number(platformSplit.amountUsd ?? platformSplit.amountCrypto ?? 0);
      }
    }
    return 0;
  }

  /**
   * Map paymentMethod and coin to ChainNetwork
   */
  private mapToChainNetwork(paymentMethod: PaymentMethod, coin: CoinType): ChainNetwork {
    if (coin === CoinType.SOL) {
      return ChainNetwork.SOLANA;
    }
    
    // For EVM chains, we default to Ethereum
    // In the future, you might want to add a chain parameter to distinguish between Ethereum, Polygon, BSC
    if (paymentMethod === PaymentMethod.EVM) {
      return ChainNetwork.ETHEREUM; // Default to Ethereum for EVM chains
    }
    
    // Default fallback
    return ChainNetwork.SOLANA;
  }

  /**
   * Calculate percentage from amount and total
   */
  private calculatePercentage(amount: number, total: number): number {
    if (total === 0) return 0;
    return (amount / total) * 100;
  }

  /**
   * Confirm payment after frontend has completed all transactions
   * Creates subscription (if applicable) and transaction records
   */
  async confirmPayment(userId: number, dto: ConfirmPaymentDto): Promise<{
    message: string;
    transactionId: string;
    subscriptionId?: number;
  }> {
    // Validate that either tierId (subscription) or contentId (PPV) is provided
    if (!dto.tierId && !dto.contentId) {
      throw new BadRequestException('Either tierId (for subscription) or contentId (for PPV) must be provided');
    }
    if (dto.tierId && dto.contentId) {
      throw new BadRequestException('Cannot provide both tierId and contentId');
    }

    // Validate creator exists and is a creator
    const creator = await this.userRepository.findOne({
      where: { id: dto.creatorId.toString(), role: UserRole.CREATOR },
    });
    if (!creator) {
      throw new NotFoundException('Creator not found');
    }

    // Validate user exists
    const user = await this.userRepository.findOne({
      where: { id: userId.toString() },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Prevent self-transactions
    if (userId === dto.creatorId) {
      throw new BadRequestException('Cannot create transaction to yourself');
    }

    // Calculate total amount from payments
    const totalAmount = dto.payments.creator.amount + dto.payments.admin.amount + (dto.payments.agent?.amount ?? 0);

    // Determine transaction type and validate related entities
    let transactionType: TransactionType;
    let tier: SubscriptionTier | null = null;
    let content: Content | null = null;
    let tierId: string | null = null;
    let contentId: string | null = null;

    if (dto.tierId) {
      transactionType = TransactionType.SUBSCRIPTION;
      tier = await this.subscriptionTierRepository.findOne({
        where: { id: dto.tierId.toString() },
      });
      if (!tier) {
        throw new NotFoundException('Subscription tier not found');
      }
      if (tier.creatorUserId && tier.creatorUserId !== dto.creatorId.toString()) {
        throw new BadRequestException('Subscription tier does not belong to this creator');
      }
      if (!tier.isActive) {
        throw new BadRequestException('This subscription tier is not active');
      }
      tierId = tier.id.toString();
    } else if (dto.contentId) {
      transactionType = TransactionType.PPV;
      content = await this.contentRepository.findOne({
        where: { id: dto.contentId },
      });
      if (!content) {
        throw new NotFoundException('Content not found');
      }
      if (content.userId !== dto.creatorId.toString()) {
        throw new BadRequestException('Content does not belong to this creator');
      }
      if (content.visibilityFor !== ContentVisibility.PPV) {
        throw new BadRequestException('This content is not available for PPV purchase');
      }
      contentId = dto.contentId;

      // Check if already purchased
      const existingPurchase = await this.repository.findOne({
        where: {
          fromId: userId.toString(),
          referencedContentId: contentId,
          transactionType: TransactionType.PPV,
          status: TransactionStatus.SUCCESS,
        },
      });
      if (existingPurchase) {
        throw new ConflictException('You have already purchased this content');
      }
    } else {
      // This should never happen due to validation at the top, but TypeScript needs it
      throw new BadRequestException('Either tierId or contentId must be provided');
    }

    // Get agent relationship if exists
    const agentRelationship = await this.agentRelationshipService.getCreatorAgent(dto.creatorId.toString());
    
    // Convert payments to PaymentSplit format
    const paymentSplits: PaymentSplit[] = [];

    // Creator split
    const creatorPercent = this.calculatePercentage(dto.payments.creator.amount, totalAmount);
    paymentSplits.push({
        recipientId: dto.creatorId.toString(),
        recipientType: 'creator',
      amountCrypto: dto.payments.creator.amount.toFixed(8),
      amountUsd: null, // Frontend doesn't send USD, we can calculate if needed
        walletAddress: dto.payments.creator.walletAddress,
      txHash: null, // All payments are in one transactionHash
      percentage: creatorPercent,
    });

    // Admin split
    const adminPercent = this.calculatePercentage(dto.payments.admin.amount, totalAmount);
    paymentSplits.push({
        recipientId: null,
        recipientType: 'platform',
      amountCrypto: dto.payments.admin.amount.toFixed(8),
        amountUsd: null,
        walletAddress: dto.payments.admin.walletAddress,
      txHash: null,
      percentage: adminPercent,
    });

    // Agent split (if exists)
    if (dto.payments.agent && agentRelationship) {
      const agentPercent = this.calculatePercentage(dto.payments.agent.amount, totalAmount);
      paymentSplits.push({
        recipientId: agentRelationship.agentId,
        recipientType: 'agent',
        amountCrypto: dto.payments.agent.amount.toFixed(8),
        amountUsd: null,
        walletAddress: dto.payments.agent.walletAddress,
        txHash: null,
        percentage: agentPercent,
        agentRelationshipId: agentRelationship.id,
      });
    }

    // Determine chain network from payment method and coin
    // Use creator's coin as reference (all should be same)
    const chainNetwork = this.mapToChainNetwork(dto.paymentMethod, dto.payments.creator.coin);

    // Use database transaction to ensure atomicity
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      let subscriptionId: number | null = null;

      // Handle subscription creation/update
      if (dto.tierId && tier) {
        // Check if there's an existing subscription (active or inactive) for this creator and tier
        const existing = await queryRunner.manager.findOne(Subscription, {
          where: {
            subscriberUserId: userId,
            creatorUserId: dto.creatorId,
            tierId: dto.tierId,
          },
          order: {
            createdAt: 'DESC', // Get the most recent subscription
          },
        });

        // If subscription exists and is active, throw error
        if (existing && existing.status === 'active') {
          throw new ConflictException('Already subscribed to this creator with this tier');
        }

        // Make any other active subscriptions to this creator inactive
        await queryRunner.manager.update(
          Subscription,
          {
            subscriberUserId: userId,
            creatorUserId: dto.creatorId,
            status: 'active',
          },
          {
            status: 'inactive',
            endDate: new Date(),
          },
        );

        // Calculate endDate based on billing cycle
        const startDate = new Date();
        const endDate = this.calculateSubscriptionEndDate(startDate, tier.billingCycle);

        if (existing) {
          // Reactivate existing subscription
          existing.status = 'active';
          existing.startDate = startDate;
          existing.endDate = endDate;
          existing.autoRenew = dto.autoRenew ?? false;
          existing.amountInUsd = tier.priceUsd ?? null;
          existing.txHash = dto.transactionHash;
          
          const savedSubscription = await queryRunner.manager.save(existing);
          subscriptionId = savedSubscription.id;
        } else {
        // Create new subscription
        const subscription = new Subscription();
        subscription.subscriberUserId = userId;
        subscription.creatorUserId = dto.creatorId;
          subscription.tierId = dto.tierId;
        subscription.status = 'active';
        subscription.startDate = startDate;
        subscription.endDate = endDate;
        subscription.autoRenew = dto.autoRenew ?? false;
          subscription.amountInUsd = tier.priceUsd ?? null;
          subscription.txHash = dto.transactionHash;

        const savedSubscription = await queryRunner.manager.save(subscription);
        subscriptionId = savedSubscription.id;
        }
      }

      // Check if transaction hash already exists
      const existingTx = await queryRunner.manager.findOne(Transaction, {
        where: { txHash: dto.transactionHash },
      });
      if (existingTx) {
        throw new ConflictException('Transaction with this hash already exists');
      }

      // Create transaction record
      const transaction = queryRunner.manager.create(Transaction, {
        fromId: userId.toString(),
        toId: dto.creatorId.toString(),
        transactionType: transactionType,
        totalAmountCrypto: totalAmount.toFixed(8),
        totalAmountUsd: null, // Frontend doesn't send USD, can be calculated if needed
        cryptoSymbol: dto.payments.creator.coin,
        paymentSplits: paymentSplits,
        chainNetwork: chainNetwork,
        txHash: dto.transactionHash,
        fromWallet: '', // Frontend doesn't send fromWallet in new format
        confirmations: 0,
        status: TransactionStatus.SUCCESS,
        gasFee: null,
        referencedContentId: contentId,
        subscriptionId: subscriptionId ? subscriptionId.toString() : null,
        tierId: tierId,
      });

      const savedTransaction = await queryRunner.manager.save(transaction);

      // Commit transaction
      await queryRunner.commitTransaction();

      // Auto-follow: Automatically follow creator when subscribing (after transaction commits)
      if (subscriptionId && dto.tierId) {
        try {
          const isAlreadyFollowing = await this.followService.isFollowing(userId, dto.creatorId);
          if (!isAlreadyFollowing) {
            await this.followService.followCreator(userId, { creatorId: dto.creatorId });
          }
        } catch (followError) {
          // Log error but don't fail the subscription if follow fails
          // Subscription is more critical than follow, so we continue
          console.error('Auto-follow failed after subscription creation:', followError);
        }
      }

      return {
        message: dto.tierId ? 'Subscription created successfully' : 'Content purchased successfully',
        transactionId: savedTransaction.id,
        ...(subscriptionId && { subscriptionId }),
      };
    } catch (error) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();
      if (error instanceof ConflictException || error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(
        `Failed to confirm payment: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    } finally {
      // Release query runner
      await queryRunner.release();
    }
  }

  /**
   * Calculate subscription end date based on billing cycle
   * @param startDate - Subscription start date
   * @param billingCycle - Billing cycle (weekly, monthly, yearly)
   * @returns End date for the subscription
   */
  private calculateSubscriptionEndDate(
    startDate: Date,
    billingCycle: SubscriptionBillingCycle,
  ): Date {
    const endDate = new Date(startDate);

    switch (billingCycle) {
      case SubscriptionBillingCycle.WEEKLY:
        endDate.setDate(endDate.getDate() + 7);
        break;
      case SubscriptionBillingCycle.MONTHLY:
        endDate.setMonth(endDate.getMonth() + 1);
        break;
      case SubscriptionBillingCycle.YEARLY:
        endDate.setFullYear(endDate.getFullYear() + 1);
        break;
      default:
        // Default to monthly if unknown
        endDate.setMonth(endDate.getMonth() + 1);
    }

    return endDate;
  }
}
