import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import {
  ContentFileType,
  ContentModerationStatus,
  ContentVisibility,
} from '../../domain/content.entity';

export class CreateContentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @IsString()
  @IsOptional()
  description?: string | null;

  @IsString()
  @IsOptional()
  mediaUrl?: string;

  @IsEnum(ContentFileType)
  fileType!: ContentFileType;

  @IsString()
  @IsOptional()
  category?: string | null;

  @IsEnum(ContentVisibility)
  visibilityFor!: ContentVisibility;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  priceInUsd?: number | null;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  priceCrypto?: number | null;

  @IsString()
  @IsOptional()
  currency?: string | null;

  @IsArray()
  @IsOptional()
  @Type(() => String)
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      // Remove escaped quotes and brackets, then trim
      let cleaned = value.trim();
      
      // Remove outer quotes if present (handles escaped quotes)
      cleaned = cleaned.replace(/^\\?"|\\?"$/g, '');
      
      // Remove brackets if present
      if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
        cleaned = cleaned.slice(1, -1).trim();
      }
      
      try {
        // Try to parse as JSON array first
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        // Not valid JSON, continue with string parsing
      }
      
      // Handle comma-separated values (with or without brackets)
      if (cleaned.includes(',')) {
        return cleaned
          .split(',')
          .map((tag: string) => tag.trim().replace(/^["']|["']$/g, ''))
          .filter((tag: string) => tag.length > 0);
      }
      
      // Single value - remove quotes if present
      const singleTag = cleaned.replace(/^["']|["']$/g, '');
      return singleTag.length > 0 ? [singleTag] : [];
    }
    return value;
  })
  tags?: string[] | Record<string, unknown> | null;

  @Transform(({ value }) => {
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') return true;
      if (normalized === 'false' || normalized === '0') return false;
      if (normalized === '') return undefined;
    }
    return value;
  })
  @IsBoolean()
  @IsOptional()
  isDraft?: boolean;

  @IsEnum(ContentModerationStatus)
  @IsOptional()
  moderationStatus?: ContentModerationStatus;
}

