export class ContentAnalyticsOverview {
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  averageEngagementRate: number;
  totalContent: number;
  publishedContent: number;
  draftContent: number;
  averageViewsPerContent: number;
  mostViewedContent: {
    id: string;
    title: string;
    views: number;
  };
}

export class ContentTopItem {
  id: string;
  title: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  //venkat change
  mediaUrl: string | null;
  //end of venkat change
  engagementRate: number;
  earnings: number;
  createdAt: Date;
}

export class ContentTopRankedItem extends ContentTopItem {
  rank: number;
}

export class ContentTopDto {
  topByViews: ContentTopItem[];
  topByEngagement: ContentTopItem[];
  topByShares: ContentTopItem[];
  topByEarnings: ContentTopRankedItem[];
}
