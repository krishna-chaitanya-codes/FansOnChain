"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * ComingSoonBanner - Premium pill-shaped coming soon banner
 * 
 * A beautiful, animated banner for displaying "Coming Soon" messages
 * with customizable icon, title, description, and badge.
 * 
 * @param {Object} props
 * @param {string} props.category - Category label (e.g., "Featured Content")
 * @param {string} props.title - Main title (e.g., "Coming Soon")
 * @param {string} props.description - Description text
 * @param {string} props.badge - Badge text (e.g., "Featured")
 * @param {React.ReactNode} props.icon - Custom icon component
 * @param {string} props.className - Additional CSS classes
 */
export function ComingSoonBanner({
  category = "Featured Content",
  title = "Coming Soon",
  description = "Exclusive content from your favorite creators is almost ready. Stay tuned for premium posts and special offerings.",
  badge = "✨ Featured",
  icon: Icon = Sparkles,
  className,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -15, scale: 0.95 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={cn("flex justify-center items-center w-full px-4", className)}
    >
      {/* Premium Pill-shaped Banner - Optimized width */}
      <div className={cn(
        "w-auto max-w-2xl h-auto md:h-20",
        "rounded-2xl md:rounded-full",
        "glass-strong backdrop-blur-2xl",
        "shadow-[0_20px_50px_rgba(0,0,0,0.4)]",
        "flex flex-col md:flex-row items-center gap-3 md:gap-5",
        "px-5 md:px-6 py-5 md:py-0",
        "text-white",
        "border border-white/20 hover:border-white/30",
        "transition-all duration-300"
      )}>
        
        {/* Left icon container with animated gradient */}
        <div className="flex items-center gap-3 mr-0 md:mr-4">
          <div className="relative h-11 w-11 md:h-10 md:w-10 rounded-xl overflow-hidden">
            {/* Animated gradient background */}
            <motion.div 
              className="absolute inset-0 bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500"
              animate={{
                background: [
                  "linear-gradient(135deg, #a855f7, #ec4899, #f97316)",
                  "linear-gradient(180deg, #ec4899, #f97316, #a855f7)",
                  "linear-gradient(225deg, #f97316, #a855f7, #ec4899)",
                  "linear-gradient(270deg, #a855f7, #ec4899, #f97316)",
                  "linear-gradient(135deg, #a855f7, #ec4899, #f97316)",
                ],
              }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            />
            <div className={cn(
              "relative w-full h-full bg-white/10",
              "border border-white/20",
              "flex items-center justify-center backdrop-blur-sm"
            )}>
              <motion.div
                animate={{ 
                  scale: [1, 1.15, 1],
                  rotate: [0, 8, -8, 0]
                }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                <Icon className="h-5 w-5 md:h-4 md:w-4 text-white" />
              </motion.div>
            </div>
          </div>

          <div className="flex flex-col">
            <motion.span 
              className="text-[10px] tracking-[0.15em] uppercase text-white/50 font-medium"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              {category}
            </motion.span>
            <motion.span 
              className="text-xl md:text-lg tracking-normal text-white font-bold"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {title}
            </motion.span>
          </div>
        </div>
        
        {/* Right status badge with glow effect */}
        <motion.div 
          className="ml-0 md:ml-4"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
        >
          <motion.span 
            className={cn(
              "px-4 py-2 text-[10px] uppercase tracking-[0.12em] font-semibold",
              "rounded-full border border-purple-400/50",
              "bg-gradient-to-r from-purple-500/20 to-pink-500/20",
              "shadow-[0_0_20px_rgba(168,85,247,0.4)]",
              "hover:shadow-[0_0_30px_rgba(168,85,247,0.6)]",
              "transition-all duration-300 cursor-pointer"
            )}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
          >
            {badge}
          </motion.span>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default ComingSoonBanner;

