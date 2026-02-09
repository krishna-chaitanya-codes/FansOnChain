"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const Tooltip = React.forwardRef(
  ({ children, content, className, ...props }, ref) => {
    const [isVisible, setIsVisible] = React.useState(false);

    return (
      <div
        ref={ref}
        className="relative inline-block"
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        {...props}
      >
        {children}
        {isVisible && content && (
          <div
            className={cn(
              "absolute z-50 px-3 py-1.5 text-sm text-white bg-gray-900 rounded-lg shadow-lg pointer-events-none whitespace-nowrap",
              "top-full left-1/2 -translate-x-1/2 mt-2",
              "before:content-[''] before:absolute before:bottom-full before:left-1/2 before:-translate-x-1/2",
              "before:border-4 before:border-transparent before:border-b-gray-900",
              className
            )}
          >
            {content}
          </div>
        )}
      </div>
    );
  }
);

Tooltip.displayName = "Tooltip";

export { Tooltip };

