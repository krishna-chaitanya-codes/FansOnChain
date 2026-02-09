"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    BarChart3,
    TrendingUp,
    Users,
    Video,
    CreditCard,
    UserCheck,
} from "lucide-react";

const NAV_ITEMS = [
    { href: "/creator/overview", label: "Overview", icon: <BarChart3 className="h-4 w-4" /> },
    { href: "/creator/content", label: "Content", icon: <Video className="h-4 w-4" /> },
    { href: "/creator/analytics", label: "Analytics", icon: <TrendingUp className="h-4 w-4" /> },
    { href: "/creator/fans", label: "Fans", icon: <Users className="h-4 w-4" /> },
    { href: "/creator/subscriptions", label: "Subscriptions", icon: <CreditCard className="h-4 w-4" /> },
    { href: "/creator/agents", label: "Agents", icon: <UserCheck className="h-4 w-4" /> },
];

export default function CreatorNavigation() {
    const pathname = usePathname();
    const router = useRouter();
    const isActive = (href) => pathname?.startsWith(href);

    return (
        <nav className="fixed top-[73px] left-0 right-0 z-[45] w-full hidden md:block bg-black/3 backdrop-blur-xl">
            <div className="container mx-auto px-6 py-2">
                <div className="flex gap-1 bg-black/20 backdrop-blur-xl border border-white/10 rounded-full px-1 py-0.5">
                    {NAV_ITEMS.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            prefetch
                            onMouseEnter={() => router.prefetch(item.href)}
                            onFocus={() => router.prefetch(item.href)}
                            className={`flex flex-1 items-center justify-center gap-2 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                                isActive(item.href)
                                    ? "text-white bg-gradient-to-r from-purple-500 to-pink-500 shadow-[0_0_15px_rgba(236,72,153,0.7)]"
                                    : "text-white hover:text-white hover:bg-white/5"
                            }`}
                        >
                            {item.icon}
                            {item.label}
                        </Link>
                    ))}
                </div>
            </div>
        </nav>
    );
}

