"use client";

import React, { useCallback, useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { api } from "@/lib/api/services";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, DollarSign, Calendar, CreditCard, Sparkles, Plus, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import SubscriptionForm from "@/components/creator/SubscriptionForm";

export default function SubscriptionsPage() {
    const [subscriptions, setSubscriptions] = useState([]);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedSubscription, setSelectedSubscription] = useState(null);
    const [deletingSubscriptionId, setDeletingSubscriptionId] = useState(null);
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [subscriptionToEdit, setSubscriptionToEdit] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");

    const fetchSubscriptions = useCallback(async () => {
        try {
            const data = await api.getSubscriptionTiers();
            setSubscriptions(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Failed to fetch subscriptions:", error);
            toast.error("Unable to load subscriptions");
        }
    }, []);

    useEffect(() => {
        fetchSubscriptions();
    }, [fetchSubscriptions]);

    const handleDeleteSubscription = async () => {
        const subscriptionId = selectedSubscription?.id;
        if (!subscriptionId) return;
        try {
            setDeletingSubscriptionId(subscriptionId);
            await api.deleteSubscriptionTier(subscriptionId);
            setSubscriptions((prev) => prev.filter((item) => item.id !== subscriptionId));
            setDeleteDialogOpen(false);
            setSelectedSubscription(null);
        } catch (error) {
            console.error("Failed to delete subscription:", error);
        } finally {
            setDeletingSubscriptionId(null);
        }
    };

    const filteredSubscriptions = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();
        return subscriptions.filter((subscription) => {
            const matchesSearch =
                !search ||
                subscription.name?.toLowerCase().includes(search) ||
                subscription.billingCycle?.toLowerCase().includes(search);
            return matchesSearch;
        });
    }, [subscriptions, searchTerm]);

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        try {
            return new Date(dateString).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
            });
        } catch {
            return dateString;
        }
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
                        <CreditCard className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-3xl font-bold text-white">Subscription Tiers</h2>
                        <p className="text-sm text-purple-200/70 mt-1">Create and manage your subscription plans</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                        <Input
                            placeholder="Search subscriptions..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-10 w-full md:w-60 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-400 transition-all"
                        />
                    </div>
                    <Dialog open={createDialogOpen} onOpenChange={(open) => setCreateDialogOpen(open)}>
                        <DialogTrigger asChild>
                            <motion.div
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                <Button
                                    className="bg-gradient-to-r from-pink-500 to-purple-500 text-white font-semibold px-5 shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all"
                                    onClick={() => setCreateDialogOpen(true)}
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    New Subscription
                                </Button>
                            </motion.div>
                        </DialogTrigger>

                        <DialogContent className="relative bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 text-white border border-white/20 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-purple-500/20 p-0 sm:max-w-md md:max-w-lg">
                            {/* Animated gradient background */}
                            <div className="absolute inset-0 opacity-30 pointer-events-none">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl animate-pulse" />
                                <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
                            </div>
                            
                            <DialogHeader className="relative z-10 px-6 pt-6 pb-4 border-b border-white/10 flex-shrink-0">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/50">
                                        <CreditCard className="h-5 w-5 text-white" />
                                    </div>
                                    <div>
                                        <DialogTitle className="text-xl font-bold text-white">
                                            Create New Subscription Tier
                                        </DialogTitle>
                                        <p className="text-xs text-purple-200/70 mt-0.5">Set up a new subscription plan for your fans</p>
                                    </div>
                                </div>
                            </DialogHeader>

                            <div className="relative z-10 px-6 pb-6 overflow-y-auto flex-1 min-h-0 scrollbar-hide">
                                <SubscriptionForm
                                    onSuccess={() => {
                                        fetchSubscriptions();
                                        setCreateDialogOpen(false);
                                    }}
                                    onClose={() => setCreateDialogOpen(false)}
                                />
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </motion.div>

            {filteredSubscriptions.length === 0 ? (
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
                        <CreditCard className="w-16 h-16 text-white/30 mx-auto mb-4" />
                        <p className="text-white text-lg font-semibold mb-2">No subscription tiers yet</p>
                        <p className="text-white/60 text-sm">Create your first subscription tier to get started!</p>
                    </CardContent>
                </motion.div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredSubscriptions.map((subscription, index) => {
                        return (
                            <motion.div
                                key={subscription.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05, duration: 0.4 }}
                                whileHover={{ scale: 1.02 }}
                                className="relative overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-500 group"
                            >
                                {/* Animated background pattern */}
                                <div className="absolute inset-0 opacity-10">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
                                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-pink-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
                                </div>

                                {/* Shine effect on hover */}
                                <div className="absolute inset-0 overflow-hidden">
                                    <div className="absolute top-0 left-0 w-full h-full shimmer-sweep opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                </div>

                                <div className="p-6 relative z-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                                                <Sparkles className="w-5 h-5 text-white" />
                                            </div>
                                            <h3 className="font-bold text-xl text-white">{subscription.name}</h3>
                                        </div>
                                        {subscription.isActive ? (
                                            <Badge className="bg-green-500/20 text-green-300 border border-green-400/50 text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                                                Active
                                            </Badge>
                                        ) : (
                                            <Badge className="bg-gray-500/20 text-gray-300 border border-gray-400/50 text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                                                Inactive
                                            </Badge>
                                        )}
                                    </div>
                                    
                                    <div className="flex items-center gap-2 mb-4 text-xs text-white/60">
                                        <Calendar className="w-3 h-3 text-purple-400" />
                                        <span>Created: {formatDate(subscription.createdAt)}</span>
                                    </div>

                                    <div className="space-y-3 mb-4 p-4 bg-white/5 rounded-xl border border-white/10">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <DollarSign className="w-4 h-4 text-green-400" />
                                                <span className="text-sm text-white/70">Crypto Price</span>
                                            </div>
                                            <span className="text-white font-bold">{subscription.priceCrypto}</span>
                                        </div>
                                        {subscription.priceUsd && (
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <DollarSign className="w-4 h-4 text-green-400" />
                                                    <span className="text-sm text-white/70">USD Price</span>
                                                </div>
                                                <span className="text-white font-bold">${subscription.priceUsd}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center justify-between pt-2 border-t border-white/10">
                                            <div className="flex items-center gap-2">
                                                <Calendar className="w-4 h-4 text-blue-400" />
                                                <span className="text-sm text-white/70">Billing</span>
                                            </div>
                                            <span className="text-white font-semibold capitalize">{subscription.billingCycle}</span>
                                        </div>
                                        {subscription.currency && (
                                            <div className="flex items-center justify-between pt-2 border-t border-white/10">
                                                <span className="text-sm text-white/70">Currency</span>
                                                <span className="text-white font-semibold">{subscription.currency}</span>
                                            </div>
                                        )}
                                    </div>

                                    {subscription.benefits && (
                                        <div className="mb-4 p-3 bg-white/5 rounded-lg border border-white/10">
                                            <p className="text-xs text-white/60 mb-1 font-semibold">Benefits:</p>
                                            <p className="text-xs text-white">
                                                {typeof subscription.benefits === "string"
                                                    ? subscription.benefits
                                                    : JSON.stringify(subscription.benefits)}
                                            </p>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between pt-4 border-t border-white/10">
                                        <button
                                            className="flex items-center gap-2 px-4 py-2 rounded-lg text-white hover:bg-white/10 transition-all hover:scale-105"
                                            onClick={() => {
                                                setSubscriptionToEdit(subscription);
                                                setEditDialogOpen(true);
                                            }}
                                        >
                                            <Edit className="w-4 h-4" />
                                            <span className="text-sm font-medium">Edit</span>
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            )}

            <Dialog
                open={editDialogOpen}
                onOpenChange={(open) => {
                    setEditDialogOpen(open);
                    if (!open) {
                        setSubscriptionToEdit(null);
                    }
                }}
            >
                <DialogContent className="relative bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 text-white border border-white/20 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-purple-500/20 p-0 sm:max-w-md md:max-w-lg">
                    {/* Animated gradient background */}
                    <div className="absolute inset-0 opacity-30 pointer-events-none">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl animate-pulse" />
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
                    </div>
                    
                    <DialogHeader className="relative z-10 px-6 pt-6 pb-4 border-b border-white/10 flex-shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/50">
                                <CreditCard className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl font-bold text-white">Edit Subscription Tier</DialogTitle>
                                <p className="text-xs text-purple-200/70 mt-0.5">Update your subscription plan details</p>
                            </div>
                        </div>
                    </DialogHeader>
                    {subscriptionToEdit && (
                        <div className="relative z-10 px-6 pb-6 overflow-y-auto flex-1 min-h-0 scrollbar-hide">
                            <SubscriptionForm
                                mode="edit"
                                initialSubscription={subscriptionToEdit}
                                onSuccess={() => {
                                    fetchSubscriptions();
                                    setEditDialogOpen(false);
                                    setSubscriptionToEdit(null);
                                }}
                                onClose={() => {
                                    setEditDialogOpen(false);
                                    setSubscriptionToEdit(null);
                                }}
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog
                open={deleteDialogOpen}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeleteDialogOpen(false);
                        setSelectedSubscription(null);
                    }
                }}
            >
                <DialogContent className="bg-black/90 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-6 sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-semibold text-white">Delete Subscription Tier</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 text-sm text-gray-300">
                        <p>
                            Are you sure you want to delete "{selectedSubscription?.name}"? This action cannot be undone.
                        </p>
                        <p>Billing Cycle: {selectedSubscription?.billingCycle}</p>
                        <p>Price: {selectedSubscription?.priceCrypto} {selectedSubscription?.currency || "crypto"}</p>
                    </div>
                    <DialogFooter className="mt-6 flex justify-end gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            className="text-slate-900 bg-white hover:bg-gray-100 border-white/30"
                            onClick={() => {
                                setDeleteDialogOpen(false);
                                setSelectedSubscription(null);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            className="bg-red-500 hover:bg-red-600 text-white"
                            onClick={handleDeleteSubscription}
                            disabled={!!deletingSubscriptionId}
                        >
                            {deletingSubscriptionId ? "Deleting..." : "Delete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

