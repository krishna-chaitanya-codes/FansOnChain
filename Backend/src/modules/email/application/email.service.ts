import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string; 
  replyTo?: string; 
}

export interface PaymentSplit {
  creatorAmount: number;
  creatorPercentage: number;
  adminAmount: number;
  adminPercentage: number;
  agentAmount?: number;
  agentPercentage?: number;
}

@Injectable()
export class EmailService {
  private transporter: Transporter | null = null;
  private isConfigured = false;

  constructor(private readonly configService: ConfigService) {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const smtpUser = this.configService.get('SMTP_USER');
    const smtpPass = this.configService.get('SMTP_PASS');
    const smtpHost = this.configService.get('SMTP_HOST', 'smtp.office365.com');
    const smtpPort = this.configService.get('SMTP_PORT', 587);
    const smtpSecure = this.configService.get('SMTP_SECURE', 'false') === 'true';
    const smtpFrom = this.configService.get('SMTP_FROM');
    const encryption = this.configService.get('Encryption')


    try {
      this.transporter = nodemailer.createTransport({
        host: this.configService.get<string>('SMTP_HOST'),
        port: this.configService.get<number>('SMTP_PORT'),
        secure: smtpSecure, 
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },

        tls: {
          ciphers:'SSLv3',
          rejectUnauthorized: true,
        },

        pool: true,
        maxConnections: 5,
        maxMessages: 100,
    });
      this.transporter.verify((error, success) => {
      if (error) {
          this.isConfigured = false;
      } else {
          this.isConfigured = true;
        }
      });
    } catch (error) {
      console.error('Failed to create SMTP transporter:', error);
      this.isConfigured = false;
    }
  }
  isEmailServiceAvailable(): boolean {
    return this.isConfigured && this.transporter !== null;
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.transporter) {
      return false;
    }
    try {
      const smtpFrom = this.configService.get<string>('SMTP_FROM');
      const smtpUser = this.configService.get<string>('SMTP_USER');
      const fromEmail = options.from || smtpFrom || smtpUser || 'noreply@platform.com';
      
      const mailOptions: any = {
        from: fromEmail,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || this.stripHtml(options.html),
      };

      if (options.replyTo) {
        mailOptions.replyTo = options.replyTo;
      }

      const info = await this.transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      console.error(`❌ Failed to send email to ${options.to}:`, error.message);
      return false;
    }
  }

  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }
  async sendFanSubscriptionConfirmation(data: {
    fanEmail: string;
    fanUsername: string;
    creatorUsername: string;
    tierName: string;
    amount: number;
    cryptoCoin: string;
    txHash: string;
    startDate: Date;
    billingCycle: string;
    autoRenew: boolean;
    nextBillingDate?: Date;
  }): Promise<boolean> {
    const subject = `Subscription Confirmed - You're now subscribed to @${data.creatorUsername}`;
    const html = this.getFanSubscriptionConfirmationTemplate(data);
    return this.sendEmail({ to: data.fanEmail, subject, html });
  }
  async sendCreatorNewSubscriberNotification(data: {
    creatorEmail: string;
    creatorUsername: string;
    fanUsername: string;
    tierName: string;
    totalAmount: number;
    paymentSplit: PaymentSplit;
    txHash: string;
    cryptoCoin: string;
  }): Promise<boolean> {
    const subject = `New Subscriber - @${data.fanUsername} subscribed to your ${data.tierName} tier`;
    const html = this.getCreatorNewSubscriberTemplate(data);
    return this.sendEmail({ to: data.creatorEmail, subject, html });
  }
  async sendAgentCommissionNotification(data: {
    agentEmail: string;
    agentUsername: string;
    creatorUsername: string;
    fanUsername: string;
    tierName: string;
    agentAmount: number;
    agentPercentage: number;
    totalAmount: number;
    txHash: string;
  }): Promise<boolean> {
    const subject = `Commission Earned - New subscription to @${data.creatorUsername}`;
    const html = this.getAgentCommissionTemplate(data);
    return this.sendEmail({ to: data.agentEmail, subject, html });
  }
  async sendCreatorSignupNotificationToAgent(data: {
    agentEmail: string;
    agentUsername: string;
    creatorUsername: string;
    creatorEmail: string;
    signupDate: Date;
  }): Promise<boolean> {
    const subject = `New Creator Signup - @${data.creatorUsername} used your referral link`;
    const html = this.getCreatorSignupNotificationTemplate(data);
    return this.sendEmail({ to: data.agentEmail, subject, html });
  }

  async sendAgentTermsSetNotification(data: {
    creatorEmail: string;
    creatorUsername: string;
    agentUsername: string;
    commission: number;
    lockPeriodMonths: number;
    expirationDate: Date;
  }): Promise<boolean> {
    const subject = `Agent Terms Set - Your relationship with @${data.agentUsername} is now active`;
    const html = this.getAgentTermsSetTemplate(data);
    return this.sendEmail({ to: data.creatorEmail, subject, html });
  }

  async sendCreatorRequestNotificationToAgent(data: {
    agentEmail: string;
    agentUsername: string;
    creatorUsername: string;
    proposedCommission: number;
    proposedLockPeriod: number;
  }): Promise<boolean> {
    const subject = `New Request - @${data.creatorUsername} wants to join under you`;
    const html = this.getCreatorRequestTemplate(data);
    return this.sendEmail({ to: data.agentEmail, subject, html });
  }

  async sendAgentApprovalNotification(data: {
    creatorEmail: string;
    creatorUsername: string;
    agentUsername: string;
    commission: number;
    lockPeriodMonths: number;
    expirationDate: Date;
  }): Promise<boolean> {
    const subject = `Request Approved - @${data.agentUsername} approved your request`;
    const html = this.getAgentApprovalTemplate(data);
    return this.sendEmail({ to: data.creatorEmail, subject, html });
  }

  async sendAgentRejectionNotification(data: {
    creatorEmail: string;
    creatorUsername: string;
    agentUsername: string;
  }): Promise<boolean> {
    const subject = `Request Declined - @${data.agentUsername} declined your request`;
    const html = this.getAgentRejectionTemplate(data);
    return this.sendEmail({ to: data.creatorEmail, subject, html });
  }

  async sendLockPeriodExpiredNotification(data: {
    creatorEmail: string;
    creatorUsername: string;
    agentUsername: string;
    commission: number;
  }): Promise<boolean> {
    const subject = `Lock Period Expired - You can now leave @${data.agentUsername}`;
    const html = this.getLockPeriodExpiredTemplate(data);
    return this.sendEmail({ to: data.creatorEmail, subject, html });
  }
  async sendFanWelcomeEmail(data: {
    fanEmail: string;
    fanUsername: string;
  }): Promise<boolean> {
    const subject = `Welcome to ${this.configService.get<string>('PLATFORM_NAME', 'Our Platform')}!`;
    const html = this.getFanWelcomeTemplate(data);
    return this.sendEmail({ to: data.fanEmail, subject, html });
  }
  async sendCreatorWelcomeEmail(data: {
    creatorEmail: string;
    creatorUsername: string;
  }): Promise<boolean> {
    const subject = `Welcome Creator! Your account is being reviewed`;
    const html = this.getCreatorWelcomeTemplate(data);
    return this.sendEmail({ to: data.creatorEmail, subject, html });
  }
  async sendAgentWelcomeEmail(data: {
    agentEmail: string;
    agentUsername: string;
    referralCode: string;
  }): Promise<boolean> {
    const subject = `Welcome Agent! Start building your creator network`;
    const html = this.getAgentWelcomeTemplate(data);
    return this.sendEmail({ to: data.agentEmail, subject, html });
  }
  async sendKycApprovedEmail(data: {
    creatorEmail: string;
    creatorUsername: string;
  }): Promise<boolean> {
    const subject = `KYC Approved - Your account is now active!`;
    const html = this.getKycApprovedTemplate(data);
    return this.sendEmail({ to: data.creatorEmail, subject, html });
  }
  async sendKycRejectedEmail(data: {
    creatorEmail: string;
    creatorUsername: string;
    rejectionReason: string;
  }): Promise<boolean> {
    const subject = `KYC Verification Required - Action Needed`;
    const html = this.getKycRejectedTemplate(data);
    return this.sendEmail({ to: data.creatorEmail, subject, html });
  }
  async sendFanPpvPurchaseConfirmation(data: {
    fanEmail: string;
    fanUsername: string;
    creatorUsername: string;
    contentTitle: string;
    amount: number;
    cryptoCoin: string;
    txHash: string;
    purchaseDate: Date;
  }): Promise<boolean> {
    const subject = `Purchase Confirmed - You've unlocked content from @${data.creatorUsername}`;
    const html = this.getFanPpvPurchaseTemplate(data);
    return this.sendEmail({ to: data.fanEmail, subject, html });
  }
  async sendCreatorPpvSaleNotification(data: {
    creatorEmail: string;
    creatorUsername: string;
    fanUsername: string;
    contentTitle: string;
    totalAmount: number;
    paymentSplit: PaymentSplit;
    txHash: string;
    cryptoCoin: string;
  }): Promise<boolean> {
    const subject = `PPV Sale - @${data.fanUsername} purchased your content`;
    const html = this.getCreatorPpvSaleTemplate(data);
    return this.sendEmail({ to: data.creatorEmail, subject, html });
  }
  async sendSubscriptionCancelledNotification(data: {
    fanEmail: string;
    fanUsername: string;
    creatorUsername: string;
    tierName: string;
    cancellationDate: Date;
    endDate: Date;
  }): Promise<boolean> {
    const subject = `Subscription Cancelled - You've unsubscribed from @${data.creatorUsername}`;
    const html = this.getSubscriptionCancelledTemplate(data);
    return this.sendEmail({ to: data.fanEmail, subject, html });
  }
  async sendSubscriptionRenewalReminder(data: {
    fanEmail: string;
    fanUsername: string;
    creatorUsername: string;
    renewalDate: Date;
    amount: number;
    tierName: string;
  }): Promise<boolean> {
    const subject = `Subscription Renewal Reminder - @${data.creatorUsername}`;
    const html = this.getSubscriptionRenewalReminderTemplate(data);
    return this.sendEmail({ to: data.fanEmail, subject, html });
  }

  async sendSubscriptionRenewalSuccess(data: {
    fanEmail: string;
    fanUsername: string;
    creatorUsername: string;
    tierName: string;
    amount: number;
    cryptoCoin: string;
    txHash: string;
    nextRenewalDate: Date;
  }): Promise<boolean> {
    const subject = `Subscription Renewed - @${data.creatorUsername}`;
    const html = this.getSubscriptionRenewalSuccessTemplate(data);
    return this.sendEmail({ to: data.fanEmail, subject, html });
  }
  async sendSubscriptionRenewalFailed(data: {
    fanEmail: string;
    fanUsername: string;
    creatorUsername: string;
    tierName: string;
    failureReason: string;
    expiryDate: Date;
  }): Promise<boolean> {
    const subject = `Subscription Renewal Failed - Action Required`;
    const html = this.getSubscriptionRenewalFailedTemplate(data);
    return this.sendEmail({ to: data.fanEmail, subject, html });
  }
  async sendSubscriptionExpired(data: {
    fanEmail: string;
    fanUsername: string;
    creatorUsername: string;
    tierName: string;
    expiryDate: Date;
  }): Promise<boolean> {
    const subject = `Subscription Expired - @${data.creatorUsername}`;
    const html = this.getSubscriptionExpiredTemplate(data);
    return this.sendEmail({ to: data.fanEmail, subject, html });
  }
  async sendTransactionFailed(data: {
    userEmail: string;
    username: string;
    transactionType: string;
    creatorUsername: string;
    amount: number;
    failureReason: string;
  }): Promise<boolean> {
    const subject = `Payment Failed - Transaction could not be completed`;
    const html = this.getTransactionFailedTemplate(data);
    return this.sendEmail({ to: data.userEmail, subject, html });
  }
  async sendTransactionRefunded(data: {
    userEmail: string;
    username: string;
    transactionId: string;
    originalAmount: number;
    refundAmount: number;
    refundReason: string;
    refundDate: Date;
  }): Promise<boolean> {
    const subject = `Refund Processed - Transaction Refunded`;
    const html = this.getTransactionRefundedTemplate(data);
    return this.sendEmail({ to: data.userEmail, subject, html });
  }
  async sendOtpEmail(data: {
    userEmail: string;
    otpCode: string;
    otpType: 'signup' | 'forgot_password';
    expiresInMinutes: number;
  }): Promise<boolean> {
    const subject =
      data.otpType === 'signup'
        ? `Verify Your Email - ${data.otpCode}`
        : `Reset Password - ${data.otpCode}`;
    const html = this.getOtpTemplate(data);
    return this.sendEmail({ to: data.userEmail, subject, html });
  }
  async sendWalletAddressUpdateEmail(data: {
    userEmail: string;
    username: string;
    userRole: string;
    oldWalletAddress: string | null;
    newWalletAddress: string;
    updateDate: Date;
  }): Promise<boolean> {
    const role = data.userRole.toLowerCase();
    let subject = '';
    let html = '';

    switch (role) {
      case 'fan':
        subject = `Wallet Address Updated - Security Notification`;
        html = this.getFanWalletUpdateTemplate(data);
        break;
      case 'creator':
        subject = `Wallet Address Updated - Security Notification`;
        html = this.getCreatorWalletUpdateTemplate(data);
        break;
      case 'agent':
        subject = `Wallet Address Updated - Security Notification`;
        html = this.getAgentWalletUpdateTemplate(data);
        break;
      case 'admin':
      case 'sub_admin':
        subject = `Wallet Address Updated - Security Notification`;
        html = this.getAdminWalletUpdateTemplate(data);
        break;
      default:
        subject = `Wallet Address Updated - Security Notification`;
        html = this.getFanWalletUpdateTemplate(data);
    }

    return this.sendEmail({ to: data.userEmail, subject, html });
  }
  private getFanSubscriptionConfirmationTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(139, 92, 246, 0.3);">
                <!-- Header with gradient -->
                <tr>
                  <td style="background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ❤️ Subscription Confirmed! 🎉
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">You're now part of something exclusive</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.fanUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Congratulations! You've successfully subscribed to <strong style="color: #8B5CF6;">@${data.creatorUsername}</strong>. Get ready for exclusive content! 💎
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(139, 92, 246, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #EC4899; margin: 0 0 20px; font-size: 22px; font-weight: 600;">✨ Subscription Details</h3>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">Tier:</strong> ${data.tierName}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">💰 Amount Paid:</strong> $${data.amount}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">💳 Payment:</strong> ${data.cryptoCoin}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Start Date:</strong> ${data.startDate.toLocaleDateString()}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">🔄 Billing:</strong> ${data.billingCycle}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">⚡ Auto-Renewal:</strong> ${data.autoRenew ? '✅ Enabled' : '❌ Disabled'}</td></tr>
                            ${data.nextBillingDate ? `<tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📆 Next Billing:</strong> ${data.nextBillingDate.toLocaleDateString()}</td></tr>` : ''}
                          </table>
                        </td>
                      </tr>
                    </table>
                    <!-- CTA Button -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(139, 92, 246, 0.4);">View Content 🔥</a>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      Thank you for your subscription! Enjoy exclusive access to premium content. ❤️
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(139, 92, 246, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getCreatorNewSubscriberTemplate(data: any): string {
    const agentSection = data.paymentSplit.agentAmount
      ? `<tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #F59E0B;">💎 Agent Commission:</strong> $${data.paymentSplit.agentAmount} (${data.paymentSplit.agentPercentage}%)</td></tr>`
      : '';
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(6, 182, 212, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      💰 New Subscriber! 🎊
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Money is coming in! 💸</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #06B6D4;">@${data.creatorUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Amazing news! <strong style="color: #EC4899;">@${data.fanUsername}</strong> just subscribed to your <strong style="color: #8B5CF6;">${data.tierName}</strong> tier! 🎉
                    </p>
                    <!-- Payment Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(6, 182, 212, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #06B6D4; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💵 Payment Breakdown</h3>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 10px 0; color: #E2E8F0; font-size: 18px; font-weight: 600; border-bottom: 1px solid rgba(6, 182, 212, 0.2);"><strong style="color: #06B6D4;">💰 Total Amount:</strong> $${data.totalAmount}</td></tr>
                            <tr><td style="padding: 15px 0 5px; color: #10B981; font-size: 16px; font-weight: 600;">Your Earnings:</td></tr>
                            <tr><td style="padding: 5px 0 15px; color: #CBD5E1; font-size: 15px;">$${data.paymentSplit.creatorAmount} (${data.paymentSplit.creatorPercentage}%)</td></tr>
                            <tr><td style="padding: 10px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #64748B;">Platform Fee:</strong> $${data.paymentSplit.adminAmount} (${data.paymentSplit.adminPercentage}%)</td></tr>
              ${agentSection}
                            <tr><td style="padding: 15px 0 5px; color: #94A3B8; font-size: 13px; word-break: break-all; border-top: 1px solid rgba(6, 182, 212, 0.1);"><strong style="color: #64748B;">Tx Hash:</strong> ${data.txHash}</td></tr>
                            <tr><td style="padding: 5px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">💳 Payment:</strong> ${data.cryptoCoin}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(6, 182, 212, 0.4);">View Dashboard 💎</a>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      Keep creating amazing content! Your fans love what you do! ❤️✨
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(6, 182, 212, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getAgentCommissionTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(245, 158, 11, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #F59E0B 0%, #EC4899 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      💎 Commission Earned! 🎉
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Money in your pocket! 💰</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #F59E0B;">@${data.agentUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      You've earned a commission from a new subscription! Your network is growing! 🚀
                    </p>
                    <!-- Commission Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(245, 158, 11, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #F59E0B; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💰 Commission Details</h3>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">👤 Creator:</strong> @${data.creatorUsername}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">❤️ Fan:</strong> @${data.fanUsername}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">⭐ Tier:</strong> ${data.tierName}</td></tr>
                            <tr><td style="padding: 15px 0 5px; color: #F59E0B; font-size: 18px; font-weight: 600; border-top: 1px solid rgba(245, 158, 11, 0.2);">Your Commission:</td></tr>
                            <tr><td style="padding: 5px 0 15px; color: #10B981; font-size: 20px; font-weight: 700;">$${data.agentAmount} (${data.agentPercentage}%)</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #64748B;">Total Transaction:</strong> $${data.totalAmount}</td></tr>
                            <tr><td style="padding: 8px 0; color: #94A3B8; font-size: 13px; word-break: break-all;"><strong style="color: #64748B;">Tx Hash:</strong> ${data.txHash}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #F59E0B 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);">View Earnings 💎</a>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      Keep building your creator network! More creators = More earnings! 🚀✨
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(245, 158, 11, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getCreatorSignupNotificationTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(139, 92, 246, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      🎉 New Creator Signup! ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Your network is growing! 🚀</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #F59E0B;">@${data.agentUsername}</strong>! 💎
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Exciting news! <strong style="color: #EC4899;">@${data.creatorUsername}</strong> just signed up using your referral link! ❤️
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(139, 92, 246, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">👤 Creator:</strong> @${data.creatorUsername}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📧 Email:</strong> ${data.creatorEmail}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Signup:</strong> ${data.signupDate.toLocaleDateString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #F59E0B; font-size: 16px; margin: 20px 0 30px; line-height: 1.7; font-weight: 600;">
                      ⚡ Action Required: Set commission and lock period to activate the relationship!
                    </p>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(139, 92, 246, 0.4);">Set Terms in Dashboard ⚙️</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(139, 92, 246, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getAgentTermsSetTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(16, 185, 129, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #10B981 0%, #06B6D4 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ✅ Agent Terms Set! ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Your relationship is now active! 🎉</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.creatorUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Great news! Your agent <strong style="color: #F59E0B;">@${data.agentUsername}</strong> has set the terms for your relationship. ❤️
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(16, 185, 129, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #10B981; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💎 Relationship Details</h3>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 18px; font-weight: 600;">Commission: ${data.commission}%</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">🔒 Lock Period:</strong> ${data.lockPeriodMonths} months</td></tr>
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 15px;">✅ Status: Active</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Expires:</strong> ${data.expirationDate.toLocaleDateString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      Your relationship is now active and you can start earning! 🚀✨
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(16, 185, 129, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getCreatorRequestTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(6, 182, 212, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      📨 New Creator Request! ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Someone wants to join your network! 🎊</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #F59E0B;">@${data.agentUsername}</strong>! 💎
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      <strong style="color: #EC4899;">@${data.creatorUsername}</strong> wants to join under you with the following terms! ❤️
                    </p>
                    <!-- Terms Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(6, 182, 212, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #06B6D4; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💼 Proposed Terms</h3>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 18px; font-weight: 600;">Commission: ${data.proposedCommission}%</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">🔒 Lock Period:</strong> ${data.proposedLockPeriod} months</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #F59E0B; font-size: 16px; margin: 20px 0 30px; line-height: 1.7; font-weight: 600;">
                      ⚡ Action Required: Approve or reject this request in your dashboard!
                    </p>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(6, 182, 212, 0.4);">View in Dashboard 👀</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(6, 182, 212, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getAgentApprovalTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(16, 185, 129, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #10B981 0%, #06B6D4 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ✅ Request Approved! ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">You're now part of the network! 🎉</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.creatorUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Amazing news! <strong style="color: #F59E0B;">@${data.agentUsername}</strong> has approved your request! ❤️
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(16, 185, 129, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #10B981; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💎 Relationship Details</h3>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 18px; font-weight: 600;">Commission: ${data.commission}%</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">🔒 Lock Period:</strong> ${data.lockPeriodMonths} months</td></tr>
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 15px;">✅ Status: Active</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Expires:</strong> ${data.expirationDate.toLocaleDateString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      Your relationship is now active! Start creating and earning! 🚀✨
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(16, 185, 129, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getAgentRejectionTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(239, 68, 68, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #EF4444 0%, #F59E0B 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ❌ Request Declined ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Don't give up! Keep trying! 💪</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.creatorUsername}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 20px; line-height: 1.7;">
                      Unfortunately, <strong style="color: #F59E0B;">@${data.agentUsername}</strong> has declined your request to join.
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Don't worry! You can search for other agents or try again later. There are plenty of opportunities! ❤️
                    </p>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(139, 92, 246, 0.4);">Search Agents 🔍</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(239, 68, 68, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getLockPeriodExpiredTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(245, 158, 11, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #F59E0B 0%, #EC4899 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      🔓 Lock Period Expired ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">You have more freedom now! 🎉</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.creatorUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your lock period with <strong style="color: #F59E0B;">@${data.agentUsername}</strong> has expired! You now have more flexibility. ❤️
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(245, 158, 11, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 18px; font-weight: 600;">Current Commission: ${data.commission}%</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 20px 0 30px; line-height: 1.7;">
                      You can now leave and join another agent if desired. Your relationship will continue unless you choose to leave. The choice is yours! 💎
                    </p>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #F59E0B 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);">Manage Relationship ⚙️</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(245, 158, 11, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getFanWelcomeTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 20px; overflow: hidden; box-shadow: 0 25px 60px rgba(139, 92, 246, 0.4);">
                <!-- Header with hearts -->
                <tr>
                  <td style="background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); padding: 60px 30px; text-align: center; position: relative;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 44px; font-weight: 700; text-shadow: 0 2px 15px rgba(0,0,0,0.3); letter-spacing: -0.5px;">
                      ❤️ Welcome to FansOnChain! ❤️ 🎉
                    </h1>
                    <p style="color: #FFFFFF; margin: 20px 0 0; font-size: 20px; opacity: 0.95; font-weight: 500;">
                      Your journey to exclusive content starts now! ✨ ❤️
                    </p>
                    <!-- Decorative hearts -->
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 24px; opacity: 0.6;">❤️ ✨ ❤️ ✨ ❤️</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 50px 30px; background: #1E293B;">
                    <p style="color: #E2E8F0; font-size: 22px; margin: 0 0 25px; line-height: 1.6; font-weight: 600;">
                      Hey <strong style="color: #EC4899;">@${data.fanUsername}</strong>! 🔥 ❤️
                    </p>
                    <p style="color: #CBD5E1; font-size: 17px; margin: 0 0 20px; line-height: 1.8;">
                      Welcome to <strong style="color: #8B5CF6;">${this.configService.get<string>('PLATFORM_NAME', 'FansOnChain')}</strong>! ❤️ Your account has been created successfully. 🎊 ✨
                    </p>
                    <p style="color: #CBD5E1; font-size: 17px; margin: 0 0 30px; line-height: 1.8; font-weight: 500;">
                      Get ready to discover amazing creators, unlock exclusive content, and join a vibrant community! 💎 ❤️
                    </p>
                    <!-- Features with hearts -->
                    <table role="presentation" style="width: 100%; background: linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.9) 100%); border-radius: 16px; padding: 28px; margin: 25px 0; border: 2px solid rgba(139, 92, 246, 0.3); box-shadow: 0 4px 20px rgba(139, 92, 246, 0.15);">
                      <tr>
                        <td>
                          <p style="color: #10B981; margin: 0 0 18px; font-size: 18px; font-weight: 600;">✨ What you can do: ❤️</p>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 10px 0; color: #CBD5E1; font-size: 16px; font-weight: 500;">❤️ Subscribe to your favorite creators</td></tr>
                            <tr><td style="padding: 10px 0; color: #CBD5E1; font-size: 16px; font-weight: 500;">🔒 Unlock exclusive premium content ❤️</td></tr>
                            <tr><td style="padding: 10px 0; color: #CBD5E1; font-size: 16px; font-weight: 500;">💬 Message creators directly ❤️</td></tr>
                            <tr><td style="padding: 10px 0; color: #CBD5E1; font-size: 16px; font-weight: 500;">🔥 Discover trending content ❤️</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <!-- CTA Button with heart -->
                    <table role="presentation" style="width: 100%; margin: 35px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 20px 50px; border-radius: 14px; font-weight: 700; font-size: 18px; box-shadow: 0 6px 20px rgba(139, 92, 246, 0.5); transition: all 0.3s ease; letter-spacing: 0.3px;">
                            Browse Creators 🔥 ❤️
                          </a>
                        </td>
                      </tr>
                    </table>
                    <!-- Heart decoration line -->
                    <p style="color: #EC4899; margin: 30px 0 0; text-align: center; font-size: 20px; opacity: 0.7;">❤️ ✨ ❤️ ✨ ❤️ ✨ ❤️</p>
                  </td>
                </tr>
                <!-- Footer with heart -->
                <tr>
                  <td style="background: #0F172A; padding: 35px 30px; text-align: center; border-top: 1px solid rgba(139, 92, 246, 0.15);">
                    <p style="color: #64748B; margin: 0; font-size: 14px; font-weight: 500;">FansOnChain - Premium Content Platform ❤️</p>
                    <p style="color: #475569; margin: 12px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                    <p style="color: #EC4899; margin: 15px 0 0; font-size: 16px; opacity: 0.6;">❤️ Made with love ❤️</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getCreatorWelcomeTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 20px; overflow: hidden; box-shadow: 0 25px 60px rgba(139, 92, 246, 0.4);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%); padding: 60px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 44px; font-weight: 700; text-shadow: 0 2px 15px rgba(0,0,0,0.3); letter-spacing: -0.5px;">
                      ⭐ Welcome Creator! ❤️ 🎊
                    </h1>
                    <p style="color: #FFFFFF; margin: 20px 0 0; font-size: 20px; opacity: 0.95; font-weight: 500;">
                      Your journey to monetization starts here! 💰
                    </p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 50px 30px; background: #1E293B;">
                    <p style="color: #E2E8F0; font-size: 22px; margin: 0 0 25px; line-height: 1.6; font-weight: 600;">
                      Hey <strong style="color: #06B6D4;">@${data.creatorUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 17px; margin: 0 0 25px; line-height: 1.8;">
                      Welcome to <strong style="color: #8B5CF6;">FansOnChain</strong>! Your creator account has been created successfully. 🎉 ✨
                    </p>
                    <!-- Status Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 16px; padding: 28px; margin: 25px 0; border: 2px solid rgba(245, 158, 11, 0.4); box-shadow: 0 4px 20px rgba(245, 158, 11, 0.1);">
                      <tr>
                        <td>
                          <p style="color: #F59E0B; margin: 0 0 12px; font-size: 17px; font-weight: 600;">
                            📋 KYC Status: <span style="color: #F59E0B; font-weight: 700;">Pending Verification</span>
                          </p>
                          <p style="color: #CBD5E1; font-size: 15px; margin: 12px 0 0; line-height: 1.7;">
                            Your account is under review. We'll notify you once your verification is complete. This usually takes 24-48 hours.
                          </p>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #CBD5E1; font-size: 17px; margin: 25px 0 0; line-height: 1.8; font-weight: 500;">
                      While you wait, complete your profile to get started faster! 🚀
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 35px 30px; text-align: center; border-top: 1px solid rgba(6, 182, 212, 0.15);">
                    <p style="color: #64748B; margin: 0; font-size: 14px; font-weight: 500;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 12px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                    <p style="color: #EC4899; margin: 15px 0 0; font-size: 16px; opacity: 0.6;">❤️ Made with love</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getAgentWelcomeTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 20px; overflow: hidden; box-shadow: 0 25px 60px rgba(245, 158, 11, 0.4);">
                <!-- Header with hearts -->
                <tr>
                  <td style="background: linear-gradient(135deg, #F59E0B 0%, #EC4899 100%); padding: 60px 30px; text-align: center; position: relative;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 44px; font-weight: 700; text-shadow: 0 2px 15px rgba(0,0,0,0.3); letter-spacing: -0.5px;">
                      💎 Welcome Agent! ❤️ 🎉
                    </h1>
                    <p style="color: #FFFFFF; margin: 20px 0 0; font-size: 20px; opacity: 0.95; font-weight: 500;">
                      Build your network, earn commissions! 💰 ❤️
                    </p>
                    <!-- Decorative hearts -->
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 24px; opacity: 0.6;">❤️ ✨ ❤️ ✨ ❤️</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 50px 30px; background: #1E293B;">
                    <p style="color: #E2E8F0; font-size: 22px; margin: 0 0 25px; line-height: 1.6; font-weight: 600;">
                      Hey <strong style="color: #F59E0B;">@${data.agentUsername}</strong>! 🔥 ❤️
                    </p>
                    <p style="color: #CBD5E1; font-size: 17px; margin: 0 0 25px; line-height: 1.8;">
                      Welcome to <strong style="color: #8B5CF6;">FansOnChain</strong>! ❤️ Your agent account has been created successfully. 🎊 ✨
                    </p>
                    <!-- Referral Code Card with hearts -->
                    <table role="presentation" style="width: 100%; background: linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(236, 72, 153, 0.15) 100%); border-radius: 16px; padding: 35px; margin: 25px 0; border: 2px solid rgba(245, 158, 11, 0.4); box-shadow: 0 4px 20px rgba(245, 158, 11, 0.2);">
                      <tr>
                        <td align="center">
                          <p style="color: #F59E0B; margin: 0 0 18px; font-size: 15px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.5px;">Your Referral Code ❤️</p>
                          <p style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; letter-spacing: 4px; text-shadow: 0 2px 15px rgba(0,0,0,0.4);">${data.referralCode}</p>
                          <p style="color: #EC4899; margin: 15px 0 0; font-size: 18px; opacity: 0.8;">❤️ Share this code ❤️</p>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #CBD5E1; font-size: 17px; margin: 25px 0 30px; line-height: 1.8; font-weight: 500;">
                      Start building your creator network by sharing your referral link! ❤️ Every creator you bring earns you commissions! 🚀 ✨
                    </p>
                    <!-- CTA Button with heart -->
                    <table role="presentation" style="width: 100%; margin: 35px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #F59E0B 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 20px 50px; border-radius: 14px; font-weight: 700; font-size: 18px; box-shadow: 0 6px 20px rgba(245, 158, 11, 0.5); transition: all 0.3s ease; letter-spacing: 0.3px;">
                            Agent Dashboard 💎 ❤️
                          </a>
                        </td>
                      </tr>
                    </table>
                    <!-- Heart decoration line -->
                    <p style="color: #EC4899; margin: 30px 0 0; text-align: center; font-size: 20px; opacity: 0.7;">❤️ ✨ ❤️ ✨ ❤️ ✨ ❤️</p>
                  </td>
                </tr>
                <!-- Footer with heart -->
                <tr>
                  <td style="background: #0F172A; padding: 35px 30px; text-align: center; border-top: 1px solid rgba(245, 158, 11, 0.15);">
                    <p style="color: #64748B; margin: 0; font-size: 14px; font-weight: 500;">FansOnChain - Premium Content Platform ❤️</p>
                    <p style="color: #475569; margin: 12px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                    <p style="color: #EC4899; margin: 15px 0 0; font-size: 16px; opacity: 0.6;">❤️ Made with love ❤️</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getKycApprovedTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(16, 185, 129, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #10B981 0%, #06B6D4 100%); padding: 60px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 42px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ✅ KYC Approved! 🎉
                    </h1>
                    <p style="color: #FFFFFF; margin: 20px 0 0; font-size: 20px; opacity: 0.95;">You're all set to start earning! 💰</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 50px 30px;">
                    <p style="color: #E2E8F0; font-size: 20px; margin: 0 0 25px; line-height: 1.6; font-weight: 600;">
                      Hey <strong style="color: #10B981;">@${data.creatorUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 18px; margin: 0 0 30px; line-height: 1.7; font-weight: 600;">
                      🎊 Congratulations! Your KYC verification has been approved! 🎊
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 20px; line-height: 1.7;">
                      Your account is now <strong style="color: #10B981;">fully active</strong>! You can now:
                    </p>
                    <!-- Features -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(16, 185, 129, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 10px 0; color: #10B981; font-size: 16px;">✅ Create subscription tiers</td></tr>
                            <tr><td style="padding: 10px 0; color: #10B981; font-size: 16px;">✅ Upload exclusive content</td></tr>
                            <tr><td style="padding: 10px 0; color: #10B981; font-size: 16px;">✅ Start earning money</td></tr>
                            <tr><td style="padding: 10px 0; color: #10B981; font-size: 16px;">✅ Accept crypto payments</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #10B981 0%, #06B6D4 100%); color: #FFFFFF; text-decoration: none; padding: 18px 45px; border-radius: 12px; font-weight: 600; font-size: 18px; box-shadow: 0 4px 15px rgba(16, 185, 129, 0.4);">Creator Dashboard 🚀</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(16, 185, 129, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getKycRejectedTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(239, 68, 68, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #EF4444 0%, #F59E0B 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ⚠️ KYC Verification Required
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Action needed to continue</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EF4444;">@${data.creatorUsername}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 20px; line-height: 1.7;">
                      Unfortunately, your KYC verification was not approved at this time.
                    </p>
                    <!-- Reason Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(239, 68, 68, 0.3);">
                      <tr>
                        <td>
                          <p style="color: #F59E0B; margin: 0 0 10px; font-size: 16px; font-weight: 600;">📋 Reason:</p>
                          <p style="color: #CBD5E1; font-size: 15px; margin: 0; line-height: 1.6;">${data.rejectionReason}</p>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 20px 0 30px; line-height: 1.7;">
                      Please review the requirements and resubmit your documents. We're here to help! 💪
                    </p>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #EF4444 0%, #F59E0B 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);">Resubmit Documents 📄</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(239, 68, 68, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getFanPpvPurchaseTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(139, 92, 246, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      🔓 Content Unlocked! ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Exclusive content is now yours! ✨</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.fanUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      You've successfully unlocked exclusive content from <strong style="color: #8B5CF6;">@${data.creatorUsername}</strong>! Enjoy! 💎
                    </p>
                    <!-- Purchase Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(139, 92, 246, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #EC4899; margin: 0 0 20px; font-size: 22px; font-weight: 600;">🎬 Purchase Details</h3>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📹 Content:</strong> ${data.contentTitle}</td></tr>
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 18px; font-weight: 600;"><strong style="color: #10B981;">💰 Amount Paid:</strong> $${data.amount}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">💳 Payment:</strong> ${data.cryptoCoin}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Date:</strong> ${data.purchaseDate.toLocaleDateString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(139, 92, 246, 0.4);">View Content Now 🔥</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(139, 92, 246, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getCreatorPpvSaleTemplate(data: any): string {
    const agentSection = data.paymentSplit.agentAmount
      ? `<tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #F59E0B;">💎 Agent Commission:</strong> $${data.paymentSplit.agentAmount} (${data.paymentSplit.agentPercentage}%)</td></tr>`
      : '';
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(6, 182, 212, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      💰 PPV Sale! 🎊
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Someone just bought your content! 🔥</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #06B6D4;">@${data.creatorUsername}</strong>! 💎
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Great news! <strong style="color: #EC4899;">@${data.fanUsername}</strong> just purchased your content! ❤️
                    </p>
                    <!-- Sale Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(6, 182, 212, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #06B6D4; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💵 Sale Details</h3>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">🎬 Content:</strong> ${data.contentTitle}</td></tr>
                            <tr><td style="padding: 10px 0; color: #10B981; font-size: 18px; font-weight: 600; border-bottom: 1px solid rgba(6, 182, 212, 0.2);"><strong style="color: #10B981;">💰 Total Amount:</strong> $${data.totalAmount}</td></tr>
                            <tr><td style="padding: 15px 0 5px; color: #10B981; font-size: 16px; font-weight: 600;">Your Earnings:</td></tr>
                            <tr><td style="padding: 5px 0 15px; color: #CBD5E1; font-size: 15px;">$${data.paymentSplit.creatorAmount} (${data.paymentSplit.creatorPercentage}%)</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #64748B;">Platform Fee:</strong> $${data.paymentSplit.adminAmount} (${data.paymentSplit.adminPercentage}%)</td></tr>
              ${agentSection}
                            <tr><td style="padding: 15px 0 5px; color: #94A3B8; font-size: 13px; word-break: break-all; border-top: 1px solid rgba(6, 182, 212, 0.1);"><strong style="color: #64748B;">🔗 Tx Hash:</strong> ${data.txHash}</td></tr>
                            <tr><td style="padding: 5px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">💳 Payment:</strong> ${data.cryptoCoin}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      Keep creating amazing content! Your fans love it! ❤️✨
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(6, 182, 212, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getSubscriptionCancelledTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(239, 68, 68, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #EF4444 0%, #F59E0B 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ❤️ Subscription Cancelled
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">We're sorry to see you go</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.fanUsername}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your subscription to <strong style="color: #8B5CF6;">@${data.creatorUsername}</strong> has been cancelled. You'll still have access until your current period ends.
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(239, 68, 68, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">⭐ Tier:</strong> ${data.tierName}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Cancelled:</strong> ${data.cancellationDate.toLocaleDateString()}</td></tr>
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 15px;"><strong style="color: #10B981;">🔓 Access Until:</strong> ${data.endDate.toLocaleDateString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 20px 0 30px; line-height: 1.7; text-align: center;">
                      You can resubscribe anytime! We'd love to have you back! ❤️
                    </p>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(139, 92, 246, 0.4);">Resubscribe ❤️</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(239, 68, 68, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getSubscriptionRenewalReminderTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(245, 158, 11, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #F59E0B 0%, #EC4899 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ⏰ Renewal Reminder ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Your subscription renews soon!</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.fanUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your subscription to <strong style="color: #8B5CF6;">@${data.creatorUsername}</strong> will renew automatically soon.
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(245, 158, 11, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #F59E0B; font-size: 16px; font-weight: 600;">📅 Renewal Date: ${data.renewalDate.toLocaleDateString()}</td></tr>
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 18px; font-weight: 600;">💰 Amount: $${data.amount}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">⭐ Tier:</strong> ${data.tierName}</td></tr>
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 15px;">✅ Auto-Renewal: Enabled</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #F59E0B 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);">Manage Subscription ⚙️</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(245, 158, 11, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getSubscriptionRenewalSuccessTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(16, 185, 129, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #10B981 0%, #06B6D4 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ✅ Subscription Renewed! ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Your access continues! 🎉</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.fanUsername}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your subscription to <strong style="color: #8B5CF6;">@${data.creatorUsername}</strong> has been successfully renewed! ❤️
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(16, 185, 129, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">⭐ Tier:</strong> ${data.tierName}</td></tr>
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 18px; font-weight: 600;"><strong style="color: #10B981;">💰 Charged:</strong> $${data.amount}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">💳 Payment:</strong> ${data.cryptoCoin}</td></tr>
                            <tr><td style="padding: 8px 0; color: #94A3B8; font-size: 13px; word-break: break-all;"><strong style="color: #64748B;">🔗 Tx Hash:</strong> ${data.txHash}</td></tr>
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 15px;"><strong style="color: #10B981;">📅 Next Renewal:</strong> ${data.nextRenewalDate.toLocaleDateString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      Thank you for your continued support! ❤️✨
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(16, 185, 129, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getSubscriptionRenewalFailedTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(239, 68, 68, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #EF4444 0%, #F59E0B 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ⚠️ Renewal Failed ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Action required to continue</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.fanUsername}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your subscription renewal to <strong style="color: #8B5CF6;">@${data.creatorUsername}</strong> failed. Please update your payment method.
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(239, 68, 68, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">⭐ Tier:</strong> ${data.tierName}</td></tr>
                            <tr><td style="padding: 8px 0; color: #F59E0B; font-size: 15px;"><strong style="color: #F59E0B;">⚠️ Reason:</strong> ${data.failureReason}</td></tr>
                            <tr><td style="padding: 8px 0; color: #EF4444; font-size: 15px;"><strong style="color: #EF4444;">⏰ Expires:</strong> ${data.expiryDate.toLocaleDateString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 20px 0 30px; line-height: 1.7; text-align: center;">
                      Update your payment method to continue enjoying exclusive content! 💪
                    </p>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #EF4444 0%, #F59E0B 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);">Update Payment 💳</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(239, 68, 68, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getSubscriptionExpiredTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(239, 68, 68, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #EF4444 0%, #F59E0B 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ⏰ Subscription Expired ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Resubscribe to regain access!</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.fanUsername}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your subscription to <strong style="color: #8B5CF6;">@${data.creatorUsername}</strong> has expired. You no longer have access to exclusive content.
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(239, 68, 68, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">⭐ Tier:</strong> ${data.tierName}</td></tr>
                            <tr><td style="padding: 8px 0; color: #EF4444; font-size: 15px;"><strong style="color: #EF4444;">📅 Expired:</strong> ${data.expiryDate.toLocaleDateString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 20px 0 30px; line-height: 1.7; text-align: center;">
                      Resubscribe now to regain access to all exclusive content! ❤️
                    </p>
                    <!-- CTA -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <a href="#" style="display: inline-block; background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); color: #FFFFFF; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(139, 92, 246, 0.4);">Resubscribe Now ❤️</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(239, 68, 68, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getTransactionFailedTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(239, 68, 68, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #EF4444 0%, #F59E0B 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      ❌ Payment Failed ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Transaction could not be completed</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.username}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Unfortunately, your payment transaction could not be completed. Please try again or contact support.
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(239, 68, 68, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📋 Type:</strong> ${data.transactionType}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">👤 Creator:</strong> @${data.creatorUsername}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">💰 Amount:</strong> $${data.amount}</td></tr>
                            <tr><td style="padding: 8px 0; color: #F59E0B; font-size: 15px;"><strong style="color: #F59E0B;">⚠️ Reason:</strong> ${data.failureReason}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      Please try again or contact support if the issue persists. ❤️
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(239, 68, 68, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getTransactionRefundedTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(6, 182, 212, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      💰 Refund Processed ❤️
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Your money is on the way back!</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.username}</strong>! 🔥
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your transaction has been successfully refunded. The amount will be returned to your account.
                    </p>
                    <!-- Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(6, 182, 212, 0.2);">
                      <tr>
                        <td>
                          <table role="presentation" style="width: 100%;">
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">🆔 Transaction ID:</strong> ${data.transactionId}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">💰 Original:</strong> $${data.originalAmount}</td></tr>
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 18px; font-weight: 600;"><strong style="color: #10B981;">💵 Refund:</strong> $${data.refundAmount}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📋 Reason:</strong> ${data.refundReason}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Date:</strong> ${data.refundDate.toLocaleDateString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      If you have any questions, please contact support. ❤️
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(6, 182, 212, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  // ==================== Wallet Address Update Templates ====================

  private getFanWalletUpdateTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(6, 182, 212, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      🔐 Wallet Address Updated
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Security notification</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #EC4899;">@${data.username}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your wallet address has been successfully updated. If you didn't make this change, please contact support immediately.
                    </p>
                    <!-- Wallet Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(6, 182, 212, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #06B6D4; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💼 Wallet Details</h3>
                          <table role="presentation" style="width: 100%;">
                            ${data.oldWalletAddress ? `<tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #64748B;">Previous:</strong> <span style="color: #94A3B8; word-break: break-all;">${data.oldWalletAddress}</span></td></tr>` : ''}
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 16px; font-weight: 600;"><strong style="color: #10B981;">New Wallet:</strong></td></tr>
                            <tr><td style="padding: 5px 0 15px; color: #CBD5E1; font-size: 15px; word-break: break-all; font-family: monospace;">${data.newWalletAddress}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Updated:</strong> ${data.updateDate.toLocaleDateString()} ${data.updateDate.toLocaleTimeString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #F59E0B; font-size: 15px; margin: 20px 0 0; line-height: 1.7; font-weight: 600;">
                      ⚠️ Security Tip: Always verify wallet addresses before making transactions. If you didn't authorize this change, contact support immediately.
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(6, 182, 212, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getCreatorWalletUpdateTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(6, 182, 212, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      🔐 Wallet Address Updated
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Security notification</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #06B6D4;">@${data.username}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your wallet address has been successfully updated. All future earnings will be sent to your new wallet address. If you didn't make this change, please contact support immediately.
                    </p>
                    <!-- Wallet Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(6, 182, 212, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #06B6D4; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💼 Wallet Details</h3>
                          <table role="presentation" style="width: 100%;">
                            ${data.oldWalletAddress ? `<tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #64748B;">Previous:</strong> <span style="color: #94A3B8; word-break: break-all;">${data.oldWalletAddress}</span></td></tr>` : ''}
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 16px; font-weight: 600;"><strong style="color: #10B981;">New Wallet:</strong></td></tr>
                            <tr><td style="padding: 5px 0 15px; color: #CBD5E1; font-size: 15px; word-break: break-all; font-family: monospace;">${data.newWalletAddress}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Updated:</strong> ${data.updateDate.toLocaleDateString()} ${data.updateDate.toLocaleTimeString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #F59E0B; font-size: 15px; margin: 20px 0 0; line-height: 1.7; font-weight: 600;">
                      ⚠️ Important: All future payments will be sent to your new wallet address. If you didn't authorize this change, contact support immediately.
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(6, 182, 212, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getAgentWalletUpdateTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(245, 158, 11, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #F59E0B 0%, #EC4899 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      🔐 Wallet Address Updated
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Security notification</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #F59E0B;">@${data.username}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your wallet address has been successfully updated. All future commission payments will be sent to your new wallet address. If you didn't make this change, please contact support immediately.
                    </p>
                    <!-- Wallet Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(245, 158, 11, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #F59E0B; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💼 Wallet Details</h3>
                          <table role="presentation" style="width: 100%;">
                            ${data.oldWalletAddress ? `<tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #64748B;">Previous:</strong> <span style="color: #94A3B8; word-break: break-all;">${data.oldWalletAddress}</span></td></tr>` : ''}
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 16px; font-weight: 600;"><strong style="color: #10B981;">New Wallet:</strong></td></tr>
                            <tr><td style="padding: 5px 0 15px; color: #CBD5E1; font-size: 15px; word-break: break-all; font-family: monospace;">${data.newWalletAddress}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Updated:</strong> ${data.updateDate.toLocaleDateString()} ${data.updateDate.toLocaleTimeString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #F59E0B; font-size: 15px; margin: 20px 0 0; line-height: 1.7; font-weight: 600;">
                      ⚠️ Important: All future commission payments will be sent to your new wallet address. If you didn't authorize this change, contact support immediately.
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(245, 158, 11, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getAdminWalletUpdateTemplate(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 800px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(16, 185, 129, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #10B981 0%, #06B6D4 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      🔐 Wallet Address Updated
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">Security notification</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6;">
                      Hey <strong style="color: #10B981;">@${data.username}</strong>,
                    </p>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 0 0 30px; line-height: 1.7;">
                      Your wallet address has been successfully updated. All future transactions will use your new wallet address. If you didn't make this change, please contact security immediately.
                    </p>
                    <!-- Wallet Details Card -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 25px; margin: 20px 0; border: 1px solid rgba(16, 185, 129, 0.2);">
                      <tr>
                        <td>
                          <h3 style="color: #10B981; margin: 0 0 20px; font-size: 22px; font-weight: 600;">💼 Wallet Details</h3>
                          <table role="presentation" style="width: 100%;">
                            ${data.oldWalletAddress ? `<tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #64748B;">Previous:</strong> <span style="color: #94A3B8; word-break: break-all;">${data.oldWalletAddress}</span></td></tr>` : ''}
                            <tr><td style="padding: 8px 0; color: #10B981; font-size: 16px; font-weight: 600;"><strong style="color: #10B981;">New Wallet:</strong></td></tr>
                            <tr><td style="padding: 5px 0 15px; color: #CBD5E1; font-size: 15px; word-break: break-all; font-family: monospace;">${data.newWalletAddress}</td></tr>
                            <tr><td style="padding: 8px 0; color: #CBD5E1; font-size: 15px;"><strong style="color: #8B5CF6;">📅 Updated:</strong> ${data.updateDate.toLocaleDateString()} ${data.updateDate.toLocaleTimeString()}</td></tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #F59E0B; font-size: 15px; margin: 20px 0 0; line-height: 1.7; font-weight: 600;">
                      ⚠️ Security Alert: As an admin, this is a critical security change. If you didn't authorize this update, contact security immediately.
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(16, 185, 129, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }
  // ==================== OTP Email Template ====================
  private getOtpTemplate(data: any): string {
    const isSignup = data.otpType === 'signup';
    const title = isSignup ? 'Verify Your Email' : 'Reset Your Password';
    const description = isSignup
      ? 'Welcome to FansOnChain! Please verify your email address to complete your registration.'
      : 'You requested to reset your password. Use the OTP code below to proceed.';
    const actionText = isSignup ? 'Complete Registration' : 'Reset Password';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 600px; width: 100%; background: #1E293B; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(139, 92, 246, 0.3);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); padding: 50px 30px; text-align: center;">
                    <h1 style="color: #FFFFFF; margin: 0; font-size: 36px; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                      🔐 ${title}
                    </h1>
                    <p style="color: #FFFFFF; margin: 15px 0 0; font-size: 18px; opacity: 0.95;">${description}</p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #E2E8F0; font-size: 18px; margin: 0 0 20px; line-height: 1.6; text-align: center;">
                      Your One-Time Password (OTP) is:
                    </p>
                    <!-- OTP Code Box -->
                    <table role="presentation" style="width: 100%; margin: 30px 0;">
                      <tr>
                        <td align="center">
                          <div style="background: linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%); padding: 25px 40px; border-radius: 12px; display: inline-block;">
                            <h2 style="color: #FFFFFF; margin: 0; font-size: 42px; font-weight: 700; letter-spacing: 8px; font-family: monospace;">
                              ${data.otpCode}
                            </h2>
          </div>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #CBD5E1; font-size: 16px; margin: 30px 0 20px; line-height: 1.7; text-align: center;">
                      This code will expire in <strong style="color: #F59E0B;">${data.expiresInMinutes} minutes</strong>.
                    </p>
                    <!-- Security Notice -->
                    <table role="presentation" style="width: 100%; background: #0F172A; border-radius: 12px; padding: 20px; margin: 20px 0; border: 1px solid rgba(139, 92, 246, 0.2);">
                      <tr>
                        <td>
                          <p style="color: #F59E0B; margin: 0 0 10px; font-size: 15px; font-weight: 600;">⚠️ Security Notice:</p>
                          <p style="color: #CBD5E1; margin: 0; font-size: 14px; line-height: 1.6;">
                            Never share this OTP with anyone. FansOnChain staff will never ask for your OTP code. If you didn't request this ${isSignup ? 'verification' : 'password reset'}, please ignore this email.
                          </p>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #94A3B8; font-size: 14px; margin: 30px 0 0; text-align: center; line-height: 1.6;">
                      Enter this code in the ${actionText} form to proceed.
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background: #0F172A; padding: 30px; text-align: center; border-top: 1px solid rgba(139, 92, 246, 0.1);">
                    <p style="color: #64748B; margin: 0; font-size: 13px;">FansOnChain - Premium Content Platform</p>
                    <p style="color: #475569; margin: 10px 0 0; font-size: 12px;">© ${new Date().getFullYear()} All rights reserved</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }
}

