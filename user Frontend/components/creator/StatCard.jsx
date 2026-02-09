"use client";

import React from "react";
import { DollarSign, Users, Eye, Star, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export default function StatCard({ title, value, sub, color, index = 0 }) {
    const getIcon = () => {
        switch (title) {
            case "Total Earnings":
                return <DollarSign className="h-6 w-6 text-white" />;
            case "Subscribers":
                return <Users className="h-6 w-6 text-white" />;
            case "Content Views":
                return <Eye className="h-6 w-6 text-white" />;
            case "Average Rating":
                return <Star className="h-6 w-6 text-white" />;
            default:
                return null;
        }
    };

    const getGradientColors = () => {
        switch (title) {
            case "Total Earnings":
                return {
                    bg: "from-green-500/20 via-emerald-500/20 to-green-500/20",
                    iconBg: "from-green-500 to-emerald-500",
                    glow: "shadow-green-500/20",
                    textAccent: "text-green-400"
                };
            case "Subscribers":
                return {
                    bg: "from-blue-500/20 via-cyan-500/20 to-blue-500/20",
                    iconBg: "from-blue-500 to-cyan-500",
                    glow: "shadow-blue-500/20",
                    textAccent: "text-sky-400"
                };
            case "Content Views":
                return {
                    bg: "from-purple-500/20 via-pink-500/20 to-purple-500/20",
                    iconBg: "from-purple-500 to-pink-500",
                    glow: "shadow-purple-500/20",
                    textAccent: "text-purple-400"
                };
            case "Average Rating":
                return {
                    bg: "from-yellow-500/20 via-orange-500/20 to-yellow-500/20",
                    iconBg: "from-yellow-500 to-orange-500",
                    glow: "shadow-yellow-500/20",
                    textAccent: "text-yellow-400"
                };
            default:
                return {
                    bg: "from-gray-500/20 via-gray-500/20 to-gray-500/20",
                    iconBg: "from-gray-500 to-gray-600",
                    glow: "shadow-gray-500/20",
                    textAccent: "text-gray-400"
                };
        }
    };

    const gradients = getGradientColors();

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.5 }}
            className="group relative overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-lg hover:shadow-2xl hover:shadow-purple-500/10 hover:border-white/20 transition-all duration-500"
        >
            {/* Animated gradient background */}
            <div className={`absolute inset-0 bg-gradient-to-br ${gradients.bg} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
            
            {/* Shine effect on hover */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            </div>

            {/* Icon with glow effect */}
            <div className="relative flex items-start justify-between mb-4">
                <div className={`relative w-14 h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br ${gradients.iconBg} ${gradients.glow} shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                    {getIcon()}
                    <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${gradients.iconBg} opacity-0 group-hover:opacity-50 blur-xl transition-opacity duration-300`} />
                </div>
                {sub && (
                    <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/10 backdrop-blur-sm">
                        <TrendingUp className="h-3 w-3 text-green-400" />
                        <span className="text-xs text-green-400 font-medium">{sub}</span>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="relative z-10">
                <h3 className="text-sm font-medium text-white/70 uppercase tracking-wider mb-2">{title}</h3>
                <motion.p 
                    className="text-4xl font-bold text-white mb-1"
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: index * 0.1 + 0.2, duration: 0.3 }}
                >
                    {value}
                </motion.p>
                {sub && (
                    <p className={`text-xs font-medium mt-2 ${gradients.textAccent}`}>
                        {sub}
                    </p>
                )}
            </div>

            {/* Decorative corner accent */}
            <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${gradients.iconBg} opacity-0 group-hover:opacity-10 rounded-bl-full transition-opacity duration-300`} />
        </motion.div>
    );
}

