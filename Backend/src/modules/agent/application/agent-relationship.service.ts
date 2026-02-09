import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, Or, In } from 'typeorm';
import {
  AgentCreatorRelationship,
  RelationshipStatus,
  RelationshipType,
} from '../domain/agent-creator-relationship.entity';
import { User, UserRole, UserKycStatus } from '../../user/domain/user.entity';
import { SetCreatorTermsDto } from '../dto/set-creator-terms.dto';
import { RequestAgentDto } from '../dto/request-agent.dto';
import { NotificationAgentService } from '../../notification/application/notification-agent.service';
import {
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../../transactions/domain/transaction.entity';
import { EmailService } from '../../email/application/email.service';

export interface AgentOverviewDto {
  activeCreatorsCount: number;
  pendingCreatorsCount: number;
  totalCommissionEarned: number;
  currency: string;
}
@Injectable()
export class AgentRelationshipService {
  constructor(
    @InjectRepository(AgentCreatorRelationship)
    private readonly relationshipRepo: Repository<AgentCreatorRelationship>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @Inject(forwardRef(() => NotificationAgentService))
    private readonly notificationAgentService: NotificationAgentService,
    private readonly emailService: EmailService,
  ) {}

  async createFromReferral(
    creatorId: string,
    agentReferralCode: string,
  ): Promise<AgentCreatorRelationship> {
    const agent = await this.userRepo.findOne({
      where: { referralCode: agentReferralCode, role: UserRole.AGENT },
    });

    if (!agent) {
      throw new NotFoundException('Invalid agent referral code');
    }
    const existing = await this.relationshipRepo.findOne({
      where: { creatorId, status: RelationshipStatus.ACTIVE },
    });

    if (existing) {
      throw new BadRequestException(
        'Creator already has an active agent relationship',
      );
    }
    const relationship = this.relationshipRepo.create({
      agentId: agent.id,
      creatorId,
      relationshipType: RelationshipType.REFERRAL,
      status: RelationshipStatus.PENDING,
    });

    const saved = await this.relationshipRepo.save(relationship);
    const creator = await this.userRepo.findOneBy({ id: creatorId });
    await this.notificationAgentService.notifyAgentOfCreatorSignup({
      agentId: agent.id,
      creatorId,
    });
    if (creator && agent) {
      this.emailService.sendCreatorSignupNotificationToAgent({
        agentEmail: agent.email,
        agentUsername: agent.username || 'Agent',
        creatorUsername: creator.username || 'Creator',
        creatorEmail: creator.email,
        signupDate: new Date(),
      }).catch((error) => {
        console.warn('Failed to send creator signup email to agent:', error);
      });
    }

    return saved;
  }
  async setCreatorTerms(
    agentId: string,
    creatorId: string,
    dto: SetCreatorTermsDto,
  ): Promise<AgentCreatorRelationship> {
    const relationship = await this.relationshipRepo.findOne({
      where: {
        agentId,
        creatorId,
        status: RelationshipStatus.PENDING,
      },
      relations: ['creator'],
    });
    if (!relationship) {
      throw new NotFoundException(
        'Pending relationship not found for this creator',
      );
    }
    relationship.commissionPercent = dto.commissionPercent.toString();
    relationship.lockPeriodMonths = dto.lockPeriodMonths;
    relationship.status = RelationshipStatus.ACTIVE;
    relationship.validUntil = this.calculateValidUntil(dto.lockPeriodMonths);
    const saved = await this.relationshipRepo.save(relationship);
    await this.notificationAgentService.notifyCreatorOfTermsSet({
      agentId,
      creatorId,
      commissionPercent: dto.commissionPercent.toString(),
      lockPeriodMonths: dto.lockPeriodMonths,
    });
    try {
      const [creator, agent] = await Promise.all([
        this.userRepo.findOne({ where: { id: creatorId } }),
        this.userRepo.findOne({ where: { id: agentId } }),
      ]);
      if (creator && agent) {
        this.emailService.sendAgentTermsSetNotification({
          creatorEmail: creator.email,
          creatorUsername: creator.username || creator.email.split('@')[0],
          agentUsername: agent.username || agent.email.split('@')[0],
          commission: dto.commissionPercent,
          lockPeriodMonths: dto.lockPeriodMonths,
          expirationDate: saved.validUntil!,
        }).catch((error) => {
          console.warn('Failed to send agent terms set email:', error);
        });
      }
    } catch (emailError) {
      console.error('Error sending agent terms set email:', emailError);
    }

    return saved;
  }

  /**
   * Get all agents
   */
  async getAllAgents(): Promise<User[]> {
    return await this.userRepo.find({
      where: { role: UserRole.AGENT ,
        kycStatus: UserKycStatus.VERIFIED,
      },
      select: [
        'id',
        'username',
        'firstName',
        'lastName',
        'referralCode',
        'profileImage',
      ],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Creator searches for agents
   */
  async searchAgents(searchTerm: string): Promise<User[]> {
    return await this.userRepo.find({
      where: [
        { username: ILike(`%${searchTerm}%`), role: UserRole.AGENT },
        { firstName: ILike(`%${searchTerm}%`), role: UserRole.AGENT },
        { lastName: ILike(`%${searchTerm}%`), role: UserRole.AGENT },
        { referralCode: searchTerm, role: UserRole.AGENT },
      ],
      select: [
        'id',
        'username',
        'firstName',
        'lastName',
        'referralCode',
        'profileImage',
      ],
      take: 20,
    });
  }
  async creatorRequestAgent(
    creatorId: string,
    dto: RequestAgentDto,
  ): Promise<AgentCreatorRelationship> {
    const existing = await this.relationshipRepo.findOne({
      where: { creatorId, status: RelationshipStatus.ACTIVE },
    });
    if (existing) {
      throw new BadRequestException(
        'You already have an active agent relationship. Please leave your current agent first.',
      );
    }
    const agent = await this.userRepo.findOne({
      where: [
        { username: dto.agentIdentifier, role: UserRole.AGENT },
        { referralCode: dto.agentIdentifier, role: UserRole.AGENT },
        { id: dto.agentIdentifier, role: UserRole.AGENT },
      ],
    }); 
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }
    const pendingRequest = await this.relationshipRepo.findOne({
      where: {
        creatorId,
        agentId: agent.id,
        status: RelationshipStatus.PENDING,
      },
    });
    if (pendingRequest) {
      throw new BadRequestException(
        'You already have a pending request with this agent',
      );
    }
    const relationship = this.relationshipRepo.create({
      agentId: agent.id,
      creatorId,
      relationshipType: RelationshipType.REQUEST,
      status: RelationshipStatus.PENDING,
      proposedCommissionPercent: dto.proposedCommissionPercent.toString(),
      proposedLockPeriodMonths: dto.proposedLockPeriodMonths,
    });
    const saved = await this.relationshipRepo.save(relationship);
    await this.notificationAgentService.notifyAgentOfCreatorRequest({
      agentId: agent.id,
      creatorId,
      proposedCommissionPercent: dto.proposedCommissionPercent.toString(),
      proposedLockPeriodMonths: dto.proposedLockPeriodMonths,
    });
    try {
      const creator = await this.userRepo.findOne({ where: { id: creatorId } });
      
      if (creator && agent) {
        this.emailService.sendCreatorRequestNotificationToAgent({
          agentEmail: agent.email,
          agentUsername: agent.username || agent.email.split('@')[0],
          creatorUsername: creator.username || creator.email.split('@')[0],
          proposedCommission: dto.proposedCommissionPercent,
          proposedLockPeriod: dto.proposedLockPeriodMonths,
        }).catch((error) => {
          console.warn('Failed to send creator request email to agent:', error);
        });
      }
    } catch (emailError) {
      console.error('Error sending creator request email:', emailError);
    }

    return saved;
  }
  async approveCreatorRequest(
    agentId: string,
    relationshipId: string,
    acceptProposal: boolean,
    customTerms?: SetCreatorTermsDto,
  ): Promise<AgentCreatorRelationship> {
    const relationship = await this.relationshipRepo.findOne({
      where: {
        id: relationshipId,
        agentId,
        status: RelationshipStatus.PENDING,
        relationshipType: RelationshipType.REQUEST,
      },
      relations: ['creator'],
    });
    if (!relationship) {
      throw new NotFoundException('Pending request not found');
    }
    if (acceptProposal && relationship.proposedCommissionPercent) {
      relationship.commissionPercent = relationship.proposedCommissionPercent;
      relationship.lockPeriodMonths = relationship.proposedLockPeriodMonths;
    } else if (customTerms) {
      relationship.commissionPercent = customTerms.commissionPercent.toString();
      relationship.lockPeriodMonths = customTerms.lockPeriodMonths;
    } else {
      throw new BadRequestException(
        'Either accept proposal or provide custom terms',
      );
    }
    relationship.status = RelationshipStatus.ACTIVE;
    relationship.validUntil = this.calculateValidUntil(
      relationship.lockPeriodMonths!,
    );
    const saved = await this.relationshipRepo.save(relationship);
    await this.notificationAgentService.notifyCreatorOfApproval({
      agentId,
      creatorId: relationship.creatorId,
      commissionPercent: relationship.commissionPercent!,
      lockPeriodMonths: relationship.lockPeriodMonths!,
    });
    try {
      const [creator, agent] = await Promise.all([
        this.userRepo.findOne({ where: { id: relationship.creatorId } }),
        this.userRepo.findOne({ where: { id: agentId } }),
      ]);
      if (creator && agent) {
        this.emailService.sendAgentApprovalNotification({
          creatorEmail: creator.email,
          creatorUsername: creator.username || creator.email.split('@')[0],
          agentUsername: agent.username || agent.email.split('@')[0],
          commission: Number(relationship.commissionPercent!),
          lockPeriodMonths: relationship.lockPeriodMonths!,
          expirationDate: saved.validUntil!,
        }).catch((error) => {
          console.warn('Failed to send agent approval email:', error);
        });
      }
    } catch (emailError) {
      console.error('Error sending agent approval email:', emailError);
    }

    return saved;
  }
  async rejectCreatorRequest(
    agentId: string,
    relationshipId: string,
  ): Promise<void> {
    const relationship = await this.relationshipRepo.findOne({
      where: {
        id: relationshipId,
        agentId,
        status: RelationshipStatus.PENDING,
      },
    });
    if (!relationship) {
      throw new NotFoundException('Pending request not found');
    }
    const creatorId = relationship.creatorId;
    await this.relationshipRepo.remove(relationship)  
    await this.notificationAgentService.notifyCreatorOfRejection({
      agentId,
      creatorId,
    });
    try {
      const [creator, agent] = await Promise.all([
        this.userRepo.findOne({ where: { id: creatorId } }),
        this.userRepo.findOne({ where: { id: agentId } }),
      ]);
      if (creator && agent) {
        this.emailService.sendAgentRejectionNotification({
          creatorEmail: creator.email,
          creatorUsername: creator.username || creator.email.split('@')[0],
          agentUsername: agent.username || agent.email.split('@')[0],
        }).catch((error) => {
          console.warn('Failed to send agent rejection email:', error);
        });
      }
    } catch (emailError) {
      console.error('Error sending agent rejection email:', emailError);
    }
  }
  async getCreatorAgent(
    creatorId: string,
  ): Promise<AgentCreatorRelationship | null> {
    return await this.relationshipRepo.findOne({
      where: {
        creatorId,
        status: RelationshipStatus.ACTIVE,
      },
      relations: ['agent'],
    });
  }
  async creatorLeaveAgent(creatorId: string): Promise<{ message: string }> {
    const relationship = await this.relationshipRepo.findOne({
      where: {
        creatorId,
        status: RelationshipStatus.ACTIVE,
      },
    });
    if (!relationship) {
      throw new NotFoundException('No active agent relationship found');
    }
    if (!relationship.validUntil) {
      throw new BadRequestException('Invalid relationship - no valid until date');
    }
    const now = new Date();
    if (new Date(relationship.validUntil) > now) {
      const daysRemaining = Math.ceil(
        (new Date(relationship.validUntil).getTime() - now.getTime()) /
          (1000 * 60 * 60 * 24),
      );
      throw new BadRequestException(
        `Cannot leave agent until lock period expires. ${daysRemaining} day(s) remaining.`,
      );
    }
    const agentId = relationship.agentId;
    relationship.status = RelationshipStatus.EXPIRED;
    await this.relationshipRepo.save(relationship);
    await this.notificationAgentService.notifyCreatorLeftAgent({
      agentId,
      creatorId,
    });
    return { message: 'Successfully left agent. You can now join another agent.' };
  }
  async getAgentCreators(agentId: string): Promise<AgentCreatorRelationship[]> {
    return await this.relationshipRepo.find({
      where: {
        agentId,
        status: RelationshipStatus.ACTIVE,
      },
      relations: ['creator'],
      order: { createdAt: 'DESC' },
    });
  } 
  async getPendingCreators(agentId: string): Promise<AgentCreatorRelationship[]> {
    return await this.relationshipRepo.find({
      where: {
        agentId,
        status: RelationshipStatus.PENDING,
      },
      relations: ['creator'],
      order: { createdAt: 'DESC' },
    });
  }
  private calculateValidUntil(lockPeriodMonths: number): Date {
    const date = new Date();
    date.setMonth(date.getMonth() + lockPeriodMonths);
    return date;
  }
  async getAgentOverview(agentId: string): Promise<AgentOverviewDto> {
    const [activeCreatorsCount, pendingCreatorsCount, totalCommissionEarned] =
      await Promise.all([
        this.relationshipRepo.count({
          where: {
            agentId,
            status: RelationshipStatus.ACTIVE,
          },
        }),
        this.relationshipRepo.count({
          where: {
            agentId,
            status: RelationshipStatus.PENDING,
          },
        }),
        this.calculateTotalCommissionEarned(agentId),
      ]); 
    return {
      activeCreatorsCount,
      pendingCreatorsCount,
      totalCommissionEarned,
      currency: 'USD',
    };
  }
  private async calculateTotalCommissionEarned(
    agentId: string,
  ): Promise<number> {
    const activeRelationships = await this.relationshipRepo.find({
      where: {
        agentId,
        status: RelationshipStatus.ACTIVE,
      },
    });
    if (activeRelationships.length === 0) {
      return 0;
    }
    const creatorIds = activeRelationships.map((r) => r.creatorId);
    const transactions = await this.transactionRepo.find({
      where: {
        toId: In(creatorIds),
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
      },
    });
    let totalCommission = 0;
    for (const tx of transactions) {
      if (tx.paymentSplits && tx.paymentSplits.length > 0) {
        const agentSplit = tx.paymentSplits.find(
          (split) => split.recipientType === 'agent' && split.recipientId === agentId,
        );
        if (agentSplit) {
          totalCommission += Number(agentSplit.amountUsd ?? agentSplit.amountCrypto ?? 0);
        }
      }
    } 
    return Math.round(totalCommission * 100) / 100;
  }
  async getAgentEarningsByCreator(agentId: string): Promise<Array<{
    creatorId: string;
    creatorName: string;
    commissionPercent: number;
    totalEarnings: number;
    transactionCount: number;
  }>> {
    const activeRelationships = await this.relationshipRepo.find({
      where: {
        agentId,
        status: RelationshipStatus.ACTIVE,
      },
      relations: ['creator'],
    }); 
    if (activeRelationships.length === 0) {
      return [];
    }
    const result: Array<{
      creatorId: string;
      creatorName: string;
      commissionPercent: number;
      totalEarnings: number;
      transactionCount: number;
    }> = [];
    for (const relationship of activeRelationships) {
      const creatorId = relationship.creatorId;
      const commissionPercent = Number(relationship.commissionPercent ?? 0);
      const transactions = await this.transactionRepo.find({
        where: {
          toId: creatorId,
      status: TransactionStatus.SUCCESS,
      transactionType: In([
        TransactionType.SUBSCRIPTION,
        TransactionType.PPV,
        TransactionType.TIP,
      ]),
        },
      });
      let totalEarnings = 0;
      let transactionCount = 0; 
      for (const tx of transactions) {
        if (tx.paymentSplits && tx.paymentSplits.length > 0) {
          const agentSplit = tx.paymentSplits.find(
            (split) => split.recipientType === 'agent' && split.recipientId === agentId,
          );
          if (agentSplit) {
            totalEarnings += Number(agentSplit.amountUsd ?? agentSplit.amountCrypto ?? 0);
            transactionCount++;
      }
        }
      }
      const creator = relationship.creator;
      const creatorName = creator
        ? `${creator.firstName || ''} ${creator.lastName || ''}`.trim() || creator.username || ''
        : '';
      result.push({
        creatorId,
        creatorName,
        commissionPercent,
        totalEarnings: Math.round(totalEarnings * 100) / 100,
        transactionCount,
      });
      }
    return result.sort((a, b) => b.totalEarnings - a.totalEarnings);
  }
}
