import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../../user/domain/user.entity';

@Injectable()
export class CreatorSearchService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /**
   * Search creators by first name, last name, or username
   */
  async searchCreators(query?: string, limit: number = 50) {
    const qb = this.userRepo
      .createQueryBuilder('user')
      .where('user.role = :role', { role: UserRole.CREATOR });

    if (query) {
      qb.andWhere(
        '(user.username ILIKE :search OR user.firstName ILIKE :search OR user.lastName ILIKE :search)',
        { search: `%${query}%` },
      );
    }

    const creators = await qb
      .orderBy('user.username', 'ASC')
      .limit(limit)
      .getMany();

    return creators.map((creator) => ({
      id: creator.id,
      username: creator.username,
      firstName: creator.firstName,
      lastName: creator.lastName,
      profileImage: creator.profileImage,
      bio: creator.bio,
      subscriptionPrice: creator.subscriptionPrice
        ? Number(creator.subscriptionPrice)
        : null,
    }));
  }
}

