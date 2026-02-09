"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, BarChart3, TrendingUp, TrendingDown } from "lucide-react";
import { motion } from "framer-motion";
import { api } from "@/lib/api/services";

const gradientMap = [
    "from-green-400 to-emerald-500",
    "from-sky-400 to-blue-500",
    "from-fuchsia-500 to-purple-500",
    "from-orange-400 to-amber-500",
    "from-pink-400 to-rose-500",
    "from-indigo-400 to-purple-500",
    "from-cyan-400 to-blue-500",
    "from-yellow-400 to-orange-500",
    "from-teal-400 to-green-500",
    "from-red-400 to-pink-500",
    "from-violet-400 to-purple-500",
    "from-blue-400 to-indigo-500",
];

const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

const calculatePercentageChange = (current, previous) => {
    if (!previous || previous === 0) return null;
    const change = ((current - previous) / previous) * 100;
    return change.toFixed(1);
};

export default function EarningsTrend() {
    const [earningsData, setEarningsData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEarningsTrend = async () => {
            try {
                setLoading(true);
                const data = await api.getCreatorEarningsTrend();
                setEarningsData(data);
            } catch (error) {
                console.error("Failed to fetch earnings trend:", error);
                // Don't show toast as it's already handled in the API service
            } finally {
                setLoading(false);
            }
        };

        fetchEarningsTrend();
    }, []);

    if (loading) {
        return (
            <Card className="relative overflow-hidden bg-gradient-to-br from-white/5 via-blue-500/10 to-cyan-500/10 backdrop-blur-xl border border-white/10 rounded-3xl shadow-xl">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500 rounded-full blur-3xl" />
                </div>
                <CardHeader className="relative z-10">
                    <CardTitle className="flex items-center gap-3 text-xl font-bold text-white">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
                            <BarChart3 className="w-5 h-5 text-white" />
                        </div>
                        Earnings Trend
                    </CardTitle>
                </CardHeader>
                <CardContent className="relative z-10">
                    <div className="flex items-center justify-center py-12">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-8 w-8 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
                            <div className="text-gray-400 text-sm">Loading earnings data...</div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!earningsData || !earningsData.data || earningsData.data.length === 0) {
        return (
            <Card className="relative overflow-hidden bg-gradient-to-br from-white/5 via-blue-500/10 to-cyan-500/10 backdrop-blur-xl border border-white/10 rounded-3xl shadow-xl">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500 rounded-full blur-3xl" />
                </div>
                <CardHeader className="relative z-10">
                    <CardTitle className="flex items-center gap-3 text-xl font-bold text-white">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
                            <BarChart3 className="w-5 h-5 text-white" />
                        </div>
                        Earnings Trend
                    </CardTitle>
                </CardHeader>
                <CardContent className="relative z-10">
                    <div className="text-center text-gray-400 py-12">
                        <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No earnings data available</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    // Reverse the array to show most recent first, then take last 4-6 months
    const displayData = [...earningsData.data].reverse().slice(0, 6);

    return (
        <Card className="relative overflow-hidden group bg-gradient-to-br from-white/5 via-blue-500/10 to-cyan-500/10 backdrop-blur-xl border border-white/10 rounded-3xl shadow-xl hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-500">
            {/* Animated background pattern */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-cyan-500 rounded-full blur-3xl" />
            </div>

            <CardHeader className="relative z-10 pb-4">
                <CardTitle className="flex items-center gap-3 text-xl font-bold text-white">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                        <BarChart3 className="w-5 h-5 text-white" />
                    </div>
                    Earnings Trend
                </CardTitle>
            </CardHeader>
            <CardContent className="relative z-10 space-y-3">
                {displayData.map((entry, index) => {
                    const previousEntry = index < displayData.length - 1 ? displayData[index + 1] : null;
                    const percentageChange = calculatePercentageChange(entry.amount, previousEntry?.amount);
                    const gradientIndex = index % gradientMap.length;
                    const isPositive = percentageChange !== null && parseFloat(percentageChange) >= 0;

                    return (
                        <motion.div
                            key={entry.date}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1, duration: 0.3 }}
                            className="group/item relative overflow-hidden flex justify-between items-center bg-white/5 backdrop-blur-sm rounded-2xl p-4 hover:bg-white/10 hover:shadow-lg hover:shadow-blue-500/10 border border-white/5 hover:border-white/20 transition-all duration-300"
                        >
                            {/* Hover shine effect */}
                            <div className="absolute inset-0 opacity-0 group-hover/item:opacity-100 transition-opacity duration-300">
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/item:translate-x-full transition-transform duration-700" />
                            </div>

                            <div className="flex items-center gap-4 relative z-10">
                                <div
                                    className={`w-12 h-12 rounded-xl flex items-center justify-center text-white bg-gradient-to-br ${gradientMap[gradientIndex]} shadow-lg group-hover/item:scale-110 group-hover/item:rotate-3 transition-all duration-300`}
                                >
                                    <Calendar className="w-6 h-6" />
                                </div>
                                <div>
                                    <p className="font-bold text-white text-base">{formatDate(entry.date)}</p>
                                    <p className="text-sm text-white/60 mt-0.5">
                                        {entry.subscribers?.toLocaleString() || 0} subscribers
                                    </p>
                                </div>
                            </div>
                            <div className="text-right relative z-10">
                                <p className="text-green-400 font-bold text-lg">
                                    ${entry.amount?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
                                </p>
                                {percentageChange !== null && (
                                    <div className="flex items-center justify-end gap-1 mt-1">
                                        {isPositive ? (
                                            <TrendingUp className="w-3 h-3 text-emerald-400" />
                                        ) : (
                                            <TrendingDown className="w-3 h-3 text-red-400" />
                                        )}
                                        <p
                                            className={`text-xs font-semibold ${
                                                isPositive
                                                    ? "text-emerald-300"
                                                    : "text-red-300"
                                            }`}
                                        >
                                            {isPositive ? "+" : ""}
                                            {percentageChange}%
                                        </p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    );
                })}
            </CardContent>
        </Card>
    );
}

