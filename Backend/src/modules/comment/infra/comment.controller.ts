import { Controller, Post, Body, Get, Param, Delete, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import type { Request } from 'express';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { CommentService } from '../application/comment.service';
import { CreateCommentDto } from '../dto/create-comment.dto';

@Controller('comment')
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Req() req: Request, @Body() dto: CreateCommentDto) {
    const jwt = req.user as JwtPayload;
    return this.commentService.createComment(dto, Number(jwt.sub));
  }

  @Get('content/:contentId')
  async getByContent(@Param('contentId') contentId: number) {
    return this.commentService.getCommentsByContent(contentId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async delete(@Req() req: Request, @Param('id') id: number) {
    const jwt = req.user as JwtPayload;
    return this.commentService.deleteComment(id, Number(jwt.sub));
  }
}
