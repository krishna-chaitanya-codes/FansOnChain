  import { Injectable, ExecutionContext } from '@nestjs/common';
  import { AuthGuard } from '@nestjs/passport';
  import type { Request } from 'express';

  @Injectable()
  export class JwtAuthGuard extends AuthGuard('jwt') {
    canActivate(context: ExecutionContext) {
      const request = context.switchToHttp().getRequest<Request>();
      return super.canActivate(context);
    }
  }
