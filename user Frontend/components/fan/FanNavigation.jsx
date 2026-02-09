"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    Search,
    Heart,
    Radio,
    MessageCircle,
    User,
} from "lucide-react";

const NAV_ITEMS = [
    { href: "/fan/dashboard/discover", label: "Discover", icon: <Search className="h-4 w-4" /> },
    { href: "/fan/dashboard/subscriptions", label: "Subscriptions", icon: <Heart className="h-4 w-4" /> },
    { href: "/fan/dashboard/live", label: "Live", icon: <Radio className="h-4 w-4" /> },
    { href: "/fan/dashboard/messages", label: "Messages", icon: <MessageCircle className="h-4 w-4" /> },
    { href: "/fan/dashboard/profile", label: "Profile", icon: <User className="h-4 w-4" /> },
];

export default function FanNavigation() {
    const pathname = usePathname();
    const router = useRouter();
    const isActive = (href) => pathname?.startsWith(href);

    return (
        <nav className="fixed top-[85px] left-0 right-0 z-40 w-full py-2 hidden md:block">
            <div className="container mx-auto px-6">
                {/* Outer rounded container */}
                {/* <div className="bg-slate-800/80 backdrop-blur-xl rounded-2xl px-2 py-2"> */}
                    {/* Inner rounded container with border */}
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
            {/* </div> */}
        </nav>
    );
}

