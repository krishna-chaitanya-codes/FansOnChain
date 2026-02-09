import { Injectable } from '@nestjs/common';
import {
  LiveSessionStartRequest,
  LiveSessionDto,
  LiveSessionStopResponse,
} from '../dto/live-session.dto';

@Injectable()
export class LiveService {
  private activeSessions: Map<string, any> = new Map();

  async startLiveSession(
    userId: string,
    title: string,
    description?: string,
    category?: string,
    isPublic?: boolean,
  ): Promise<any> {
    const sessionId = `session-${Date.now()}`;

    const session = {
      id: sessionId,
      title,
      description,
      status: 'live',
      startedAt: new Date(),
      viewerCount: 0,
      category,
      isPublic: isPublic ?? true,
      streamUrl: `rtmp://stream.example.com/${sessionId}`,
    };

    this.activeSessions.set(sessionId, session);

    return session;
  }

  async stopLiveSession(sessionId: string): Promise<any> {
    const session = this.activeSessions.get(sessionId);

    if (!session) {
      throw new Error('Session not found');
    }

    const endedAt = new Date();
    const duration =
      (endedAt.getTime() - session.startedAt.getTime()) / 1000;

    this.activeSessions.delete(sessionId);

    // Calculate interactions from session data if available
    // For now, using viewerCount as a proxy since there's no interaction entity
    const totalInteractions = session.viewerCount || 0;

    return {
      id: sessionId,
      duration: Math.floor(duration),
      viewerCount: session.viewerCount,
      totalInteractions,
      message: 'Live session ended successfully',
    };
  }

  async getActiveSession(sessionId: string): Promise<any | null> {
    return this.activeSessions.get(sessionId) ?? null;
  }

  async updateViewerCount(sessionId: string, count: number): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (session) {
      session.viewerCount = count;
    }
  }
}
