"use client";

import { useEffect, useRef, useState } from 'react';
import { useProfileImage } from '@/hooks/useProfileImage';

/**
 * SecureProfileImage Component
 * Renders profile images on a canvas to prevent easy extraction
 * Canvas-based rendering makes it much harder to extract the image URL
 * 
 * @param {Object} props
 * @param {string|null} props.userId - User ID (null for current user)
 * @param {string} props.fallback - Fallback image URL
 * @param {string} props.alt - Alt text
 * @param {string} props.className - CSS classes
 * @param {function} props.onError - Error handler
 * @param {number} props.width - Canvas width (default: 100)
 * @param {number} props.height - Canvas height (default: 100)
 */
export function SecureProfileImage({
  userId = null,
  fallback = '/default-avatar.png',
  alt = 'Profile',
  className = '',
  onError,
  width = 100,
  height = 100,
  ...props
}) {
  const canvasRef = useRef(null);
  // Get blob URL - canvas rendering prevents "Open image in new tab"
  const imageUrl = useProfileImage({ userId, fallback });
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // If error or no image, draw fallback
    if (hasError || !imageUrl || imageUrl === fallback) {
      // Draw a simple placeholder
      ctx.fillStyle = '#9333ea';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.font = `${width / 3}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', width / 2, height / 2);
      return;
    }

    // Load and draw the image
    const img = new Image();
    
    img.onload = () => {
      try {
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        // Draw image to canvas
        ctx.drawImage(img, 0, 0, width, height);
        
        // 🔒 SECURITY: Canvas rendering prevents:
        // 1. Right-click "Open image in new tab" (not available on canvas)
        // 2. Direct URL extraction (canvas doesn't expose src attribute)
        // 3. Drag and drop of the image URL
        
        // Optional: Add subtle watermark or pattern to make extraction harder
        // This is a simple example - you can enhance this
        
      } catch (error) {
        console.error('[SecureProfileImage] Error drawing to canvas:', error);
        setHasError(true);
        if (onError) onError(error);
      }
    };

    img.onerror = (error) => {
      console.error('[SecureProfileImage] Error loading image:', error);
      setHasError(true);
      if (onError) onError(error);
      
      // Draw fallback
      ctx.fillStyle = '#9333ea';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.font = `${width / 3}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', width / 2, height / 2);
    };

    // Set crossOrigin to handle CORS if needed (for blob URLs, not needed)
    // Blob URLs don't need CORS

    // Load the image (blob URL) - this is only used internally, never exposed in DOM
    if (imageUrl && imageUrl !== fallback && imageUrl.startsWith('blob:')) {
      img.src = imageUrl;
    }
  }, [imageUrl, fallback, width, height, hasError, onError]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
      // 🔒 Security: Prevent easy extraction
      onContextMenu={(e) => e.preventDefault()} // Block right-click
      draggable={false} // Block drag
      style={{ 
        userSelect: 'none', 
        pointerEvents: 'auto',
        borderRadius: '50%', // Make it circular like an avatar
        ...props.style 
      }}
      // Prevent opening in new tab via middle-click or Ctrl+click
      onAuxClick={(e) => {
        if (e.button === 1) e.preventDefault(); // Middle mouse button
      }}
      onMouseDown={(e) => {
        // Prevent Ctrl+click (Windows) or Cmd+click (Mac) from opening in new tab
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
        }
      }}
      aria-label={alt}
      role="img"
    />
  );
}

