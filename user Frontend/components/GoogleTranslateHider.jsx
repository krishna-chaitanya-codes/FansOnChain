"use client";

import { useEffect } from 'react';

/**
 * Component that immediately hides Google Translate UI elements
 * to prevent loading icons and reduce lag
 */
export default function GoogleTranslateHider() {
  useEffect(() => {
    // Hide Google Translate UI elements immediately
    const hideGoogleTranslateUI = () => {
      // Hide all Google Translate UI elements
      const selectors = [
        '.goog-te-banner-frame',
        '.goog-te-spinner',
        '.goog-te-spinner-pos',
        '.goog-te-banner',
        '.goog-te-menu-frame',
        '.goog-te-menu-value',
        '.goog-te-menu2',
        'iframe[title*="translate"]',
        'iframe[src*="translate.googleapis.com"]',
        '.goog-te-banner-frame-skiptranslate',
        '.goog-te-menu-frame-skiptranslate'
      ];
      
      selectors.forEach(selector => {
        try {
          const elements = document.querySelectorAll(selector);
          elements.forEach(el => {
            if (el) {
              el.style.display = 'none';
              el.style.visibility = 'hidden';
              el.style.opacity = '0';
              el.style.width = '0';
              el.style.height = '0';
              el.style.position = 'absolute';
              el.style.left = '-9999px';
              el.style.pointerEvents = 'none';
              el.style.zIndex = '-9999';
              
              // For iframes, also try to remove src
              if (el.tagName === 'IFRAME') {
                el.src = 'about:blank';
              }
            }
          });
        } catch (e) {
          // Silently ignore errors
        }
      });
      
      // Remove body top offset that Google Translate adds
      if (document.body) {
        document.body.style.top = '0';
      }
      
      // Remove any inline styles Google Translate might add
      const html = document.documentElement;
      if (html) {
        html.style.top = '0';
      }
    };

    // Run immediately
    hideGoogleTranslateUI();
    
    // Use MutationObserver to hide elements as they're added (more efficient than setInterval)
    const observer = new MutationObserver((mutations) => {
      let shouldHide = false;
      
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === 1) { // Element node
            // Safely get className as string (handles className objects from React)
            const className = typeof node.className === 'string' 
              ? node.className 
              : (node.className?.baseVal || node.getAttribute?.('class') || '');
            const tagName = node.tagName || '';
            
            if (
              (typeof className === 'string' && className.includes('goog-te')) ||
              tagName === 'IFRAME' ||
              (node.querySelector && node.querySelector('.goog-te, iframe[src*="translate"]'))
            ) {
              shouldHide = true;
            }
          }
        });
      });
      
      if (shouldHide) {
        hideGoogleTranslateUI();
      }
    });

    // Start observing
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'src']
    });

    // Also run periodically as a fallback (but less frequently to reduce CPU usage)
    const intervalId = setInterval(hideGoogleTranslateUI, 200);

    return () => {
      observer.disconnect();
      clearInterval(intervalId);
    };
  }, []);

  return null; // This component doesn't render anything
}

