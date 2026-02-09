"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/api/services";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Eye, Heart, MessageCircle, Share2, Video, TrendingUp, Crown, BarChart3, Sparkles } from "lucide-react";

const metricsConfig = [
    { label: "Total Likes", icon: <Heart className="w-5 h-5" />, gradient: "from-pink-500 to-rose-500", key: "totalLikes" },
    { label: "Total Comments", icon: <MessageCircle className="w-5 h-5" />, gradient: "from-purple-500 to-indigo-500", key: "totalComments" },
    // { label: "Total Shares", icon: <Share2 className="w-5 h-5" />, gradient: "from-emerald-500 to-teal-500", key: "totalShares" },
    { label: "Total Content", icon: <Video className="w-5 h-5" />, gradient: "from-amber-500 to-orange-500", key: "totalContent" },
];

const renderTopList = (title, items = [], metricLabel, metricKey, index = 0) => {
    const getRankStyle = (rank) => {
        const rankIndex = (rank - 1) % 4;
        const styles = [
            { text: "text-yellow-400", border: "border-yellow-400/50", bg: "bg-yellow-400/10" }, // Rank 1
            { text: "text-purple-400", border: "border-purple-400/50", bg: "bg-purple-400/10" }, // Rank 2
            { text: "text-blue-400", border: "border-blue-400/50", bg: "bg-blue-400/10" }, // Rank 3
            { text: "text-green-400", border: "border-green-400/50", bg: "bg-green-400/10" }, // Rank 4+
        ];
        return styles[rankIndex];
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 + 0.5, duration: 0.5 }}
        >
            <Card className="relative overflow-hidden group bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-white/10 rounded-3xl shadow-xl hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-500">
                {/* Animated background pattern */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-purple-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-pink-500 rounded-full blur-3xl" />
                </div>

                <CardHeader className="relative z-10 flex flex-row items-center justify-between space-y-0 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                            <BarChart3 className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <CardTitle className="text-white text-lg font-bold">{title}</CardTitle>
                            <CardDescription className="text-purple-200/70 text-sm mt-0.5">{metricLabel}</CardDescription>
                        </div>
                    </div>
                    <Badge className="bg-purple-500/20 text-purple-200 border-2 border-purple-400/50 px-3 py-1 rounded-full font-semibold shadow-lg">
                        {items?.length || 0}
                    </Badge>
                </CardHeader>
                <CardContent className="relative z-10 space-y-3">
                    {!items || items.length === 0 ? (
                        <div className="text-center py-8">
                            <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50 text-purple-400" />
                            <p className="text-white/60 text-sm">No data available yet.</p>
                        </div>
                    ) : (
                        items.slice(0, 5).map((item, idx) => {
                            const rank = idx + 1;
                            const rankStyle = getRankStyle(rank);
                            return (
                                <motion.div
                                    key={item.id || idx}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: idx * 0.05, duration: 0.3 }}
                                    className="group/item relative overflow-hidden flex items-center justify-between bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl px-4 py-3 hover:bg-white/10 hover:shadow-lg hover:shadow-purple-500/10 transition-all duration-300"
                                >
                                    {/* Hover shine effect */}
                                    <div className="absolute inset-0 opacity-0 group-hover/item:opacity-100 transition-opacity duration-300">
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/item:translate-x-full transition-transform duration-700" />
                                    </div>

                                    <div className="flex items-center gap-3 relative z-10">
                                        <div className={`w-8 h-8 rounded-lg ${rankStyle.bg} ${rankStyle.border} border-2 flex items-center justify-center ${rankStyle.text} font-bold text-xs shadow-lg group-hover/item:scale-110 transition-transform`}>
                                            #{rank}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-white font-semibold text-sm line-clamp-1">
                                                {item.title || "Untitled"}
                                            </p>
                                            <p className="text-xs text-white/60 mt-0.5">
                                                {item.visibilityFor ? item.visibilityFor.toUpperCase() : "UNKNOWN"}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right relative z-10">
                                        <p className="text-purple-300 font-bold text-base">
                                            {item[metricKey] != null ? item[metricKey].toLocaleString() : 0}
                                        </p>
                                        <p className="text-xs text-gray-400">{metricLabel}</p>
                                    </div>
                                </motion.div>
                            );
                        })
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default function AnalyticsPage() {
    const [analyticsOverview, setAnalyticsOverview] = useState(null);
    const [analyticsTop, setAnalyticsTop] = useState(null);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const [overviewData, topData] = await Promise.all([
                    api.getContentAnalyticsOverview(),
                    api.getContentAnalyticsTop(),
                ]);
                setAnalyticsOverview(overviewData);
                setAnalyticsTop(topData);
            } catch (error) {
                console.error("Failed to fetch analytics:", error);
            }
        };
        fetchAnalytics();
    }, []);

    return (
        <div className="space-y-8 pb-8">
            {/* Enhanced Header Section */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col md:flex-row md:items-center md:justify-between gap-6"
            >
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
                        <TrendingUp className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-3xl font-bold text-white">Content Analytics</h2>
                        <p className="text-sm text-purple-200/70 mt-1">Track and analyze your content performance</p>
                    </div>
                </div>
            </motion.div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {metricsConfig.map((item, index) => (
                            <motion.div
                                key={item.label}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1, duration: 0.5 }}
                            >
                                <Card className="group relative overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-white/10 rounded-3xl shadow-xl hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-500">
                                    {/* Animated gradient background */}
                                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-2xl opacity-30" />
                                        <div className="absolute bottom-0 left-0 w-24 h-24 bg-pink-500 rounded-full blur-2xl opacity-30" />
                                    </div>

                                    {/* Shine effect on hover */}
                                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                                        <motion.div
                                            animate={{
                                                x: ["-100%", "100%"],
                                            }}
                                            transition={{
                                                duration: 2,
                                                repeat: Infinity,
                                                ease: "linear",
                                                repeatDelay: 1,
                                            }}
                                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                                        />
                                    </div>

                                    <CardContent className="relative z-10 p-6">
                                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                                            {item.icon}
                                        </div>
                                        <p className="text-sm font-medium text-purple-200/80 mb-2">{item.label}</p>
                                        <motion.p 
                                            className="text-3xl font-bold text-white"
                                            initial={{ scale: 0.9 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: index * 0.1 + 0.2, duration: 0.3 }}
                                        >
                                            {(analyticsOverview?.[item.key] || 0).toLocaleString()}
                                        </motion.p>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
            </div>

            {/* Top Performing Content Section */}
            <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4, duration: 0.5 }}
                        className="space-y-6"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
                                <Crown className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-bold text-white">Top Performing Content</h3>
                                <p className="text-sm text-purple-200/70 mt-0.5">Your best performing content by metrics</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {renderTopList(
                                "Top by Views",
                                analyticsTop?.topByViews,
                                "Views",
                                "viewsCount",
                                0
                            )}
                            {renderTopList(
                                "Top by Engagement",
                                analyticsTop?.topByEngagement,
                                "Engagement Rate",
                                "engagementRate",
                                1
                            )}
                        </div>
            </motion.div>
        </div>
    );
}

