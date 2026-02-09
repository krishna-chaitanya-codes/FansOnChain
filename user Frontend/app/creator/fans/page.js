"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Users, UserCheck, DollarSign, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/api/services";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { toast } from "sonner";

const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

const formatCurrency = (value) =>
    Number(value || 0).toLocaleString(undefined, {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
    });

export default function FansPage() {
    const [subscribers, setSubscribers] = useState([]);
    const [meta, setMeta] = useState({ total: 0, count: 0, page: 1, pageSize: 20, totalPages: 1 });
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);

    // Set auth token in cookie for secure profile image access
    useEffect(() => {
        const authToken = typeof window !== 'undefined'
            ? sessionStorage.getItem('token')
            : null;

        if (authToken && typeof document !== 'undefined') {
            const isSecure = window.location.protocol === 'https:';
            document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
        }
    }, []);

    useEffect(() => {
        const fetchSubscribers = async () => {
            try {
                const data = await api.getCreatorSubscribers(page, pageSize);

                setSubscribers(data?.items ?? []);
                setMeta({
                    total: data?.total ?? data?.count ?? 0,
                    count: data?.count ?? data?.items?.length ?? 0,
                    page: data?.page ?? page,
                    pageSize: data?.pageSize ?? pageSize,
                    totalPages: data?.totalPages ?? Math.max(1, Math.ceil((data?.total ?? data?.count ?? 0) / pageSize)),
                });
            } catch (error) {
                console.error("Failed to fetch subscribers:", error);
                toast.error("Unable to load subscribers");
                setSubscribers([]);
                setMeta({ total: 0, count: 0, page: 1, pageSize, totalPages: 1 });
            }
        };

        fetchSubscribers();
    }, [page, pageSize]);

    const handlePrev = () => {
        setPage((prev) => Math.max(1, prev - 1));
    };

    const handleNext = () => {
        setPage((prev) => Math.min(meta.totalPages, prev + 1));
    };

    const handlePageSizeChange = (event) => {
        const newSize = Number(event.target.value) || 20;
        setPageSize(newSize);
        setPage(1);
    };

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
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
                        <Users className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-3xl font-bold text-white">Your Fans</h2>
                        <p className="text-sm text-purple-200/70 mt-1">Manage and connect with your subscribers</p>
                    </div>
                </div>
                <Badge className="bg-purple-500/20 text-purple-200 border border-purple-400/50 text-base font-semibold px-4 py-2 rounded-full backdrop-blur-sm shadow-lg">
                    {meta.total.toLocaleString()} total
                </Badge>
            </motion.div>

            {/* Enhanced Pagination Controls */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl"
            >
                <div className="flex items-center gap-3 text-white/90">
                    <Calendar className="w-4 h-4 text-purple-400" />
                    <span className="text-sm font-medium">Page {meta.page} of {meta.totalPages}</span>
                    <span className="text-white/50">·</span>
                    <span className="text-sm text-white/70">Showing {meta.count} entries</span>
                </div>
                <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-white/90 text-sm">
                        <span>Page size:</span>
                        <select
                            value={pageSize}
                            onChange={handlePageSizeChange}
                            className="bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                        >
                            {[5, 10, 20, 30].map((size) => (
                                <option key={size} value={size} className="text-black">
                                    {size}
                                </option>
                            ))}
                        </select>
                    </label>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={handlePrev}
                            disabled={page === 1}
                            className="p-2 rounded-lg border border-white/20 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/10 transition-all hover:scale-105 disabled:hover:scale-100"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            onClick={handleNext}
                            disabled={page === meta.totalPages}
                            className="p-2 rounded-lg border border-white/20 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/10 transition-all hover:scale-105 disabled:hover:scale-100"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </motion.div>

            {/* Fans Grid */}
            {subscribers.length === 0 ? (
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="relative overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-dashed border-white/20 rounded-2xl"
                >
                    <div className="absolute inset-0 opacity-10">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl" />
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-pink-500 rounded-full blur-3xl" />
                    </div>
                    <CardContent className="p-12 text-center relative z-10">
                        <Users className="w-16 h-16 text-white/30 mx-auto mb-4" />
                        <p className="text-white text-lg font-semibold mb-2">No fans yet</p>
                        <p className="text-white/60 text-sm">Start creating content to attract subscribers!</p>
                    </CardContent>
                </motion.div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {subscribers.map((subscriber, index) => {
                        const initials = subscriber.username?.slice(0, 2)?.toUpperCase() || subscriber.firstName?.charAt(0)?.toUpperCase() || "??";
                        // Use secure proxy route for profile image - send fan's ID as userId
                        const profileImageUrl = subscriber.id 
                            ? `/api/profile-image?userId=${subscriber.id}`
                            : (getImageUrl(subscriber.profileImage || subscriber.avatar || null) || undefined);
                        const displayName = subscriber.username || subscriber.firstName || subscriber.fullName || "Fan";
                        
                        return (
                            <motion.div
                                key={subscriber.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05, duration: 0.4 }}
                            >
                                <Card className="relative overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-500 group">
                                    {/* Animated background pattern */}
                                    <div className="absolute inset-0 opacity-10">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
                                        <div className="absolute bottom-0 left-0 w-24 h-24 bg-pink-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
                                    </div>

                                    {/* Shine effect on hover */}
                                    <div className="absolute inset-0 overflow-hidden">
                                        <div className="absolute top-0 left-0 w-full h-full shimmer-sweep opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                    </div>

                                    <CardContent className="p-6 space-y-4 relative z-10">
                                        <div className="flex items-center gap-4">
                                            <div className="relative">
                                                <Avatar className="w-14 h-14 border-2 border-purple-500/50 flex-shrink-0 shadow-lg group-hover:scale-110 transition-transform duration-300">
                                                    <AvatarImage 
                                                        src={profileImageUrl || undefined} 
                                                        alt={displayName}
                                                        onError={(e) => {
                                                            e.target.style.display = "none";
                                                        }}
                                                    />
                                                    <AvatarFallback className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-white font-semibold text-lg">
                                                        {initials}
                                                    </AvatarFallback>
                                                </Avatar>
                                                {subscriber.isActive && (
                                                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-lg" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-lg font-bold text-white truncate">{displayName}</h3>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <Calendar className="w-3 h-3 text-purple-400" />
                                                    <p className="text-sm text-white/70">Joined {formatDate(subscriber.subscribedAt)}</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-3 pt-4 border-t border-white/10">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <DollarSign className="w-4 h-4 text-green-400" />
                                                    <span className="text-sm text-white/70">Total Spent</span>
                                                </div>
                                                <span className="text-green-300 font-bold text-base">{formatCurrency(subscriber.totalSpent)}</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <UserCheck className="w-4 h-4 text-purple-400" />
                                                    <span className="text-sm text-white/70">Status</span>
                                                </div>
                                                <Badge className={`text-xs font-semibold px-3 py-1 rounded-full ${
                                                    subscriber.isActive 
                                                        ? "bg-green-500/20 text-green-300 border border-green-400/50" 
                                                        : "bg-red-500/20 text-red-300 border border-red-400/50"
                                                }`}>
                                                    {subscriber.isActive ? "Active" : "Inactive"}
                                                </Badge>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

