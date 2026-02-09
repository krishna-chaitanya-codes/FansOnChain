import { Controller, Get, Param, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { CreatorPublicService } from '../application/creator-public.service';
import { SearchCreatorsDto } from '../dto/search-creators.dto';
import { TrendingCreatorsQueryDto } from '../dto/trending-creators.dto';

@Controller('creator/public')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class CreatorPublicController {
  constructor(private readonly creatorPublicService: CreatorPublicService) {}

  @Get('search')
  async searchCreators(@Query() params: SearchCreatorsDto) {
    return this.creatorPublicService.searchCreators(params.query);
  }

  @Get('trending/list')
  async getTrendingCreators(@Query() params: TrendingCreatorsQueryDto) {
    return this.creatorPublicService.getTrendingCreators(
      params.sortBy ?? 'subscribers',
      params.limit ?? 10,
    );
  }

  @Get(':creatorId/content')
  async getCreatorContent(@Param('creatorId') creatorId: string) {
    return this.creatorPublicService.getCreatorContent(creatorId);
  }
}

