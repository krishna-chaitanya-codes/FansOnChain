'use client';

import { useState } from "react";
import { Crown, Instagram, Youtube, Facebook, Send } from "lucide-react";
import { APP_VERSION_LABEL } from "@/lib/config/appVersion";
import ContactFormModal from "@/components/modals/ContactFormModal";
import FOCIcon from "@/app/icon.png";
import Image from "next/image";

// Custom X (Twitter) logo component
const XIcon = ({ className = "w-5 h-5" }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export function SiteFooter({ className = "", isLoggedIn = false }) {
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  return (
    <footer className={`relative lg:z-40 border-t border-white/10 bg-gradient-to-b from-[#1a0b2e]/70 via-[#271545]/60 to-[#1a0b2e]/90 backdrop-blur-sm mt-16 ${className}`}>
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] gap-8 lg:gap-12 mb-12">
        <div className="min-w-0">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 flex-shrink-0 relative">
                <Image src={FOCIcon} alt="FOC" fill className="object-contain" />
              </div>
              <div className="flex items-baseline gap-2 flex-nowrap min-w-0">
                <span className="text-lg font-bold whitespace-nowrap">Fans On Chain</span>
                <span className="text-[8px] lg:text-[9px] font-semibold uppercase tracking-wider text-white/45 whitespace-nowrap flex-shrink-0">
                  {APP_VERSION_LABEL}
                </span>
              </div>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">
              The next-generation creator economy platform powered by blockchain technology.
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Legal</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <a href="/legal/usc-2257" className="hover:text-white transition-colors">
                  USC 2257
                </a>
              </li>
              <li>
                <a href="/legal/anti-slavery-anti-trafficking" className="hover:text-white transition-colors">
                  Anti-Slavery Anti-Trafficking Statement
                </a>
              </li>
              <li>
                <a href="/legal/appeals-policy" className="hover:text-white transition-colors">
                  Appeals Policy
                </a>
              </li>
              <li>
                <a href="/legal/complaints-policy" className="hover:text-white transition-colors">
                  Complaints Policy FOC
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Support</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              {isLoggedIn ? (
                // Only show Contact for logged-in users (fan/creator pages)
                <li>
                  <button 
                    onClick={() => setIsContactModalOpen(true)}
                    className="hover:text-white transition-colors text-left w-full"
                  >
                    Contact Us
                  </button>
                </li>
              ) : (
                // Show all links for public pages
                <>
                  <li>
                    <a href="#help" className="hover:text-white transition-colors">
                      Help Center
                    </a>
                  </li>
                  <li>
                    <a href="#community" className="hover:text-white transition-colors">
                      Community
                    </a>
                  </li>
                  <li>
                    <button 
                      onClick={() => setIsContactModalOpen(true)}
                      className="hover:text-white transition-colors text-left w-full"
                    >
                      Contact
                    </button>
                  </li>
                  <li>
                    <a href="#status" className="hover:text-white transition-colors">
                      Status
                    </a>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Follow Us</h3>
            <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-start">
              <div className="flex items-center gap-3">
                <a
                  href="https://x.com/fansonchainlive"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-pink-500/20 hover:text-pink-400 transition-all"
                  aria-label="X (formerly Twitter)"
                >
                  <XIcon className="w-5 h-5" />
                </a>
                <a
                  href="https://www.facebook.com/Fansonchainlive"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-pink-500/20 hover:text-pink-400 transition-all"
                  aria-label="Facebook"
                >
                  <Facebook className="w-5 h-5" />
                </a>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href="https://www.instagram.com/fansonchainlive/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-pink-500/20 hover:text-pink-400 transition-all"
                  aria-label="Instagram"
                >
                  <Instagram className="w-5 h-5" />
                </a>
                <a
                  href="https://t.me/Fansonchainlive"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-pink-500/20 hover:text-pink-400 transition-all"
                  aria-label="Telegram"
                >
                  <Send className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <div className="text-center">
            © 2026 Fans On Chain. All rights reserved.
          </div>
        </div>
      </div>
      
      {/* Contact Form Modal */}
      <ContactFormModal 
        open={isContactModalOpen} 
        onOpenChange={setIsContactModalOpen} 
      />
    </footer>
  );
}


