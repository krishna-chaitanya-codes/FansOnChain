import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const headers = request.headers;
    const url = request.url;
    const userAgent = headers['user-agent'] || '';
    const postmanToken = headers['postman-token'];

    if (
      userAgent.includes('PostmanRuntime') ||
      userAgent.includes('Postman') ||
      postmanToken
    ) {
      throw new ForbiddenException(
        'Access denied: Postman and similar tools are not allowed',
      );
    }
    const isWebhookRoute = url.includes('/webhook') || url.includes('/callback');
    if (isWebhookRoute) {
      return true;
    }
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    const agentFrontendUrl = this.configService.get<string>(
      'AGENT_FRONTEND_URL',
    );
    const origin = Array.isArray(headers.origin) 
      ? headers.origin[0] 
      : (headers.origin || '');
    const referer = Array.isArray(headers.referer) 
      ? headers.referer[0] 
      : (headers.referer || headers.referrer || '');
    if (!frontendUrl && !agentFrontendUrl) {
      if (origin || referer) {
        throw new ForbiddenException(
          'Access denied: FRONTEND_URL and AGENT_FRONTEND_URL are not configured. Requests with origin/referer are blocked.',
        );
      }
      return true;
    }
    const allowedOrigins: string[] = [];
    if (frontendUrl) {
        const frontendUrlObj = new URL(frontendUrl);
        allowedOrigins.push(frontendUrlObj.origin);
    }

    if (agentFrontendUrl) {
        const agentFrontendUrlObj = new URL(agentFrontendUrl);
        allowedOrigins.push(agentFrontendUrlObj.origin);
    }
    if (allowedOrigins.length === 0) {
      if (origin || referer) {
        throw new ForbiddenException(
          'Access denied: No valid frontend URLs configured. Requests with origin/referer are blocked.',
        );
      }
      return true;
    }
    let requestOrigin = '';
    if (origin) {
        const originUrl = new URL(origin);
        requestOrigin = originUrl.origin;
    } else if (referer) {
        const refererUrl = new URL(referer);
        requestOrigin = refererUrl.origin;
    }
    if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
      return true;
    }
    if (origin || referer) {
      throw new ForbiddenException(
        `Access denied: Request origin '${requestOrigin || 'unknown'}' is not allowed. Allowed origins: ${allowedOrigins.join(', ')}`,
      );
    }
    return true;
  }
}

