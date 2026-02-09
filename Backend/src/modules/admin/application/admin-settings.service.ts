import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminSettings, ADMIN_SETTING_KEYS } from '../domain/admin-settings.entity';
import { UpdatePlatformFeeDto } from '../dto/update-settings.dto';

@Injectable()
export class AdminSettingsService implements OnModuleInit {
  // Default platform fee percentage
  private static readonly DEFAULT_PLATFORM_FEE_PERCENT = 10;

  constructor(
    @InjectRepository(AdminSettings)
    private readonly settingsRepo: Repository<AdminSettings>,
  ) {}

  /**
   * Initialize default settings on module startup
   */
  async onModuleInit() {
    await this.initializeDefaultSettings();
  }

  /**
   * Initialize default settings if they don't exist
   */
  private async initializeDefaultSettings(): Promise<void> {
    const platformFeeSetting = await this.settingsRepo.findOne({
      where: { key: ADMIN_SETTING_KEYS.PLATFORM_FEE_PERCENT },
    });

    if (!platformFeeSetting) {
      const newSetting = this.settingsRepo.create({
        key: ADMIN_SETTING_KEYS.PLATFORM_FEE_PERCENT,
        value: AdminSettingsService.DEFAULT_PLATFORM_FEE_PERCENT.toString(),
        description: 'Platform fee percentage charged on all transactions',
      });
      await this.settingsRepo.save(newSetting);
    }
  }

  /**
   * Get platform fee percentage
   */
  async getPlatformFeePercent(): Promise<number> {
    const setting = await this.settingsRepo.findOne({
      where: { key: ADMIN_SETTING_KEYS.PLATFORM_FEE_PERCENT },
    });

    if (!setting) {
      return AdminSettingsService.DEFAULT_PLATFORM_FEE_PERCENT;
    }

    const value = Number(setting.value);
    return isNaN(value) ? AdminSettingsService.DEFAULT_PLATFORM_FEE_PERCENT : value;
  }

  /**
   * Update platform fee percentage (Admin only)
   */
  async updatePlatformFeePercent(dto: UpdatePlatformFeeDto): Promise<AdminSettings> {
    let setting = await this.settingsRepo.findOne({
      where: { key: ADMIN_SETTING_KEYS.PLATFORM_FEE_PERCENT },
    });

    if (!setting) {
      setting = this.settingsRepo.create({
        key: ADMIN_SETTING_KEYS.PLATFORM_FEE_PERCENT,
        value: dto.platformFeePercent.toString(),
        description: 'Platform fee percentage charged on all transactions',
      });
    } else {
      setting.value = dto.platformFeePercent.toString();
    }

    return this.settingsRepo.save(setting);
  }

  /**
   * Get all settings
   */
  async getAllSettings(): Promise<AdminSettings[]> {
    return this.settingsRepo.find({
      order: { key: 'ASC' },
    });
  }

  /**
   * Get a specific setting by key
   */
  async getSettingByKey(key: string): Promise<AdminSettings | null> {
    return this.settingsRepo.findOne({ where: { key } });
  }

  /**
   * Update a setting by key
   */
  async updateSetting(key: string, value: string, description?: string): Promise<AdminSettings> {
    let setting = await this.settingsRepo.findOne({ where: { key } });

    if (!setting) {
      setting = this.settingsRepo.create({
        key,
        value,
        description: description ?? null,
      });
    } else {
      setting.value = value;
      if (description !== undefined) {
        setting.description = description;
      }
    }

    return this.settingsRepo.save(setting);
  }

  /**
   * Get current settings summary for admin dashboard
   */
  async getSettingsSummary(): Promise<{ platformFeePercent: number }> {
    const platformFeePercent = await this.getPlatformFeePercent();
    return { platformFeePercent };
  }
}


