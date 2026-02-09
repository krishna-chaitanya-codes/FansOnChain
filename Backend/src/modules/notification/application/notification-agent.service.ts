import {
  Injectable,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../user/domain/user.entity';
import { NotificationService } from './notification.service';

export enum AgentNotificationType {
  CREATOR_SIGNUP_REFERRAL = 'creator_signup_referral',
  AGENT_SET_TERMS = 'agent_set_terms',
  CREATOR_REQUEST_AGENT = 'creator_request_agent',
  AGENT_APPROVED_REQUEST = 'agent_approved_request',
  AGENT_REJECTED_REQUEST = 'agent_rejected_request',
  LOCK_PERIOD_EXPIRED = 'lock_period_expired',
  CREATOR_LEFT = 'creator_left',
  LEFT_AGENT = 'left_agent',
}

export interface AgentNotificationData {
  agentId: string;
  creatorId: string;
  agentName?: string;
  creatorUsername?: string;
  commissionPercent?: string;
  lockPeriodMonths?: number;
  proposedCommissionPercent?: string;
  proposedLockPeriodMonths?: number;
}

@Injectable()
export class NotificationAgentService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @Inject(forwardRef(() => NotificationService))
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Unified method to send agent-creator notifications
   * Similar to sendContentUploadNotification - simple and clean!
   */
  async sendAgentNotification(
    recipientId: number,
    notificationType: AgentNotificationType | string,
    title: string,
    message: string,
    linkTo: string,
    senderUserId?: number,
  ): Promise<void> {
    await this.notificationService.sendNotification({
      reciverdFrmUs: recipientId,
      notificationType,
      title,
      message,
      linkTo,
      creatorUserId: senderUserId,
    });
  }

  /**
   * 1. Creator Signs Up via Referral - Notify Agent
   */
  async notifyAgentOfCreatorSignup(data: AgentNotificationData): Promise<void> {
    const creator = await this.userRepo.findOneBy({ id: data.creatorId });
    const creatorUsername = creator?.username || 'A creator';

    await this.sendAgentNotification(
      Number(data.agentId),
      AgentNotificationType.CREATOR_SIGNUP_REFERRAL,
      'New Creator Signup',
      `@${creatorUsername} signed up using your referral link. Set commission and lock period to activate the relationship.`,
      '/agent/pending-creators',
      Number(data.creatorId),
    );
  }

  /**
   * 2. Agent Sets Terms (Referral) - Notify Creator
   */
  async notifyCreatorOfTermsSet(data: AgentNotificationData): Promise<void> {
    const agent = await this.userRepo.findOneBy({ id: data.agentId });
    const agentName = agent
      ? `${agent.firstName || ''} ${agent.lastName || ''}`.trim() || agent.username
      : 'Your agent';

    await this.sendAgentNotification(
      Number(data.creatorId),
      AgentNotificationType.AGENT_SET_TERMS,
      'Agent Terms Set',
      `Your agent ${agentName} has set commission: ${data.commissionPercent}% and lock period: ${data.lockPeriodMonths} months.`,
      '/creator/my-agent',
      Number(data.agentId),
    );
  }

  /**
   * 3. Creator Requests Agent - Notify Agent
   */
  async notifyAgentOfCreatorRequest(data: AgentNotificationData): Promise<void> {
    const creator = await this.userRepo.findOneBy({ id: data.creatorId });
    const creatorUsername = creator?.username || 'A creator';

    await this.sendAgentNotification(
      Number(data.agentId),
      AgentNotificationType.CREATOR_REQUEST_AGENT,
      'New Agent Request',
      `@${creatorUsername} wants to join under you with ${data.proposedCommissionPercent}% commission and ${data.proposedLockPeriodMonths} months lock period.`,
      '/agent/pending-creators',
      Number(data.creatorId),
    );
  }

  /**
   * 4. Agent Approves Request - Notify Creator
   */
  async notifyCreatorOfApproval(data: AgentNotificationData): Promise<void> {
    const agent = await this.userRepo.findOneBy({ id: data.agentId });
    const agentName = agent
      ? `${agent.firstName || ''} ${agent.lastName || ''}`.trim() || agent.username
      : 'Your agent';

    await this.sendAgentNotification(
      Number(data.creatorId),
      AgentNotificationType.AGENT_APPROVED_REQUEST,
      'Request Approved',
      `${agentName} approved your request. Commission: ${data.commissionPercent}%, Lock period: ${data.lockPeriodMonths} months.`,
      '/creator/my-agent',
      Number(data.agentId),
    );
  }

  /**
   * 5. Agent Rejects Request - Notify Creator
   */
  async notifyCreatorOfRejection(data: AgentNotificationData): Promise<void> {
    const agent = await this.userRepo.findOneBy({ id: data.agentId });
    const agentName = agent
      ? `${agent.firstName || ''} ${agent.lastName || ''}`.trim() || agent.username
      : 'The agent';

    await this.sendAgentNotification(
      Number(data.creatorId),
      AgentNotificationType.AGENT_REJECTED_REQUEST,
      'Request Declined',
      `${agentName} declined your request to join.`,
      '/creator/search-agents',
      Number(data.agentId),
    );
  }

  /**
   * 6. Lock Period Expires - Notify Creator
   */
  async notifyCreatorOfLockPeriodExpiry(data: AgentNotificationData): Promise<void> {
    const agent = await this.userRepo.findOneBy({ id: data.agentId });
    const agentName = agent
      ? `${agent.firstName || ''} ${agent.lastName || ''}`.trim() || agent.username
      : 'your agent';

    await this.sendAgentNotification(
      Number(data.creatorId),
      AgentNotificationType.LOCK_PERIOD_EXPIRED,
      'Lock Period Expired',
      `Your lock period with ${agentName} has expired. You can now leave and join another agent.`,
      '/creator/my-agent',
      Number(data.agentId),
    );
  }

  /**
   * Notify both agent and creator when creator leaves
   */
  async notifyCreatorLeftAgent(data: AgentNotificationData): Promise<void> {
    const creator = await this.userRepo.findOneBy({ id: data.creatorId });
    const agent = await this.userRepo.findOneBy({ id: data.agentId });

    const creatorUsername = creator?.username || 'A creator';
    const agentName = agent
      ? `${agent.firstName || ''} ${agent.lastName || ''}`.trim() || agent.username
      : 'your agent';

    // Notify agent
    await this.sendAgentNotification(
      Number(data.agentId),
      AgentNotificationType.CREATOR_LEFT,
      'Creator Left',
      `@${creatorUsername} has left your network.`,
      '/agent/my-creators',
      Number(data.creatorId),
    );

    // Notify creator
    await this.sendAgentNotification(
      Number(data.creatorId),
      AgentNotificationType.LEFT_AGENT,
      'Left Agent',
      `You have successfully left ${agentName}. You can now join another agent.`,
      '/creator/search-agents',
      Number(data.agentId),
    );
  }

  /**
   * Get notifications for AGENT users (simplified - uses main NotificationService)
   * Filters to only agent-specific notification types
   */
  async getNotificationsForAgent(agentUserId: number): Promise<any[]> {
    const allNotifications = await this.notificationService.getUserNotifications(agentUserId);
    
    const agentTypes = [
      AgentNotificationType.CREATOR_SIGNUP_REFERRAL,
      AgentNotificationType.CREATOR_REQUEST_AGENT,
      AgentNotificationType.CREATOR_LEFT,
    ];

    return allNotifications.filter((n) => agentTypes.includes(n.notificationType as AgentNotificationType));
  }

  /**
   * Get notifications for CREATOR users (simplified - uses main NotificationService)
   * Filters to only creator-specific notification types
   */
  async getNotificationsForCreator(creatorUserId: number): Promise<any[]> {
    const allNotifications = await this.notificationService.getUserNotifications(creatorUserId);
    
    const creatorTypes = [
      AgentNotificationType.AGENT_SET_TERMS,
      AgentNotificationType.AGENT_APPROVED_REQUEST,
      AgentNotificationType.AGENT_REJECTED_REQUEST,
      AgentNotificationType.LOCK_PERIOD_EXPIRED,
      AgentNotificationType.LEFT_AGENT,
    ];

    return allNotifications.filter((n) => creatorTypes.includes(n.notificationType as AgentNotificationType));
  }
}

