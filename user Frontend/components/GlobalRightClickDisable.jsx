'use client';

import { useDisableRightClick } from '@/hooks/useDisableRightClick';

/**
 * Global component to disable right-click across all pages
 * This component should be added to the root layout
 */
export default function GlobalRightClickDisable() {
  // Enable right-click disable globally with block icon
  useDisableRightClick({ 
    showMessage: true, 
    disableKeyboardShortcuts: true 
  });

  // This component doesn't render anything
  return null;
}

