/**
 * Discover Components - Barrel Export
 * 
 * Re-exports all discover-related components for cleaner imports.
 * 
 * Usage:
 * import { DiscoverContent, FeaturedContentCard, SectionHeader } from './components';
 */

// Main content component
export { DiscoverContent } from './DiscoverContent';

// Card components
export { FeaturedContentCard } from './FeaturedContentCard';

// Layout components
export { SectionHeader } from './SectionHeader';

// Banner components
export { ComingSoonBanner } from './ComingSoonBanner';

// Skeleton/Loading components
export { 
  FeaturedContentSkeleton, 
  SectionHeaderSkeleton 
} from './FeaturedContentSkeleton';

