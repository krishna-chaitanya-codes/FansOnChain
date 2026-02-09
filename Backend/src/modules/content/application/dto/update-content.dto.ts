import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  ContentFileType,
  ContentModerationStatus,
  ContentVisibility,
} from '../../domain/content.entity';

export class UpdateContentDto {
  @IsString()
  @IsOptional()
  @MaxLength(255)
  title?: string;

  @IsString()
  @IsOptional()
  description?: string | null;

  @IsString()
  @IsOptional()
  mediaUrl?: string;

  @IsEnum(ContentFileType)
  @IsOptional()
  fileType?: ContentFileType;

  @IsString()
  @IsOptional()
  category?: string | null;

  @IsEnum(ContentVisibility)
  @IsOptional()
  visibilityFor?: ContentVisibility;

  @Transform(({ value }) => {
    // Handle form-urlencoded strings: "10" -> 10, "" -> null
    if (value === null || value === undefined || value === '') return null;
    const num = Number(value);
    return Number.isNaN(num) ? null : num;
  })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  priceInUsd?: number | null;

  @Transform(({ value }) => {
    if (value === null || value === undefined || value === '') return null;
    const num = Number(value);
    return Number.isNaN(num) ? null : num;
  })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  priceCrypto?: number | null;

  @IsString()
  @IsOptional()
  currency?: string | null;

  @IsArray()
  @IsOptional()
  @Type(() => String)
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      let cleaned = value.trim();
      
      // Handle escaped quotes: "\"[premium, ppv]\""
      // Remove outer escaped quotes first
      cleaned = cleaned.replace(/^\\?"|\\?"$/g, '');
      cleaned = cleaned.replace(/^["']+|["']+$/g, '');
      
      // Remove brackets if present
      if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
        cleaned = cleaned.slice(1, -1).trim();
      }
      
      // Try to parse as JSON array first
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          return parsed
            .map((tag) => String(tag).trim())
            .filter((tag) => tag.length > 0);
        }
      } catch {
        // Not valid JSON, continue with string parsing
      }
      
      // Handle comma-separated values
      if (cleaned.includes(',')) {
        return cleaned
          .split(',')
          .map((tag: string) => {
            let tagCleaned = tag.trim();
            // Remove quotes from individual tags
            tagCleaned = tagCleaned.replace(/^["']+|["']+$/g, '');
            tagCleaned = tagCleaned.replace(/^\\?"|\\?"$/g, '');
            return tagCleaned;
          })
          .filter((tag: string) => tag.length > 0);
      }
      
      // Single value - remove quotes if present
      const singleTag = cleaned.replace(/^["']+|["']+$/g, '').replace(/^\\?"|\\?"$/g, '');
      return singleTag.length > 0 ? [singleTag] : [];
    }
    // If already an array, clean it
    if (Array.isArray(value)) {
      return value
        .map((tag) => {
          if (typeof tag === 'string') {
            let cleaned = tag.trim();
            cleaned = cleaned.replace(/^["']+|["']+$/g, '');
            cleaned = cleaned.replace(/^\\?"|\\?"$/g, '');
            if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
              cleaned = cleaned.slice(1, -1).trim();
            }
            return cleaned;
          }
          return String(tag).trim();
        })
        .filter((tag) => tag.length > 0);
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

