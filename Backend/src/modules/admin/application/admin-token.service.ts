import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Token } from '../domain/token.entity';
import { CreateTokenDto } from '../dto/create-token.dto';
import { UpdateTokenDto } from '../dto/update-token.dto';

@Injectable()
export class AdminTokenService {
  constructor(
    @InjectRepository(Token)
    private readonly tokenRepo: Repository<Token>,
  ) {}

  /**
   * Create a new token
   */
  async createToken(dto: CreateTokenDto): Promise<Token> {
    // Check if token with same symbol already exists
    const existing = await this.tokenRepo.findOne({
      where: { symbol: dto.symbol.toUpperCase() },
    });

    if (existing) {
      throw new ConflictException(`Token with symbol ${dto.symbol} already exists`);
    }

    const token = this.tokenRepo.create({
      symbol: dto.symbol.toUpperCase(),
      name: dto.name,
      address: dto.address,
      chain: dto.chain || 'solana',
      isActive: dto.isActive ?? true,
      decimals: dto.decimals ?? 8,
      description: dto.description ?? null,
      iconUrl: dto.iconUrl ?? null,
    });

    return this.tokenRepo.save(token);
  }

  /**
   * Get all tokens
   */
  async getAllTokens(includeInactive: boolean = false): Promise<Token[]> {
    if (includeInactive) {
      return this.tokenRepo.find({
        order: { createdAt: 'DESC' },
      });
    }
    return this.tokenRepo.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get active tokens only (for public use)
   */
  async getActiveTokens(): Promise<Token[]> {
    return this.tokenRepo.find({
      where: { isActive: true },
      order: { symbol: 'ASC' },
    });
  }

  /**
   * Get token by ID
   */
  async getTokenById(id: string): Promise<Token> {
    const token = await this.tokenRepo.findOne({
      where: { id },
    });

    if (!token) {
      throw new NotFoundException(`Token with ID ${id} not found`);
    }

    return token;
  }

  /**
   * Get token by symbol
   */
  async getTokenBySymbol(symbol: string): Promise<Token | null> {
    return this.tokenRepo.findOne({
      where: { symbol: symbol.toUpperCase() },
    });
  }

  /**
   * Update token
   */
  async updateToken(id: string, dto: UpdateTokenDto): Promise<Token> {
    const token = await this.getTokenById(id);

    if (dto.name !== undefined) token.name = dto.name;
    if (dto.address !== undefined) token.address = dto.address;
    if (dto.chain !== undefined) token.chain = dto.chain;
    if (dto.isActive !== undefined) token.isActive = dto.isActive;
    if (dto.decimals !== undefined) token.decimals = dto.decimals;
    if (dto.description !== undefined) token.description = dto.description;
    if (dto.iconUrl !== undefined) token.iconUrl = dto.iconUrl;

    return this.tokenRepo.save(token);
  }

  /**
   * Delete token
   */
  async deleteToken(id: string): Promise<{ message: string }> {
    const token = await this.getTokenById(id);
    await this.tokenRepo.remove(token);
    return { message: 'Token deleted successfully' };
  }

  /**
   * Toggle token active status
   */
  async toggleTokenStatus(id: string): Promise<Token> {
    const token = await this.getTokenById(id);
    token.isActive = !token.isActive;
    return this.tokenRepo.save(token);
  }
}




