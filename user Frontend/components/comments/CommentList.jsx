/**
 * CommentList Component
 * Displays a list of comments with real-time updates
 */

'use client';

import { useState, useEffect } from 'react';
import { CommentItem } from './CommentItem';

/**
 * Comment List Component
 * @param {Object} props
 * @param {Array} props.comments - Array of comment objects
 * @param {number} [props.currentUserId] - Current user ID
 * @param {Function} [props.onDeleteComment] - Callback when comment is deleted
 */
export const CommentList = ({
  comments: initialComments,
  currentUserId,
  onDeleteComment,
}) => {
  const [comments, setComments] = useState(initialComments || []);

  // Update comments when initialComments change (from parent)
  useEffect(() => {
    if (initialComments) {
      setComments(initialComments);
    }
  }, [initialComments]);

  // Remove comment when deleted
  const handleDelete = (commentId) => {
    setComments((prev) => prev.filter((comment) => comment.id !== commentId));
    onDeleteComment?.(commentId);
  };

  // Add new comment to list (called by parent via ref or callback)
  const addComment = (comment) => {
    setComments((prev) => {
      // Check if comment already exists (avoid duplicates)
      if (prev.some((c) => c.id === comment.id)) {
        return prev;
      }
      return [comment, ...prev];
    });
  };

  // Update comment (for likes, etc.)
  const updateComment = (commentId, updates) => {
    setComments((prev) =>
      prev.map((comment) =>
        comment.id === commentId ? { ...comment, ...updates } : comment
      )
    );
  };

  // Expose methods to parent (for real-time updates)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.__commentListRef = {
        addComment,
        updateComment,
        setComments,
      };
    }
    return () => {
      if (typeof window !== 'undefined') {
        delete window.__commentListRef;
      }
    };
  }, []);

  return (
    <div className="space-y-0">
      {comments.length === 0 ? (
        <div className="text-center py-8 text-white/50">
          No comments yet. Be the first to comment!
        </div>
      ) : (
        comments.map((comment, index) => (
          <CommentItem
            key={comment.id || `comment-${index}-${comment.createdAt || Date.now()}`}
            comment={comment}
            currentUserId={currentUserId}
            onDelete={handleDelete}
          />
        ))
      )}
    </div>
  );
};

