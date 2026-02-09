"use client";

import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * SectionHeader - Reusable section header with icon, title, and action button
 * 
 * A beautiful, animated section header component with customizable icon,
 * title, subtitle, and optional action button.
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.icon - Icon component to display
 * @param {string} props.title - Main title text
 * @param {string} props.subtitle - Optional subtitle text
 * @param {string} props.actionText - Optional action button text
 * @param {Function} props.onAction - Callback when action button is clicked
 * @param {string} props.gradientFrom - Gradient start color
 * @param {string} props.gradientTo - Gradient end color
 * @param {string} props.className - Additional CSS classes
 */
export function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  actionText = "View All",
  onAction,
  gradientFrom = "purple-500",
  gradientTo = "pink-500",
  iconGradient,
  className,
}) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={cn("mb-6 md:mb-8 flex items-center justify-between px-4 md:px-6", className)}
    >
      <div className="flex items-center gap-3 md:gap-4">
        {/* Icon Container with Animated Gradient */}
        <div className="relative w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl overflow-hidden flex-shrink-0">
          {/* Animated gradient background blur */}
          <motion.div 
            className={cn(
              "absolute inset-0 blur-sm",
              iconGradient || `bg-gradient-to-br from-${gradientFrom} via-pink-500 to-orange-600`
            )}
            animate={{
              background: [
                `linear-gradient(135deg, var(--tw-gradient-from), var(--tw-gradient-via), var(--tw-gradient-to))`,
                `linear-gradient(225deg, var(--tw-gradient-from), var(--tw-gradient-via), var(--tw-gradient-to))`,
                `linear-gradient(315deg, var(--tw-gradient-from), var(--tw-gradient-via), var(--tw-gradient-to))`,
                `linear-gradient(135deg, var(--tw-gradient-from), var(--tw-gradient-via), var(--tw-gradient-to))`,
              ],
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            style={{
              "--tw-gradient-from": "#a855f7",
              "--tw-gradient-via": "#ec4899",
              "--tw-gradient-to": "#ea580c",
            }}
          />
          
          {/* Glass container */}
          <div className={cn(
            "relative w-full h-full glass-strong",
            "flex items-center justify-center",
            "backdrop-blur-xl border border-white/20",
            "shadow-2xl shadow-purple-500/30"
          )}>
            {Icon && (
              <motion.div
                animate={{ 
                  scale: [1, 1.1, 1],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                <Icon className="w-5 h-5 md:w-7 md:h-7 text-white" />
              </motion.div>
            )}
          </div>
        </div>

        {/* Title and Subtitle */}
        <div className="min-w-0 flex-1">
          <motion.h2 
            className="text-base md:text-lg font-black text-white text-balance leading-tight md:leading-normal"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, duration: 0.4 }}
          >
            {title}
          </motion.h2>
          {subtitle && (
            <motion.p 
              className="text-xs md:text-sm text-white/60 mt-0.5 md:mt-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.4 }}
            >
              {subtitle}
            </motion.p>
          )}
        </div>
      </div>

      {/* Action Button - Clean style without border - Hidden on mobile since it's in hamburger menu */}
      {onAction && (
        <motion.button
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          whileHover={{ scale: 1.05, x: 3 }}
          whileTap={{ scale: 0.98 }}
          onClick={onAction}
          className={cn(
            "hidden md:flex items-center gap-1 text-[1px] font-medium text-white/60 hover:text-white",
            "bg-white/5 hover:bg-white/15",
            "rounded-full px-1 py-0",
            "transition-all duration-300",
            "group"
          )}
        >
          {actionText}
          <ChevronRight className="w-2.5 h-2.5 transition-transform duration-300 group-hover:translate-x-1" />
        </motion.button>
      )}
    </motion.div>
  );
}

export default SectionHeader;

