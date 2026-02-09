/**
 * Trending Creators Layout
 * 
 * This layout wraps the Trending Creators View All page with 
 * proper metadata and structure without adding additional UI elements
 * since the FeedPage component has its own complete layout.
 */

export const metadata = {
    title: "Trending Creators - Fans On Chain",
    description: "Discover the most popular creators on Fans On Chain",
};

export default function TrendingCreatorsLayout({ children }) {
    return <>{children}</>;
}

