"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "@/lib/api/services";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Upload, CreditCard, Rocket, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import StatCard from "@/components/creator/StatCard";
import QuickUploadForm from "@/components/creator/UploadForm";
import EarningsTrend from "@/components/creator/EarningsTrend";
import TopContentCard from "@/components/creator/TopContentCard";

const DEFAULT_ANALYTICS = {
    totalEarnings: 0,
    monthlyEarnings: 0,
    subscribers: 0,
    newSubscribers: 0,
    totalViews: 0,
    monthlyViews: 0,
    averageRating: null,
    engagementRate: 0,
    payoutPending: 0,
};

export default function OverviewPage() {
    const [dashboardData, setDashboardData] = useState(null);
    const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

    const fetchDashboardData = useCallback(async () => {
        try {
            const data = await api.getCreatorDashboard();
            setDashboardData(data);
        } catch (error) {
            console.error("Failed to fetch dashboard data:", error);
            toast.error("Failed to load dashboard data");
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const analytics = dashboardData
        ? {
              totalEarnings: dashboardData.totalEarnings || 0,
              monthlyEarnings: 2847.32,
              subscribers: dashboardData.totalSubscribers || 0,
              newSubscribers: 156,
              totalViews: dashboardData.totalContentViews || 0,
              monthlyViews: 12847,
              averageRating: dashboardData.averageRating || null,
              engagementRate: 87.5,
              payoutPending: 1243.67,
          }
        : DEFAULT_ANALYTICS;

    return (
        <div className="space-y-8 pb-8">
            {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <StatCard
                            title="Total Earnings"
                            value={`$${analytics.totalEarnings.toLocaleString()}`}
                            color="from-green-500 to-emerald-500"
                            index={0}
                        />
                        <StatCard
                            title="Subscribers"
                            value={analytics.subscribers.toLocaleString()}
                            color="from-blue-500 to-cyan-500"
                            index={1}
                        />
                    </div>

                    {/* Quick Actions Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3, duration: 0.5 }}
                    >
                        <Card className="relative overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-white/10 shadow-xl hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-500">
                            {/* Animated background pattern */}
                            <div className="absolute inset-0 opacity-10">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl" />
                                <div className="absolute bottom-0 left-0 w-64 h-64 bg-pink-500 rounded-full blur-3xl" />
                            </div>
                            
                            <CardHeader className="relative z-10">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                                        <Rocket className="h-5 w-5 text-white" />
                                    </div>
                                    <CardTitle className="text-2xl font-bold text-white">Quick Actions</CardTitle>
                                </div>
                                <CardDescription className="text-purple-200/90 text-base">
                                Jump into creating and managing your content
                            </CardDescription>
                        </CardHeader>
                            <CardContent className="relative z-10">
                            <div className="flex flex-wrap gap-4">
                                <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                                    <DialogTrigger asChild>
                                            <motion.div
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                                className="w-full sm:w-56"
                                            >
                                                <Button className="group h-16 w-full bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-600 text-white justify-center shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:from-purple-500 hover:to-indigo-500 transition-all duration-300 border border-purple-400/20">
                                                    <Upload className="h-6 w-6 mr-2 group-hover:rotate-12 transition-transform" /> 
                                                    Upload Content
                                        </Button>
                                            </motion.div>
                                    </DialogTrigger>

                                        <DialogContent className="bg-black/95 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-6 sm:max-w-md">
                                        <DialogHeader>
                                                <DialogTitle className="text-xl font-semibold text-white">
                                                Upload New Content
                                            </DialogTitle>
                                            <DialogDescription className="text-sm text-gray-400">
                                                Share your latest creation with your fans
                                            </DialogDescription>
                                        </DialogHeader>

                                        <QuickUploadForm
                                            onSuccess={fetchDashboardData}
                                            onClose={() => setUploadDialogOpen(false)}
                                        />
                                    </DialogContent>
                                </Dialog>

                                    <Link href="/creator/subscriptions" className="w-full sm:w-56">
                                        <motion.div
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            className="w-full"
                                        >
                                            <Button className="group h-16 w-full bg-gradient-to-r from-green-600 via-emerald-500 to-green-600 text-white justify-center shadow-lg shadow-green-500/30 hover:shadow-green-500/50 hover:from-green-500 hover:to-emerald-500 transition-all duration-300 border border-green-400/20">
                                                <CreditCard className="h-6 w-6 mr-2 group-hover:scale-110 transition-transform" /> 
                                                Manage Subscriptions
                                    </Button>
                                        </motion.div>
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                    </motion.div>

                    {/* Bottom Grid */}
                    <div className="grid lg:grid-cols-2 gap-6 items-start">
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.4, duration: 0.5 }}
                        >
                        <EarningsTrend />
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.5, duration: 0.5 }}
                        >
                        <TopContentCard />
                        </motion.div>
                    </div>
        </div>
    );
}

