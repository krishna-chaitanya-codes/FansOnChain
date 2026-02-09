"use client";

import React from "react";
import { usePathname } from "next/navigation";
import LanguageSwitcher from "./LanguageSwitcher";

export default function LanguageSwitcherWrapper() {
  const pathname = usePathname();
  
  // Show language switcher on all pages
  // Hide on landing page and on mobile for fan/creator pages (they have it in hamburger menu)
  if (pathname === '/') {
    return null;
  }
  
  // Hide on mobile for fan/creator pages since they have language switcher in hamburger menu
  const isFanOrCreatorPage = pathname.startsWith('/fan') || pathname.startsWith('/creator') || pathname.startsWith('/profile');
  
  if (isFanOrCreatorPage) {
    return null;
  }
  
  return (
    <div className={`fixed top-4 right-4 z-[100] animate-in fade-in-0 slide-in-from-top-2 duration-500 max-sm:top-2 max-sm:right-2 ${isFanOrCreatorPage ? 'hidden md:block' : ''}`}>
      <LanguageSwitcher />
    </div>
  );
}

