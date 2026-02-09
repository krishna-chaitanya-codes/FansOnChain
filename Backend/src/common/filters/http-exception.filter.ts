import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // Check if exception has deviceName property (for session mismatch errors)
    const deviceName = (exception as any).deviceName;

    // Format response
    const errorResponse: any = {
      statusCode: status,
      error: exception.name.replace('Exception', ''),
      message:
        typeof exceptionResponse === 'string'
          ? exceptionResponse
          : (exceptionResponse as any).message || exception.message,
    };

    // Add deviceName if present
    if (deviceName) {
      errorResponse.deviceName = deviceName;
    }

    response.status(status).json(errorResponse);
  }
}



