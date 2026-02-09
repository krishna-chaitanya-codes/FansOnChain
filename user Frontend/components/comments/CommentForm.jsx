/**
 * CommentForm Component
 * Form for creating new comments
 */

'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Smile, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import EmojiPicker from 'emoji-picker-react';

/**
 * Comment Form Component
 * @param {Object} props
 * @param {Function} props.onSubmit - Callback when form is submitted
 * @param {string} [props.placeholder] - Input placeholder text
 * @param {boolean} [props.disabled] - Whether form is disabled
 */
export const CommentForm = ({ 
  onSubmit, 
  placeholder = 'Write a comment...',
  disabled = false,
}) => {
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const inputRef = useRef(null);
  const emojiPickerRef = useRef(null);

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
        setShowEmojiPicker(false);
      }
    };

    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showEmojiPicker]);

  // Handle emoji selection
  const handleEmojiClick = useCallback((emojiData) => {
    setCommentText((prev) => prev + emojiData.emoji);
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || isSubmitting || disabled) return;

    setIsSubmitting(true);
    setShowEmojiPicker(false);
    try {
      await onSubmit(commentText.trim());
      setCommentText('');
    } catch (error) {
      console.error('Error submitting comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-white/10 p-4 relative">
      {/* Emoji Picker */}
      <AnimatePresence>
        {showEmojiPicker && (
          <motion.div
            ref={emojiPickerRef}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-full left-0 mb-2 z-50"
          >
            <div className="relative">
              {/* Close button */}
              <button
                type="button"
                onClick={() => setShowEmojiPicker(false)}
                className="absolute -top-2 -right-2 z-10 w-6 h-6 bg-gray-800 hover:bg-gray-700 rounded-full flex items-center justify-center border border-gray-600 transition-colors"
              >
                <X className="w-3 h-3 text-white" />
              </button>
              <EmojiPicker
                onEmojiClick={handleEmojiClick}
                theme="dark"
                width={320}
                height={400}
                searchPlaceholder="Search emojis..."
                skinTonesDisabled
                previewConfig={{ showPreview: false }}
                lazyLoadEmojis={true}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-2 items-center">
        {/* Quick Emoji Buttons */}
        <div className="flex items-center gap-0.5">
          {/* Thumbs Up Quick Emoji */}
          <button
            type="button"
            onClick={() => {
              setCommentText((prev) => prev + '👍');
              inputRef.current?.focus();
            }}
            className="h-8 w-8 flex items-center justify-center text-lg hover:bg-white/10 rounded-full transition-all hover:scale-110 active:scale-95"
            title="Add 👍"
          >
            👍
          </button>
          
          {/* Water Droplets Quick Emoji */}
          <button
            type="button"
            onClick={() => {
              setCommentText((prev) => prev + '💦');
              inputRef.current?.focus();
            }}
            className="h-8 w-8 flex items-center justify-center text-lg hover:bg-white/10 rounded-full transition-all hover:scale-110 active:scale-95"
            title="Add 💦"
          >
            💦
          </button>
          
          {/* Emoji Picker Button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className={`h-9 w-9 shrink-0 transition-colors ${
              showEmojiPicker 
                ? 'text-yellow-400 hover:text-yellow-300 bg-white/10' 
                : 'text-white/50 hover:text-yellow-400 hover:bg-white/10'
            }`}
          >
            <Smile className="h-5 w-5" />
          </Button>
        </div>
        
        <Input
          ref={inputRef}
          type="text"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-white/50 focus:border-white/20"
          disabled={isSubmitting || disabled}
        />
        <Button
          type="submit"
          disabled={!commentText.trim() || isSubmitting || disabled}
          className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
        >
          <Send className="h-4 w-4" />
          {isSubmitting ? 'Posting...' : 'Post'}
        </Button>
      </div>
    </form>
  );
};

