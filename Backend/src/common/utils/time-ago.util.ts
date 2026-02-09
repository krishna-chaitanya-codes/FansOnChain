/**
 * Format a date as relative time (e.g., "just now", "2 seconds ago", "5 minutes ago", "3 hours ago", "2 days ago", "1 week ago", "1 month ago", "1 year ago")
 * @param date - The date to format
 * @returns Formatted relative time string
 */
export function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInSeconds = Math.floor(diffInMs / 1000);
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);
  const diffInWeeks = Math.floor(diffInDays / 7);
  const diffInMonths = Math.floor(diffInDays / 30);
  const diffInYears = Math.floor(diffInDays / 365);

  if (diffInSeconds < 60) {
    return diffInSeconds <= 1 ? 'just now' : `${diffInSeconds}s ago`;
  } else if (diffInMinutes < 60) {
    return diffInMinutes === 1 ? '1m ago' : `${diffInMinutes}m ago`;
  } else if (diffInHours < 24) {
    return diffInHours === 1 ? '1h ago' : `${diffInHours}h ago`;
  } else if (diffInDays < 7) {
    return diffInDays === 1 ? '1d ago' : `${diffInDays}d ago`;
  } else if (diffInWeeks < 4) {
    return diffInWeeks === 1 ? '1w ago' : `${diffInWeeks}w ago`;
  } else if (diffInMonths < 12) {
    return diffInMonths === 1 ? '1m ago' : `${diffInMonths}m ago`;
  } else {
    return diffInYears === 1 ? '1y ago' : `${diffInYears}y ago`;
  }
}

