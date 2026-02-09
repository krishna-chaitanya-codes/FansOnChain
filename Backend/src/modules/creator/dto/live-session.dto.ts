export class LiveSessionStartRequest {
  title: string;
  description?: string;
  category?: string;
  isPublic: boolean;
  scheduledStartTime?: Date;
}

export class LiveSessionDto {
  id: string;
  title: string;
  description?: string;
  status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  startedAt?: Date;
  endedAt?: Date;
  viewerCount: number;
  category?: string;
  isPublic: boolean;
  streamUrl?: string;
}

export class LiveSessionStopResponse {
  id: string;
  duration: number;
  viewerCount: number;
  totalInteractions: number;
  recordingUrl?: string;
  message: string;
}
