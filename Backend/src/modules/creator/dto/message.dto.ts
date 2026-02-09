export class SendMessageRequest {
  recipientId: string;
  content: string;
  type: 'text' | 'image' | 'video';
  attachmentUrl?: string;
}

export class MessageDto {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  type: 'text' | 'image' | 'video';
  attachmentUrl?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class MessageResponse {
  id: string;
  status: 'sent' | 'failed';
  message: string;
  timestamp: Date;
}
