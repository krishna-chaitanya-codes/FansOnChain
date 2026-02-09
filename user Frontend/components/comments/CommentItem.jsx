/**
 * CommentItem Component
 * Displays a single comment with user info, text, and actions
 */

'use client';

import { useState, useRef, useEffect } from 'react';
import { MoreVertical, Trash2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getImageUrl, isValidImageUrl } from '@/lib/utils/imageUrl';
import { api } from '@/lib/api';

/**
 * Comment Item Component
 * @param {Object} props
 * @param {Object} props.comment - Comment object
 * @param {number} [props.currentUserId] - Current user ID
 * @param {Function} [props.onDelete] - Callback when comment is deleted
 */
export const CommentItem = ({ comment, currentUserId, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [imageError, setImageError] = useState(false);
  const menuRef = useRef(null);

  const isOwner = currentUserId && Number(comment.userId) === Number(currentUserId);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  const handleDelete = () => {
    if (onDelete) {
      onDelete(comment.id);
      setShowMenu(false);
    }
  };
  // ✅ FIXED: Username is now always present from backend (no more "Anonymous")
  const userDisplayName = comment.user?.firstName && comment.user?.lastName
    ? `${comment.user.firstName} ${comment.user.lastName}`
    : comment.user?.username || 'User'; // Fallback to 'User' instead of 'Anonymous'

  return (
    <div className="flex gap-3 p-4 border-b border-white/10 last:border-b-0">
      {/* Avatar */}
      <div className="flex-shrink-0">
        <Avatar className="h-10 w-10">
          {comment.userId || comment.user?.id ? (
            <AvatarImage
              src={api.getProfileImageUrl(comment.userId || comment.user?.id)}
              alt={userDisplayName}
              onError={() => {
                // Handle image load errors gracefully
                setImageError(true);
              }}
            />
          ) : null}
          <AvatarFallback className="bg-white/10 text-white/70">
            {comment.user?.username?.[0]?.toUpperCase() || 'U'}
          </AvatarFallback>
        </Avatar>
      </div>

      {/* Comment Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-sm text-white">
            {userDisplayName}
          </span>
          {comment.timeAgo && (
            <span className="text-xs text-white/50">{comment.timeAgo}</span>
          )}
        </div>

        <p className="text-sm text-white/80 break-words">{comment.commentText}</p>
      </div>

      {/* 3 Dots Menu - Only show for comment owner */}
      {isOwner && onDelete && (
        <div className="relative flex-shrink-0" ref={menuRef}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowMenu(!showMenu)}
            className="h-8 w-8 p-0 text-white/60 hover:text-white hover:bg-white/10 rounded-full"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>

          {/* Dropdown Menu */}
          {showMenu && (
            <div className="absolute right-0 top-8 z-50 min-w-[120px] rounded-lg border border-white/10 bg-slate-900/95 backdrop-blur-xl shadow-lg overflow-hidden">
              <button
                onClick={handleDelete}
                className="w-full px-4 py-2.5 text-left text-sm text-red-400 hover:bg-red-500/10 transition-colors flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

