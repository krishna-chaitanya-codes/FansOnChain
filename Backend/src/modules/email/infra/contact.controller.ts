import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ContactService } from '../application/contact.service';
import { ContactFormDto } from '../dto/contact-form.dto';

@Controller('api/contact')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
  }),
)
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  /**
   * POST /api/contact
   * Public endpoint for contact form submissions
   * No authentication required
   * 
   * @param contactData - Contact form data (name, email, subject, message)
   * @returns JSON response with success status and message
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  async submitContactForm(
    @Body() contactData: ContactFormDto,
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Validate email service availability and send email
      const emailSent = await this.contactService.sendContactEmail(contactData);

      if (emailSent) {
        return {
          success: true,
          message: 'Message sent successfully',
        };
      } else {
        return {
          success: false,
          message: 'Failed to send message',
        };
      }
    } catch (error) {
      console.error('Error in ContactController.submitContactForm:', error);
      return {
        success: false,
        message: 'Failed to send message',
      };
    }
  }
}

