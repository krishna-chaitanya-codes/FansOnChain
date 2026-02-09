        "use client";

import React, { useEffect, useState, useRef } from "react";
import { Languages, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

// Google Translate language codes with display names
const LANGUAGE_NAMES = {
  'en': 'English',
  'ja': 'Japanese',
  'ko': 'Korean',
  'zh-CN': 'Chinese',
  'es': 'Spanish',
  'fr': 'French',
  'de': 'German',
  'it': 'Italian',
  'pt': 'Portuguese',
  'ru': 'Russian',
  'ar': 'Arabic',
  'hi': 'Hindi',
  'th': 'Thai',
  'vi': 'Vietnamese',
  'uk': 'Ukrainian',
  'ro': 'Romanian',
};

const getLanguageName = (code) => {
  // Normalize Chinese language codes
  if (code === 'zh' || code === 'zh-CN' || code === 'zh-TW') {
    return 'Chinese';
  }
  return LANGUAGE_NAMES[code] || code.toUpperCase();
};

// Supported languages
const FALLBACK_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'ko', name: 'Korean' },
  { code: 'ja', name: 'Japanese' },
  { code: 'zh-CN', name: 'Chinese' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'th', name: 'Thai' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'ro', name: 'Romanian' },
];

export default function LanguageSwitcher({ className, showText = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState("en");
  const [availableLanguages, setAvailableLanguages] = useState(FALLBACK_LANGUAGES);
  const [currentLanguageName, setCurrentLanguageName] = useState("English");
  const dropdownRef = useRef(null);
  const googleTranslateRef = useRef(null);

  // Initialize Google Translate Script - optimized to reduce lag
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
        'iframe[title*="translate"]',
        'iframe[src*="translate.googleapis.com"]'
      ];
      
      selectors.forEach(selector => {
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
          }
        });
      });
      
      // Remove body top offset that Google Translate adds
      if (document.body) {
        document.body.style.top = '0';
      }
    };

    // Hide UI immediately and set up observer
    hideGoogleTranslateUI();
    
    // Use MutationObserver to hide elements as they're added
    const observer = new MutationObserver(() => {
      hideGoogleTranslateUI();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });

    // Check if already initialized
    if (window.google && window.google.translate) {
      initializeTranslateElement();
      return () => {
        observer.disconnect();
      };
    }

    // Check if script already exists
    const existingScript = document.querySelector('script[src*="translate.google.com/translate_a/element.js"]');
    if (existingScript) {
      // Wait for it to load with longer interval to reduce CPU usage
      const checkInterval = setInterval(() => {
        if (window.google && window.google.translate) {
          clearInterval(checkInterval);
          initializeTranslateElement();
        }
      }, 200); // Increased from 100ms to 200ms
      return () => {
        clearInterval(checkInterval);
        observer.disconnect();
      };
    }

    // Add Google Translate script with defer for better performance
    const addScript = document.createElement("script");
    addScript.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    addScript.async = true;
    addScript.defer = true;
    addScript.onload = () => {
      hideGoogleTranslateUI();
    };
    document.body.appendChild(addScript);

    // Initialize callback
    window.googleTranslateElementInit = () => {
      hideGoogleTranslateUI();
      if (window.google && window.google.translate) {
        initializeTranslateElement();
      }
    };

    return () => {
      observer.disconnect();
    };
  }, []);

  // Initialize Google Translate Element
  const initializeTranslateElement = () => {
    if (!googleTranslateRef.current || !window.google?.translate) return;

    try {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: "en",
          includedLanguages: "en,ko,ja,zh-CN,zh,es,fr,de,it,pt,ru,ar,hi,th,vi,uk,ro",
          layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
          autoDisplay: false,
        },
        googleTranslateRef.current
      );

      // Extract languages from Google Translate select (with retry logic)
      let retryCount = 0;
      const maxRetries = 5;
      
      const extractLanguages = () => {
        const select = document.querySelector(".goog-te-combo");
        if (select && select.options && select.options.length > 0) {
          const allowedCodes = ['en', 'ko', 'ja', 'zh-CN', 'zh', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ar', 'hi', 'th', 'vi', 'uk', 'ro'];
          const languages = [];
          const foundCodes = new Set();

          for (let i = 0; i < select.options.length; i++) {
            const option = select.options[i];
            let code = option.value;

            if (code === 'auto' || code === '') continue;

            // Normalize Chinese codes
            if (code === 'zh' || code === 'zh-CN' || code === 'zh-TW') {
              code = 'zh-CN';
            }

            if (code && allowedCodes.includes(code) && !foundCodes.has(code)) {
              foundCodes.add(code);
              languages.push({
                code: code,
                name: getLanguageName(code),
              });
            }
          }

          if (languages.length > 0) {
            setAvailableLanguages(languages);
          }
        } else if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(extractLanguages, 300);
        }
      };
      
      // Start extraction after a short delay
      setTimeout(extractLanguages, 300);
    } catch (error) {
      console.debug("Google Translate initialization error:", error);
    }
  };

  // Get current language from cookie
  useEffect(() => {
    const getLanguageFromCookie = () => {
      try {
        const cookies = document.cookie.split(';');
        for (let cookie of cookies) {
          const trimmedCookie = cookie.trim();
          const [name, value] = trimmedCookie.split('=');
          if (name === 'googtrans' && value && value !== '') {
            // Handle both formats: /en/ko or en|ko
            let langCode = '';
            const match = value.match(/\/[^/]+\/([^/]+)/);
            if (match && match[1]) {
              langCode = match[1];
            } else {
              // Try alternative format
              const parts = value.split('|');
              if (parts.length > 1) {
                langCode = parts[1];
              }
            }
            
            if (langCode) {
              // Normalize Chinese codes
              if (langCode === 'zh' || langCode === 'zh-TW') {
                langCode = 'zh-CN';
              }
              return langCode;
            }
          }
        }
      } catch (error) {
        console.debug('Error reading language cookie:', error);
      }
      return "en";
    };

    // Check cookie on mount and set language
    const langFromCookie = getLanguageFromCookie();
    setCurrentLang(langFromCookie);
    const name = availableLanguages.find((lang) => lang.code === langFromCookie)?.name || getLanguageName(langFromCookie);
    setCurrentLanguageName(name);

    // Also trigger Google Translate if cookie exists and Google Translate is loaded
    if (langFromCookie !== 'en' && window.google && window.google.translate) {
      setTimeout(() => {
        const select = document.querySelector(".goog-te-combo");
        if (select) {
          // Find matching option
          for (let i = 0; i < select.options.length; i++) {
            const option = select.options[i];
            if (option.value === langFromCookie || 
                (langFromCookie === 'zh-CN' && (option.value === 'zh' || option.value === 'zh-CN'))) {
              if (select.value !== option.value) {
                select.value = option.value;
                const changeEvent = new Event("change", { bubbles: true });
                select.dispatchEvent(changeEvent);
              }
              break;
            }
          }
        }
      }, 500);
    }
  }, [availableLanguages]);

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Handle language selection
  const handleLanguageSelect = (langCode) => {
    try {
      // Normalize Chinese codes
      let normalizedCode = langCode;
      if (langCode === 'zh' || langCode === 'zh-CN' || langCode === 'zh-TW') {
        normalizedCode = 'zh-CN';
      }

      const sourceLang = "en";
      const targetLang = normalizedCode === "en" ? "" : normalizedCode;

      // Set cookie with proper domain and secure settings for production
      const cookieOptions = [
        targetLang ? `googtrans=/${sourceLang}/${targetLang}` : `googtrans=`,
        `path=/`,
        `max-age=31536000`,
        `SameSite=Lax`
      ];

      // Add domain if in production (for subdomain support)
      if (typeof window !== 'undefined') {
        const hostname = window.location.hostname;
        // Only set domain for production domains, not localhost
        if (hostname && !hostname.includes('localhost') && !hostname.includes('127.0.0.1')) {
          // Extract root domain (e.g., example.com from app.example.com)
          const parts = hostname.split('.');
          if (parts.length > 1) {
            const rootDomain = parts.slice(-2).join('.');
            cookieOptions.push(`domain=.${rootDomain}`);
          }
        }
      }

      document.cookie = cookieOptions.join('; ');

      // Also set a backup cookie without domain for immediate use
      if (targetLang) {
        document.cookie = `googtrans=/${sourceLang}/${targetLang}; path=/; max-age=31536000; SameSite=Lax`;
      } else {
        document.cookie = `googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;`;
      }

      // Update Google Translate select if available
      const select = document.querySelector(".goog-te-combo");
      if (select) {
        // Try to find matching option
        for (let i = 0; i < select.options.length; i++) {
          const option = select.options[i];
          if (option.value === normalizedCode || 
              (normalizedCode === 'zh-CN' && (option.value === 'zh' || option.value === 'zh-CN'))) {
            select.value = option.value;
            const changeEvent = new Event("change", { bubbles: true });
            select.dispatchEvent(changeEvent);
            break;
          }
        }
      }

      setCurrentLang(normalizedCode);
      setIsOpen(false);

      // Force Google Translate to reload with new language
      if (window.google && window.google.translate) {
        // Trigger translation manually
        const frame = document.querySelector('.goog-te-banner-frame');
        if (frame) {
          const iframe = frame.querySelector('iframe');
          if (iframe && iframe.contentWindow) {
            try {
              iframe.contentWindow.location.reload();
            } catch (e) {
              // Cross-origin error, use page reload instead
            }
          }
        }
      }

      // Reload to apply translation - use replace to avoid adding to history
      setTimeout(() => {
        window.location.href = window.location.href.split('?')[0] + (window.location.search || '');
      }, 150);
    } catch (error) {
      console.error("Error changing language:", error);
      // Fallback: just set cookie and reload
      const normalizedCode = (langCode === 'zh' || langCode === 'zh-CN') ? 'zh-CN' : langCode;
      document.cookie = `googtrans=/en/${normalizedCode}; path=/; max-age=31536000; SameSite=Lax`;
      // Force reload
      window.location.href = window.location.href;
    }
  };

  return (
    <div className={cn("relative", className)} ref={dropdownRef}>
      {/* Google Translate Element - hidden but required for initialization */}
      <div 
        ref={googleTranslateRef} 
        id="google_translate_element"
        style={{
          position: 'absolute',
          left: '-9999px',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
        }}
      />

      {/* Custom Language Switcher Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center gap-2 px-4 py-2.5 rounded-full",
          "bg-black/30 backdrop-blur-xl border border-white/20",
          "text-white hover:bg-gradient-to-r hover:from-purple-500/20 hover:to-pink-500/20",
          "hover:border-purple-500/50",
          "transition-all duration-300",
          "shadow-lg hover:shadow-[0_8px_24px_rgba(168,85,247,0.4)]",
          "group relative overflow-hidden",
          "notranslate"
        )}
        aria-label="Change language"
        aria-expanded={isOpen}
        title={`Current language: ${currentLanguageName}`}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
        
        <div className="relative z-10 flex items-center gap-2">
          <Globe className="h-4 w-4 transition-transform duration-300 group-hover:rotate-180 group-hover:text-purple-300" />
          {showText && (
            <span className="hidden md:inline text-sm font-medium">
              {currentLanguageName}
            </span>
          )}
        </div>
      </button>

      {/* Language Dropdown */}
      {isOpen && (
        <div
          className={cn(
            "absolute top-full right-0 mt-2 w-72 rounded-xl",
            // "max-sm:fixed max-sm:left-1/2 max-sm:top-[60%] max-sm:-translate-x-1/2 max-sm:-translate-y-1/2 max-sm:right-auto max-sm:mt-0 max-sm:w-[calc(100vw-3rem)]",
            "bg-black/95 backdrop-blur-2xl border border-white/20",
            "shadow-2xl z-[100]",
            "animate-in fade-in-0 zoom-in-95 slide-in-from-top-2",
            "overflow-hidden max-h-[80vh] flex flex-col",
            "notranslate"
          )}
        >
          <div className="px-4 py-3 border-b border-white/10 bg-gradient-to-r from-purple-500/30 via-pink-500/30 to-purple-500/30 bg-[length:200%_100%] animate-gradient flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-white/10 backdrop-blur-sm">
                <Languages className="h-4 w-4 text-purple-300" />
              </div>
              <span className="text-sm font-semibold text-white notranslate">Select Language</span>
            </div>
          </div>

          <div className="overflow-y-auto scrollbar-thin flex-1">
            {availableLanguages.length > 0 ? (
              availableLanguages.map((lang) => {
                const isActive = lang.code === currentLang;
                return (
                  <button
                    key={lang.code}
                    onClick={() => handleLanguageSelect(lang.code)}
                    className={cn(
                      "w-full px-4 py-3 flex items-center gap-3",
                      "text-left transition-all duration-200",
                      "hover:bg-white/10 border-l-2 border-transparent",
                      "relative group/item",
                      isActive
                        ? "bg-gradient-to-r from-purple-500/30 to-pink-500/30 border-l-purple-500 shadow-[inset_0_0_20px_rgba(168,85,247,0.2)]"
                        : "hover:border-l-purple-500/50"
                    )}
                  >
                    <span className="text-sm font-medium flex-1 text-left notranslate" style={{ 
                      color: isActive ? 'white' : 'rgba(255, 255, 255, 0.8)' 
                    }}>
                      {lang.name}
                    </span>
                    {isActive && (
                      <div className="relative">
                        <div className="w-2 h-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 animate-pulse" />
                        <div className="absolute inset-0 w-2 h-2 rounded-full bg-purple-400 animate-ping opacity-75" />
                      </div>
                    )}
                    {!isActive && (
                      <div className="w-2 h-2 rounded-full bg-transparent group-hover/item:bg-white/20 transition-colors" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-4 py-8 text-center text-white/60 text-sm notranslate">
                Loading languages...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
