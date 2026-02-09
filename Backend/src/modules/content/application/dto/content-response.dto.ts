import {
  ContentFileType,
  ContentModerationStatus,
  ContentVisibility,
} from '../../domain/content.entity';

export interface ContentAccessResponseDto {
  id: string;
  title: string;
  description: string | null;
  mediaUrl: string | null;
  fileType: ContentFileType;
  category: string | null;
  visibilityFor: ContentVisibility;
  hasAccess: boolean;
  lockedPreviewUrl: string | null;
  priceInUsd: number | null;
  priceCrypto: number | null;
  currency: string | null;
  tags: string[] | Record<string, unknown> | null;
  moderationStatus: ContentModerationStatus;
  isDraft: boolean;
  viewsCount: number;
  likesCount: number;
  commentCount: number;
  sharesCount: number;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
  creator: {
    id: string;
    username: string | null;
    profileImage: string | null;
  };
}

