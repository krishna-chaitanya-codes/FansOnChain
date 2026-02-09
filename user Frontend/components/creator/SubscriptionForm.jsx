"use client";

import React from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/services";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tag, DollarSign, CreditCard } from "lucide-react";
import { motion } from "framer-motion";

export default function SubscriptionForm({ onSuccess, onClose, initialSubscription = null, mode = "create" }) {
    const isEditMode = mode === "edit";
    const [name, setName] = React.useState("");
    const [priceUsd, setPriceUsd] = React.useState("");
    const [loading, setLoading] = React.useState(false);

    React.useEffect(() => {
        if (initialSubscription) {
            setName(initialSubscription.name || "");
            setPriceUsd(initialSubscription.priceUsd?.toString() || "");
        } else {
            setName("");
            setPriceUsd("");
        }
    }, [initialSubscription]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!name.trim()) {
            toast.error("Please enter a subscription name");
            return;
        }

        if (!priceUsd || !priceUsd.trim()) {
            toast.error("Please enter a price in USD");
            return;
        }

        setLoading(true);

        try {
            const payload = {
                name: name.trim(),
                priceUsd: parseFloat(priceUsd),
            };

            if (isEditMode && initialSubscription?.id) {
                await api.updateSubscriptionTier(initialSubscription.id, payload);
            } else {
                await api.createSubscriptionTier(payload);
            }

            // Reset form
            setName("");
            setPriceUsd("");

            if (onSuccess) {
                onSuccess();
            }
            if (onClose) {
                onClose();
            }
        } catch (error) {
            console.error("Failed to save subscription:", error);
            const errorMessage =
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.message ||
                "Failed to save subscription";
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6 mt-6">
            {/* Name Field */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="space-y-2"
            >
                <Label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                    <Tag className="w-4 h-4 text-purple-400" />
                    Name <span className="text-red-400">*</span>
                </Label>
                <div className="relative group">
                    <Select 
                        key={initialSubscription?.id || 'new'}
                        value={name || initialSubscription?.name || undefined} 
                        onValueChange={(value) => {
                            setName(value);
                        }} 
                        required
                    >
                        <SelectTrigger className="bg-white/5 border-white/20 text-white w-full py-3 rounded-xl focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200">
                            <SelectValue placeholder="Select subscription tier" />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900/95 backdrop-blur-xl text-white border-white/10 rounded-xl">
                            <SelectItem value="premium" className="hover:bg-white/10">Premium</SelectItem>
                        </SelectContent>
                    </Select>
                    {/* Select glow effect */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
                </div>
            </motion.div>

            {/* Price (USD) Field */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="space-y-2"
            >
                <Label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-green-400" />
                    Price (USD) <span className="text-red-400">*</span>
                </Label>
                <div className="relative group">
                    <Input
                        type="number"
                        step="0.01"
                        placeholder="e.g., 100"
                        value={priceUsd}
                        onChange={(e) => setPriceUsd(e.target.value)}
                        required
                        style={{ userSelect: 'text', WebkitUserSelect: 'text' }}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-500 pl-4 pr-4 py-3 rounded-xl focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200 select-text"
                    />
                    {/* Input glow effect */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
                </div>
            </motion.div>

            {/* Submit Button */}
            <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex justify-end gap-3 pt-4 border-t border-white/10"
            >
                {onClose && (
                    <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="px-6 py-3 bg-white/10 border border-white/20 text-white rounded-xl hover:bg-white/20 transition-all font-medium shadow-md hover:shadow-lg hover:shadow-white/10"
                        >
                            Cancel
                        </Button>
                    </motion.div>
                )}
                <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                >
                    <Button
                        type="submit"
                        disabled={loading}
                        className="group relative overflow-hidden bg-gradient-to-r from-pink-600 via-purple-600 to-pink-600 text-white font-semibold px-8 py-3 rounded-xl shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:from-pink-500 hover:via-purple-500 hover:to-pink-500 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed border border-purple-400/20"
                    >
                        {/* Shimmer effect */}
                        <motion.div
                            animate={{
                                x: ["-100%", "100%"],
                            }}
                            transition={{
                                duration: 2,
                                repeat: Infinity,
                                ease: "linear",
                            }}
                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                        />
                        <span className="relative z-10 flex items-center gap-2">
                            {loading ? (
                                <>
                                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    {isEditMode ? "Saving..." : "Creating..."}
                                </>
                            ) : (
                                <>
                                    <CreditCard className="w-5 h-5 group-hover:rotate-12 transition-transform duration-300" />
                                    {isEditMode ? "Save Changes" : "Create Subscription"}
                                </>
                            )}
                        </span>
                    </Button>
                </motion.div>
            </motion.div>
        </form>
    );
}

