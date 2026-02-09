'use client';

import { useEffect } from 'react';

/**
 * Hook to disable right-click context menu and developer tools shortcuts
 * 
 * @param {Object} options - Hook options
 * @param {boolean} options.showMessage - Whether to show a custom message when right-click is disabled (default: true)
 * @param {boolean} options.disableKeyboardShortcuts - Whether to disable keyboard shortcuts like F12, Ctrl+Shift+I (default: true)
 */
export const useDisableRightClick = ({ 
  showMessage = true, 
  disableKeyboardShortcuts = true 
} = {}) => {
  useEffect(() => {
    // Function to show custom message
    const showCustomMessage = (x, y) => {
      // Remove any existing message
      const existing = document.getElementById('custom-right-click-msg');
      if (existing) {
        existing.remove();
      }

      // Create and show block icon
      const msg = document.createElement('div');
      msg.id = 'custom-right-click-msg';
      
      // Block/Prohibited icon SVG - red circle with diagonal line, mouse pointer size
      const blockIconSVG = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="10" stroke="#ef4444" stroke-width="2.5" fill="none"/>
          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
      `;
      
      msg.innerHTML = blockIconSVG;
      msg.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        transform: translate(-50%, -50%);
        z-index: 99999;
        pointer-events: none;
        animation: fadeInOutIcon 2s ease-in-out;
        display: flex;
        align-items: center;
        justify-content: center;
      `;

      // Add animation if not already present
      if (!document.getElementById('right-click-animation-style')) {
        const style = document.createElement('style');
        style.id = 'right-click-animation-style';
        style.textContent = `
          @keyframes fadeInOutIcon {
            0% { opacity: 0; transform: translate(-50%, -50%) scale(0.5); }
            15% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
            20% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            100% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
          }
        `;
        document.head.appendChild(style);
      }

      document.body.appendChild(msg);

      // Remove message after 2 seconds
      setTimeout(() => {
        if (msg.parentNode) {
          msg.remove();
        }
      }, 2000);
    };

    // Prevent context menu
    const handleContextMenu = (e) => {
      e.preventDefault();
      
      if (showMessage) {
        showCustomMessage(e.pageX, e.pageY);
      }
      
      return false;
    };

    // Prevent keyboard shortcuts
    const handleKeyDown = (e) => {
      if (!disableKeyboardShortcuts) return;

      // Disable F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U, Ctrl+Shift+C
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.ctrlKey && e.key === 'U') ||
        (e.ctrlKey && e.key === 'S')
      ) {
        e.preventDefault();
        return false;
      }
    };

    // Prevent text selection (optional - can be removed if not needed)
    const handleSelectStart = (e) => {
      // Allow text selection in input fields and textareas
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return true;
      }
      // Optionally prevent text selection on other elements
      // Uncomment the line below if you want to disable text selection
      // e.preventDefault();
    };

    // Add event listeners
    document.addEventListener('contextmenu', handleContextMenu);
    
    if (disableKeyboardShortcuts) {
      document.addEventListener('keydown', handleKeyDown);
    }
    
    // document.addEventListener('selectstart', handleSelectStart);

    // Cleanup
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      // document.removeEventListener('selectstart', handleSelectStart);
      
      // Clean up any existing message
      const existing = document.getElementById('custom-right-click-msg');
      if (existing) {
        existing.remove();
      }
    };
  }, [showMessage, disableKeyboardShortcuts]);
};

