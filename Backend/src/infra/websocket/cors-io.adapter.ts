import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions } from 'socket.io';
import { INestApplicationContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export class CorsIoAdapter extends IoAdapter {
  private readonly corsOrigins: string[];

  constructor(app: INestApplicationContext) {
    super(app);
    const configService = app.get(ConfigService);
    const corsOriginsEnv = configService.get<string>('CORS_ORIGINS', '');
    this.corsOrigins = corsOriginsEnv
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0);
  }

  createIOServer(port: number, options?: ServerOptions): any {
    const serverOptions: Partial<ServerOptions> = {
      ...options,
      cors: {
        origin:
          this.corsOrigins.length > 0
            ? this.corsOrigins
            : false, // Reject all if not configured
        credentials: true,
        methods: ['GET', 'POST'],
        allowedHeaders: ['Content-Type', 'Authorization'],
      },
    };

    return super.createIOServer(port, serverOptions as ServerOptions);
  }
}

