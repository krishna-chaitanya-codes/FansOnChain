import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api/services";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { toast } from "sonner";
import { Home, User, MessageCircle, Eye, HeartPlus, Flame } from "lucide-react";
import { motion } from "framer-motion";
const getRankStyle = (rank) => {
    const rankIndex = (rank - 1) % 4;
    const styles = [
        { text: "text-yellow-400", border: "border-yellow-400/50", bg: "bg-yellow-400/10" }, // Rank 1
        { text: "text-purple-400", border: "border-purple-400/50", bg: "bg-purple-400/10" }, // Rank 2
        { text: "text-blue-400", border: "border-blue-400/50", bg: "bg-blue-400/10" }, // Rank 3
        { text: "text-green-400", border: "border-green-400/50", bg: "bg-green-400/10" }, // Rank 4
    ];
    return styles[rankIndex];
};

export default function TopContentCard() {
    const [topContent, setTopContent] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTopContent = async () => {
            try {
                setLoading(true);
                const data = await api.getContentAnalyticsTop();
                setTopContent(data?.topByEarnings ?? []);
            } catch (error) {
                console.error("Failed to fetch top content:", error);
                toast.error("Unable to load top content");
                setTopContent([]);
            } finally {
                setLoading(false);
            }
        };

        fetchTopContent();
    }, []);

    return (
        <Card className="relative overflow-hidden group bg-gradient-to-br from-white/5 via-orange-500/10 to-pink-500/10 backdrop-blur-xl border border-white/10 rounded-3xl shadow-xl hover:shadow-2xl hover:shadow-orange-500/20 transition-all duration-500 h-auto">
            {/* Animated background pattern */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500 rounded-full blur-3xl" />
            </div>

            <CardHeader className="relative z-10 pb-4">
                <CardTitle className="flex items-center gap-3 text-xl font-bold text-white">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-pink-500 flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                        <Flame className="w-5 h-5 text-white" />
                    </div>
                    Top Content
                </CardTitle>
                <CardDescription className="text-purple-200/90 text-base mt-1">
                    Best performing content by earnings
                </CardDescription>
            </CardHeader>
            <CardContent className="min-h-0 relative z-10">
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-8 w-8 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
                            <div className="text-white/70 text-sm">Loading top content...</div>
                        </div>
                    </div>
                ) : topContent.length === 0 ? (
                    <div className="text-center py-12">
                        <Flame className="w-12 h-12 mx-auto mb-3 opacity-50 text-orange-400" />
                        <p className="text-white/70 text-sm">No top content available yet.</p>
                    </div>
                ) : (
                    <div className="top-content-scroll space-y-3 max-h-[500px] overflow-y-auto pr-2">
                        {topContent.map((content, index) => {
                        const rank = content.rank ?? index + 1;
                        const rankStyle = getRankStyle(rank);
                        const earnings = Number(content.earnings || 0).toLocaleString(undefined, {
                            style: "currency",
                            currency: "USD",
                            minimumFractionDigits: 2,
                        });

                        // Get thumbnail image from backend - prefer thumbnailUrl, fallback to mediaUrl
                        const thumbnailImage = getImageUrl(content.thumbnailUrl || content.mediaUrl || content.media || null);

                        return (
                            <motion.div
                                key={content.id || rank}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1, duration: 0.3 }}
                                className="group/item relative overflow-hidden flex items-center gap-3 bg-white/5 backdrop-blur-sm rounded-2xl p-4 hover:bg-white/10 hover:shadow-lg hover:shadow-orange-500/10 border border-white/5 hover:border-white/20 transition-all duration-300"
                            >
                                {/* Hover shine effect */}
                                <div className="absolute inset-0 opacity-0 group-hover/item:opacity-100 transition-opacity duration-300">
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/item:translate-x-full transition-transform duration-700" />
                                </div>
                                {/* Thumbnail Image */}
                                <div className="relative z-10">
                                    {thumbnailImage ? (
                                        <div className="relative w-16 h-16 flex-shrink-0 rounded-xl overflow-hidden bg-black/20 flex items-center justify-center shadow-lg group-hover/item:scale-110 group-hover/item:rotate-3 transition-all duration-300 border border-white/10">
                                            <Image
                                                src={thumbnailImage}
                                                alt={content.title || "Content thumbnail"}
                                                fill
                                                sizes="64px"
                                                className="object-contain object-center"
                                                style={{ objectPosition: 'center' }}
                                                unoptimized
                                                onError={(e) => {
                                                    // Hide broken image and show placeholder
                                                    e.target.style.display = "none";
                                                    const parent = e.target.parentElement;
                                                    if (parent && !parent.querySelector(".image-placeholder")) {
                                                        const placeholder = document.createElement("div");
                                                        placeholder.className = "image-placeholder w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center";
                                                        placeholder.innerHTML = '<svg class="w-6 h-6 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>';
                                                        parent.appendChild(placeholder);
                                                    }
                                                }}
                                            />
                                        </div>
                                    ) : (
                                        <div className="relative w-16 h-16 flex-shrink-0 rounded-xl overflow-hidden bg-black/20 flex items-center justify-center shadow-lg group-hover/item:scale-110 group-hover/item:rotate-3 transition-all duration-300 border border-white/10">
                                            <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                                                <svg className="w-6 h-6 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                                </svg>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                
                                {/* Content Info */}
                                <div className="flex-1 flex flex-col gap-1.5 min-w-0 relative z-10">
                                    <p className="font-bold text-white text-sm line-clamp-2 group-hover/item:text-white transition-colors">{content.title || "Untitled"}</p>
                                    <div className="text-xs flex flex-wrap gap-4">
                                        <span className="text-white/70 flex items-center gap-1.5 group-hover/item:text-white/90 transition-colors">
                                             <HeartPlus className="w-3.5 h-3.5" /> <span>{content.likes ?? 0}</span>
                                        </span>
                                        <span className="text-white/70 flex items-center gap-1.5 group-hover/item:text-white/90 transition-colors">
                                             <MessageCircle className="w-3.5 h-3.5" /> <span>{content.comments ?? 0}</span>
                                        </span>
                                        <span className="text-green-400 font-bold">{earnings}</span>
                                    </div>
                                </div>
                                
                                {/* Rank Badge */}
                                <div className={`relative z-10 px-3 py-1.5 rounded-full text-xs font-bold border-2 ${rankStyle.border} ${rankStyle.bg} ${rankStyle.text} flex-shrink-0 shadow-lg group-hover/item:scale-110 transition-transform duration-300`}>
                                    #{rank}
                                </div>
                            </motion.div>
                        );
                    })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

