import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from './email.service';
import { ContactFormDto } from '../dto/contact-form.dto';

@Injectable()
export class ContactService {
  constructor(
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Send contact form email
   * @param contactData - Contact form data from user
   * @returns Promise<boolean> - Success status
   */
  async sendContactEmail(contactData: ContactFormDto): Promise<boolean> {
    try {
      // Get configuration from environment variables
      const platformName = this.configService.get<string>('PLATFORM_NAME', 'FansOnChain');
      const smtpFrom = this.configService.get<string>('SMTP_FROM');
      const smtpUser = this.configService.get<string>('SMTP_USER');

      // Validate email service is available
      if (!this.emailService.isEmailServiceAvailable()) {
        console.error('❌ Email service is not configured');
        return false;
      }

      // Validate required environment variables
      if (!smtpUser) {
        console.error('❌ SMTP_USER is not configured');
        return false;
      }

      // Format "From" field: "PLATFORM_NAME <SMTP_FROM>"
      const fromEmail = `${platformName} <${smtpFrom || smtpUser}>`;

      // Format subject: "[FansOnChain Contact] <user subject>"
      const emailSubject = `[${platformName} Contact] ${contactData.subject}`;

      // Create HTML email body with all contact form fields
      const htmlBody = this.createEmailBody(contactData);

      // Create plain text version for email clients that don't support HTML
      const textBody = this.createTextBody(contactData);

      // Send email to SMTP_USER (admin/platform email)
      // Reply-To will be set to user's email so replies go directly to the user
      const success = await this.emailService.sendEmail({
        to: smtpUser,
        subject: emailSubject,
        html: htmlBody,
        text: textBody,
        from: fromEmail,
        replyTo: contactData.email,
      });

      if (success) {
        console.log(`✅ Contact form email sent successfully from ${contactData.email}`);
      } else {
        console.error(`❌ Failed to send contact form email from ${contactData.email}`);
      }

      return success;
    } catch (error) {
      console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.error('❌ Error in ContactService.sendContactEmail');
      console.error('Error:', error instanceof Error ? error.message : String(error));
      console.error('Contact Data:', contactData);
      console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      return false;
    }
  }

  /**
   * Create HTML email body with contact form data
   */
  private createEmailBody(data: ContactFormDto): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background-color: #4a90e2;
            color: white;
            padding: 20px;
            text-align: center;
            border-radius: 5px 5px 0 0;
          }
          .content {
            background-color: #f9f9f9;
            padding: 20px;
            border: 1px solid #ddd;
            border-top: none;
            border-radius: 0 0 5px 5px;
          }
          .field {
            margin-bottom: 15px;
          }
          .label {
            font-weight: bold;
            color: #555;
            display: block;
            margin-bottom: 5px;
          }
          .value {
            padding: 10px;
            background-color: white;
            border: 1px solid #ddd;
            border-radius: 3px;
          }
          .message-field {
            min-height: 100px;
            white-space: pre-wrap;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>New Contact Form Submission</h2>
        </div>
        <div class="content">
          <div class="field">
            <span class="label">Name:</span>
            <div class="value">${this.escapeHtml(data.name)}</div>
          </div>
          <div class="field">
            <span class="label">Email:</span>
            <div class="value">${this.escapeHtml(data.email)}</div>
          </div>
          <div class="field">
            <span class="label">Subject:</span>
            <div class="value">${this.escapeHtml(data.subject)}</div>
          </div>
          <div class="field">
            <span class="label">Message:</span>
            <div class="value message-field">${this.escapeHtml(data.message)}</div>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Create plain text email body
   */
  private createTextBody(data: ContactFormDto): string {
    return `
New Contact Form Submission

Name: ${data.name}
Email: ${data.email}
Subject: ${data.subject}

Message:
${data.message}
    `.trim();
  }

  /**
   * Escape HTML to prevent XSS attacks
   */
  private escapeHtml(text: string): string {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
  }
}

