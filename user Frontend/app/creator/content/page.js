"use client";

import React, { useCallback, useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { api } from "@/lib/api/services";
import { BASE_API_URL } from "@/lib/api/routes";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
    Video,
    Eye,
    Heart,
    DollarSign,
    Edit,
    Share2,
    Trash2,
    Image,
    Radio,
    MessageCircle,
    Search,
    Filter,
    Plus,
    Sparkles,
    Upload,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import QuickUploadForm from "@/components/creator/UploadForm";
import { ChatStyleCommentModal } from "@/components/comments/ChatStyleCommentModal";
import { CloudflareVideoPlayer } from "@/components/media/CloudflareVideoPlayer";

export default function ContentPage() {
    const [contentList, setContentList] = useState([]);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedContent, setSelectedContent] = useState(null);
    const [deletingContentId, setDeletingContentId] = useState(null);
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [contentToEdit, setContentToEdit] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [mediaViewerOpen, setMediaViewerOpen] = useState(false);
    const [viewingContent, setViewingContent] = useState(null);
    const [commentsDialogOpen, setCommentsDialogOpen] = useState(false);
    const [commentsContentId, setCommentsContentId] = useState(null);
    const [commentsContent, setCommentsContent] = useState(null); // Store full content for creator info

    const fetchContentList = useCallback(async (cacheBuster = null) => {
        try {
            // Use getCreatorContent which returns ALL content for the creator (including unapproved)
            // This ensures newly uploaded content appears immediately
            // Add cache-busting parameter to ensure fresh data after upload
            const timestamp = cacheBuster || Date.now();
            const data = await api.getCreatorContent(timestamp);
            
            // Map API response to match component expectations
            const mappedContent = Array.isArray(data) ? data.map((item) => {
                const contentId = item.id;
                const fileType = item.fileType?.toLowerCase() || '';
                const isVideo = fileType === 'video' || fileType.includes('video');
                const isImage = fileType === 'image' || fileType.includes('image');

                // Use secure proxy route for content media if contentId is available
                // For images: use type=media for both mediaUrl and thumbnailUrl
                // For videos: use type=media for mediaUrl, thumbnailUrl will be extracted from media API response (Cloudflare provides it)
                let mediaUrl = null;
                let thumbnailUrl = null;
                
                if (contentId) {
                    const mediaType = 'media'; // Always use 'media' for the actual media file (image or video)
                    
                    mediaUrl = `/api/content-media?contentId=${contentId}&type=${mediaType}`;
                    
                    // For images: use mediaUrl as thumbnail (same as media)
                    // For videos: thumbnailUrl will be extracted from media API response
                    if (isVideo) {
                        // For videos: thumbnailUrl will be extracted from media API response
                        // Set to null initially, will be populated by fetching media response
                        thumbnailUrl = null;
                    } else {
                        // For images: use mediaUrl as thumbnail (same as media)
                        thumbnailUrl = mediaUrl;
                    }
                } else {
                    // Fallback to original URL conversion if no contentId
                    mediaUrl = getImageUrl(item.mediaUrl);
                    thumbnailUrl = getImageUrl(item.thumbnailUrl);
                }
                
                // Handle lockedPreviewUrl if present (fallback to original conversion)
                let lockedPreviewUrl = getImageUrl(item.lockedPreviewUrl);
                
               
                
                return {
                    id: item.id,
                    title: item.title,
                    description: item.description,
                    media: mediaUrl, // Map mediaUrl to media for compatibility
                    mediaUrl: mediaUrl, // Secure proxy URL or absolute URL for display
                    originalMediaUrl: item.mediaUrl, // Original relative URL from API (for editing)
                    thumbnailUrl: thumbnailUrl, // Secure proxy URL or absolute URL for display
                    originalThumbnailUrl: item.thumbnailUrl, // Original relative URL from API (for editing)
                    fileType: item.fileType,
                    visibilityFor: item.visibilityFor,
                    hasAccess: item.hasAccess,
                    lockedPreviewUrl: lockedPreviewUrl,
                    priceInUsd: item.priceInUsd,
                    priceCrypto: item.priceCrypto,
                    currency: item.currency,
                    tags: item.tags,
                    moderationStatus: item.moderationStatus,
                    isDraft: item.isDraft,
                    viewsCount: item.viewsCount || 0,
                    likesCount: item.likesCount || 0,
                    commentCount: item.commentCount || 0,
                    sharesCount: item.sharesCount || 0,
                    rating: item.rating,
                    createdAt: item.createdAt,
                    updatedAt: item.updatedAt,
                    creator: item.creator,
                };
            }) : [];
            
            // Smart merge: preserve existing content and their thumbnails when updating the list
            setContentList((prevList) => {
                // Create a map of existing content by ID for quick lookup, preserving loaded data
                const existingMap = new Map(prevList.map(item => [item.id, item]));
                
                // Merge new content with existing, preserving thumbnails and other loaded data
                const mergedContent = mappedContent.map(newItem => {
                    const existingItem = existingMap.get(newItem.id);
                    
                    // If item exists and has loaded data (like thumbnail), preserve it
                    if (existingItem) {
                        return {
                            ...newItem,
                            // Preserve thumbnail if it was already loaded
                            thumbnailUrl: existingItem.thumbnailUrl || newItem.thumbnailUrl,
                            // Preserve any other loaded data
                            loaded: existingItem.loaded || false,
                        };
                    }
                    
                    // New item, return as-is
                    return newItem;
                });
                
                // Find items that are in existing list but not in new list (shouldn't happen, but handle it)
                const newItemIds = new Set(mappedContent.map(item => item.id));
                const removedItems = prevList.filter(item => !newItemIds.has(item.id));
                
                // Return merged content (new items first, then removed items if any)
                return [...mergedContent, ...removedItems];
            });
            
            // Fetch thumbnailUrl from media API response ONLY for NEW video content that doesn't have one yet
            // This avoids re-fetching thumbnails for already loaded content
            const newVideoContent = mappedContent.filter(content => {
                // Only fetch for videos that:
                // 1. Don't have thumbnailUrl yet
                // 2. Have mediaUrl
                // 3. Are not already in the existing list with a thumbnail
                const existingItem = contentList.find(item => item.id === content.id);
                return content.fileType === 'video' && 
                       content.mediaUrl && 
                       content.id &&
                       !content.thumbnailUrl &&
                       !existingItem?.thumbnailUrl; // Don't fetch if already has thumbnail
            });
            
            if (newVideoContent.length > 0) {
                console.log('[ContentPage] Fetching thumbnails for NEW video content only:', newVideoContent.length, 'items');
                const fetchThumbnails = async () => {
                    const thumbnailUpdates = await Promise.all(
                        newVideoContent.map(async (content) => {
                            try {
                                // Fetch the media API response to get thumbnailUrl
                                const response = await fetch(content.mediaUrl, {
                                    method: 'GET',
                                });
                                
                                if (response.ok) {
                                    const contentType = response.headers.get('content-type') || '';
                                    
                                    // Check if response is JSON (legacy Cloudflare Stream)
                                    if (contentType.includes('application/json')) {
                                        const data = await response.json();
                                        if (data.thumbnailUrl) {
                                            return { id: content.id, thumbnailUrl: data.thumbnailUrl };
                                        }
                                    }
                                    // Check if response is HLS manifest (new format)
                                    else if (contentType.includes('application/vnd.apple.mpegurl') || contentType.includes('application/x-mpegURL')) {
                                        const thumbnailUrl = response.headers.get('x-thumbnail-url');
                                        if (thumbnailUrl) {
                                            return { id: content.id, thumbnailUrl: thumbnailUrl };
                                        }
                                    }
                                }
                            } catch (error) {
                                console.error('Error fetching thumbnail from media API for content:', content.id, error);
                            }
                            return null;
                        })
                    );
                    
                    // Update only the items that got thumbnails
                    const updates = thumbnailUpdates.filter(update => update !== null);
                    if (updates.length > 0) {
                        setContentList((prevList) => 
                            prevList.map(item => {
                                const update = updates.find(u => u.id === item.id);
                                return update ? { ...item, thumbnailUrl: update.thumbnailUrl, loaded: true } : item;
                            })
                        );
                    }
                };
                fetchThumbnails();
            }
        } catch (error) {
            console.error("Failed to fetch content:", error);
            toast.error("Unable to load content");
        }
    }, []);

    useEffect(() => {
        fetchContentList();
    }, [fetchContentList]);

    const handleDeleteContent = async () => {
        const contentId = selectedContent?.id;
        if (!contentId) return;
        try {
            setDeletingContentId(contentId);
            await api.deleteCreatorContent(contentId);
            setContentList((prev) => prev.filter((item) => item.id !== contentId));
            setDeleteDialogOpen(false);
            setSelectedContent(null);
            toast.success("Content deleted successfully");
        } catch (error) {
            console.error("Failed to delete content:", error);
            toast.error("Failed to delete content");
        } finally {
            setDeletingContentId(null);
        }
    };

    const handleViewComments = (contentId, content) => {
        setCommentsContentId(contentId);
        setCommentsContent(content); // Store full content for creator info
        setCommentsDialogOpen(true);
    };

    const filteredContent = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();
        return contentList.filter((content) => {
            const matchesSearch =
                !search ||
                content.title?.toLowerCase().includes(search) ||
                content.description?.toLowerCase().includes(search);
            if (!matchesSearch) return false;

            if (statusFilter === "all") return true;
            if (statusFilter === "published") {
                const status = content.moderationStatus?.toLowerCase();
                return status === "published" || status === "approved";
            }
            if (statusFilter === "draft") {
                return !!content.isDraft;
            }
            if (statusFilter === "processing") {
                const status = content.moderationStatus?.toLowerCase();
                return status === "processing" || status === "pending";
            }
            return true;
        });
    }, [contentList, searchTerm, statusFilter]);

    // Pagination logic
    const itemsPerPage = 6;
    const totalPages = Math.ceil(filteredContent.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedContent = filteredContent.slice(startIndex, endIndex);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    // Adjust page when content is deleted and current page becomes empty
    useEffect(() => {
        if (filteredContent.length > 0) {
            const itemsPerPage = 6;
            const totalPages = Math.ceil(filteredContent.length / itemsPerPage);
            if (currentPage > totalPages && totalPages > 0) {
                setCurrentPage(totalPages);
            }
        } else if (filteredContent.length === 0 && currentPage > 1) {
            setCurrentPage(1);
        }
    }, [filteredContent.length, currentPage]);

    const handlePageChange = (page) => {
        setCurrentPage(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="space-y-8 pb-8">
            {/* Enhanced Header Section */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col md:flex-row md:items-center md:justify-between gap-6"
            >
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center shadow-lg shadow-yellow-500/30">
                        <Video className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-3xl font-bold text-white">Your Content</h2>
                        <p className="text-sm text-purple-200/70 mt-1">Manage and organize your content library</p>
                    </div>
                </div>
                
                {/* Enhanced Search and Filter Section */}
                <div className="flex items-center gap-3 flex-wrap">
                    <div className="relative group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-purple-400 transition-colors" />
                    <Input
                            placeholder="Search content..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-white/5 border-white/20 text-white placeholder:text-gray-500 pl-10 w-full md:w-64 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200"
                    />
                    </div>
                    <div className="relative group">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none z-10" />
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="bg-white/5 border-white/20 text-white pl-10 w-full md:w-44 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200">
                            <SelectValue placeholder="All Content" />
                        </SelectTrigger>
                            <SelectContent className="bg-slate-900/95 backdrop-blur-xl text-white border-white/10">
                            <SelectItem value="all">All Content</SelectItem>
                            <SelectItem value="published">Published</SelectItem>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="processing">Processing</SelectItem>
                        </SelectContent>
                    </Select>
                    </div>
                    <Dialog open={createDialogOpen} onOpenChange={(open) => setCreateDialogOpen(open)}>
                        <DialogTrigger asChild>
                            <motion.div
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                            <Button
                                    className="group bg-gradient-to-r from-pink-600 via-purple-600 to-pink-600 text-white font-semibold px-6 shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:from-pink-500 hover:via-purple-500 hover:to-pink-500 transition-all duration-300 border border-purple-400/20"
                                onClick={() => setCreateDialogOpen(true)}
                            >
                                    <Plus className="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform duration-300" />
                                    New Content
                            </Button>
                            </motion.div>
                        </DialogTrigger>

                        <DialogContent className="relative bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 text-white border border-white/20 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-purple-500/20 p-0">
                            {/* Animated gradient background */}
                            <div className="absolute inset-0 opacity-30 pointer-events-none">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl animate-pulse" />
                                <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
                            </div>
                            
                            <DialogHeader className="relative z-10 px-4 sm:px-6 pt-4 sm:pt-6 pb-4 border-b border-white/10 flex-shrink-0">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/50">
                                        <Upload className="h-5 w-5 text-white" />
                                    </div>
                                    <div>
                                        <DialogTitle className="text-lg sm:text-xl font-bold text-white">
                                    Create New Content
                                </DialogTitle>
                                        <p className="text-xs text-purple-200/70 mt-0.5">Share your latest creation with your fans</p>
                                    </div>
                                </div>
                            </DialogHeader>
                            
                            <div className="relative z-10 px-4 sm:px-6 pb-4 sm:pb-6 flex-1 overflow-y-auto">

                            <QuickUploadForm
                                onSuccess={async (createdContent) => {
                                    // Close dialog first
                                    setCreateDialogOpen(false);
                                    
                                    toast.success("Content uploaded successfully!");
                                    
                                    // Add created content optimistically to the list immediately
                                    // This ensures it shows up right away, even if backend is still processing
                                    if (createdContent && createdContent.id) {
                                        const contentId = createdContent.id;
                                        const fileType = createdContent.fileType?.toLowerCase() || '';
                                        const isVideo = fileType === 'video' || fileType.includes('video');
                                        const isImage = fileType === 'image' || fileType.includes('image');
                                        
                                        // Map the created content to match component expectations
                                        const newContent = {
                                            id: contentId,
                                            title: createdContent.title || '',
                                            description: createdContent.description || '',
                                            mediaUrl: `/api/content-media?contentId=${contentId}&type=media`,
                                            media: `/api/content-media?contentId=${contentId}&type=media`,
                                            originalMediaUrl: createdContent.mediaUrl,
                                            thumbnailUrl: isVideo ? null : `/api/content-media?contentId=${contentId}&type=media`,
                                            originalThumbnailUrl: createdContent.thumbnailUrl,
                                            fileType: createdContent.fileType || fileType,
                                            visibilityFor: createdContent.visibilityFor,
                                            hasAccess: createdContent.hasAccess,
                                            lockedPreviewUrl: createdContent.lockedPreviewUrl ? getImageUrl(createdContent.lockedPreviewUrl) : null,
                                            priceInUsd: createdContent.priceInUsd,
                                            priceCrypto: createdContent.priceCrypto,
                                            currency: createdContent.currency,
                                            tags: createdContent.tags || [],
                                            moderationStatus: createdContent.moderationStatus,
                                            isDraft: createdContent.isDraft,
                                            viewsCount: createdContent.viewsCount || 0,
                                            likesCount: createdContent.likesCount || 0,
                                            commentCount: createdContent.commentCount || 0,
                                            sharesCount: createdContent.sharesCount || 0,
                                            rating: createdContent.rating,
                                            createdAt: createdContent.createdAt || new Date().toISOString(),
                                            updatedAt: createdContent.updatedAt || new Date().toISOString(),
                                            creator: createdContent.creator,
                                        };
                                        
                                        // Optimistically add to the list at the beginning
                                        setContentList((prev) => {
                                            // Check if content already exists to avoid duplicates
                                            const exists = prev.some(item => item.id === contentId);
                                            if (exists) {
                                                // Update existing content instead of adding duplicate
                                                return prev.map(item => item.id === contentId ? newContent : item);
                                            }
                                            // Add new content at the beginning
                                            return [newContent, ...prev];
                                        });
                                        
                                        // For videos, fetch thumbnail after Cloudflare processing completes
                                        // We don't refetch ALL content - only update the specific newly uploaded item
                                        if (isVideo && newContent.mediaUrl) {
                                            // Wait for Cloudflare to process the video (10 seconds), then fetch thumbnail for THIS item only
                                            setTimeout(async () => {
                                                try {
                                                    // Fetch thumbnail from media API (only for this specific item, not all content)
                                                    const response = await fetch(newContent.mediaUrl, {
                                                        method: 'GET',
                                                    });
                                                    
                                                    if (response.ok) {
                                                        const contentType = response.headers.get('content-type') || '';
                                                        
                                                        // If HLS manifest, extract thumbnail from header
                                                        if (contentType.includes('application/vnd.apple.mpegurl') || contentType.includes('application/x-mpegURL')) {
                                                            const thumbnailUrl = response.headers.get('x-thumbnail-url');
                                                            if (thumbnailUrl) {
                                                                // Update ONLY this specific item's thumbnail, preserve all other items
                                                                setContentList((prev) => 
                                                                    prev.map(item => 
                                                                        item.id === contentId 
                                                                            ? { ...item, thumbnailUrl: thumbnailUrl, loaded: true }
                                                                            : item // Keep all other items unchanged
                                                                    )
                                                                );
                                                            }
                                                        }
                                                    }
                                                } catch (error) {
                                                    console.error('Error fetching thumbnail for newly uploaded video:', error);
                                                }
                                            }, 10000); // 10 second delay for Cloudflare processing
                                        }
                                        // For non-videos, the optimistic update is sufficient - no need to refetch anything
                                    }
                                }}
                                onClose={() => setCreateDialogOpen(false)}
                            />
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </motion.div>

            {filteredContent.length === 0 ? (
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                >
                    <Card className="relative overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-dashed border-white/20 shadow-xl">
                        {/* Animated background pattern */}
                        <div className="absolute inset-0 opacity-10">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl" />
                            <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500 rounded-full blur-3xl" />
                        </div>
                        <CardContent className="relative z-10 py-16 text-center space-y-4">
                            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mx-auto">
                                <Video className="w-10 h-10 text-purple-300" />
                            </div>
                            <p className="text-white text-xl font-semibold">No content yet</p>
                            <p className="text-gray-400 text-sm max-w-md mx-auto">
                                Create your first piece of content to get started and share it with your fans!
                        </p>
                            <motion.div
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="pt-4"
                            >
                                <Button
                                    onClick={() => setCreateDialogOpen(true)}
                                    className="bg-gradient-to-r from-pink-600 to-purple-600 text-white font-semibold px-6 shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all duration-300"
                                >
                                    <Plus className="w-5 h-5 mr-2" />
                                    Create Your First Content
                                </Button>
                            </motion.div>
                    </CardContent>
                </Card>
                </motion.div>
            ) : (
                <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {paginatedContent.map((content, index) => {
                        const updatedDate = new Date(content.updatedAt);
                        const formattedDate = updatedDate.toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                        });

                        // Use actual media URLs from API
                        // For images: use mediaUrl, for videos: use thumbnailUrl for preview
                        const mediaDisplay = content.fileType === "image" 
                            ? (content.mediaUrl || content.media)
                            : (content.thumbnailUrl || content.mediaUrl || content.media);

                        const isYouTube =
                            content.media &&
                            (content.media.includes("youtube.com") ||
                                content.media.includes("youtu.be"));

                        return (
                            <motion.div
                                key={content.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1, duration: 0.5 }}
                                whileHover={{ scale: 1.02, y: -4 }}
                                className="group relative rounded-3xl overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/5 to-pink-500/5 backdrop-blur-xl border border-white/10 shadow-lg hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-500"
                            >
                                {/* Animated gradient background */}
                                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-2xl opacity-30" />
                                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-pink-500 rounded-full blur-2xl opacity-30" />
                                </div>
                                
                                {/* Shine effect on hover */}
                                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                                    <motion.div
                                        animate={{
                                            x: ["-100%", "100%"],
                                        }}
                                        transition={{
                                            duration: 2,
                                            repeat: Infinity,
                                            ease: "linear",
                                            repeatDelay: 1,
                                        }}
                                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                                    />
                                </div>
                                <div className="relative h-64 z-10">
                                    {isYouTube ? (
                                        <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-red-500/20 to-purple-500/20 flex items-center justify-center">
                                            <div className="text-center">
                                                <Video className="w-12 h-12 text-white mx-auto mb-2" />
                                                <p className="text-white text-xs">YouTube Video</p>
                                            </div>
                                            {/* Title and Date Overlay */}
                                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-4">
                                                <h3 className="text-white font-bold text-base mb-1 line-clamp-1">{content.title}</h3>
                                                <p className="text-xs text-white">{formattedDate}</p>
                                            </div>
                                        </div>
                                    ) : content.fileType === "image" && mediaDisplay ? (
                                        <div 
                                            className="absolute inset-0 w-full h-full bg-black/20 overflow-hidden cursor-pointer flex items-center justify-center"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setViewingContent(content);
                                                setMediaViewerOpen(true);
                                            }}
                                        >
                                            <img
                                                src={mediaDisplay}
                                                alt={content.title}
                                                className="w-full h-full object-contain object-center pointer-events-none"
                                                style={{ objectPosition: 'center' }}
                                                 onError={async (e) => {
                                                     const imgElement = e.target;
                                                     
                                                     // Log error for debugging (only in development)
                                                     if (process.env.NODE_ENV === 'development') {
                                                         console.warn('⚠️ Image failed to load:', {
                                                            src: mediaDisplay,
                                                             contentId: content.id,
                                                             title: content.title,
                                                         });
                                                     }
                                                     
                                                     // Hide the broken image
                                                     imgElement.style.display = "none";
                                                     
                                                     // Show a clean placeholder
                                                     const parent = imgElement.parentElement;
                                                     if (parent && !parent.querySelector(".image-placeholder")) {
                                                         const placeholder = document.createElement("div");
                                                         placeholder.className =
                                                             "image-placeholder w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex flex-col items-center justify-center";
                                                         placeholder.innerHTML = `
                                                             <svg class="w-12 h-12 text-white/60 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                                             </svg>
                                                             <p class="text-white/40 text-xs text-center px-4">Image not available</p>
                                                         `;
                                                         parent.appendChild(placeholder);
                                                     }
                                                 }}
                                            />
                                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-4">
                                                <h3 className="text-white font-bold text-base mb-1 line-clamp-1">{content.title}</h3>
                                                <p className="text-xs text-white">{formattedDate}</p>
                                            </div>
                                        </div>
                                    ) : content.fileType === "video" && content.thumbnailUrl ? (
                                        <div 
                                            className="absolute inset-0 w-full h-full bg-black/20 overflow-hidden cursor-pointer flex items-center justify-center"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setViewingContent(content);
                                                setMediaViewerOpen(true);
                                            }}
                                        >
                                            <img
                                                src={content.thumbnailUrl}
                                                alt={content.title}
                                                className="w-full h-full object-contain object-center pointer-events-none"
                                                style={{ objectPosition: 'center' }}
                                                 onError={async (e) => {
                                                     const imgElement = e.target;
                                                     
                                                     // Log error for debugging (only in development)
                                                     if (process.env.NODE_ENV === 'development') {
                                                         console.warn('⚠️ Thumbnail failed to load:', {
                                                            src: content.thumbnailUrl,
                                                             contentId: content.id,
                                                             title: content.title,
                                                         });
                                                     }
                                                     
                                                     // Hide the broken image
                                                     imgElement.style.display = "none";
                                                     
                                                     // Show a clean placeholder
                                                     const parent = imgElement.parentElement;
                                                     if (parent && !parent.querySelector(".thumbnail-placeholder")) {
                                                         const placeholder = document.createElement("div");
                                                         placeholder.className =
                                                             "thumbnail-placeholder w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex flex-col items-center justify-center";
                                                         placeholder.innerHTML = `
                                                             <svg class="w-12 h-12 text-white/60 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                                                             </svg>
                                                             <p class="text-white/40 text-xs text-center px-4">Thumbnail not available</p>
                                                         `;
                                                         parent.appendChild(placeholder);
                                                     }
                                                 }}
                                            />
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/40 transition-all cursor-pointer">
                                                <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                                                    <div className="w-0 h-0 border-t-8 border-t-transparent border-l-12 border-l-slate-900 border-b-8 border-b-transparent ml-1" />
                                                </div>
                                            </div>
                                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-4">
                                                <h3 className="text-white font-bold text-base mb-1 line-clamp-1">{content.title}</h3>
                                                <p className="text-xs text-white">{formattedDate}</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                                            {content.fileType === "video" && <Video className="w-12 h-12 text-white" />}
                                            {content.fileType === "audio" && <Radio className="w-12 h-12 text-white" />}
                                            {content.fileType === "text" && <Edit className="w-12 h-12 text-white" />}
                                            {!content.fileType && <Image className="w-12 h-12 text-white" />}
                                            {/* Title and Date Overlay */}
                                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-4">
                                                <h3 className="text-white font-bold text-base mb-1 line-clamp-1">{content.title}</h3>
                                                <p className="text-xs text-white">{formattedDate}</p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="absolute top-3 left-3 flex gap-2 z-20">
                                        {(() => {
                                            const visibilityType = content.visibilityFor?.toLowerCase();
                                            let typeLabel = "Public";
                                            let typeClass = "border-2 border-blue-400/60 bg-blue-400/20 text-blue-300";
                                            
                                            if (visibilityType === "subscribers") {
                                                typeLabel = "SUBS";
                                                typeClass = "border-2 border-purple-400/60 bg-purple-400/20 text-purple-300";
                                            } else if (visibilityType === "ppv") {
                                                typeLabel = "Pay to Unlock";
                                                typeClass = "border-2 border-yellow-400/60 bg-yellow-400/20 text-yellow-300";
                                            }
                                            
                                            return (
                                                <Badge className={`text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-sm shadow-lg ${typeClass}`}>
                                                    {typeLabel}
                                                </Badge>
                                            );
                                        })()}
                                    </div>
                                </div>

                                <div className="relative z-10 p-5 bg-gradient-to-t from-black/40 via-transparent to-transparent">
                                    {/* Stats Section */}
                                    <div className="flex items-center text-sm text-white gap-4 mb-4 py-3 border-b border-white/10">
                                        <motion.span 
                                            whileHover={{ scale: 1.1 }}
                                            className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-default"
                                        >
                                            <Heart className="w-4 h-4 text-pink-400" /> 
                                            <span className="font-medium">{content.likesCount || 0}</span>
                                        </motion.span>
                                        <motion.button
                                            whileHover={{ scale: 1.1 }}
                                            whileTap={{ scale: 0.95 }}
                                            className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                                            onClick={() => handleViewComments(content.id, content)}
                                        >
                                            <MessageCircle className="w-4 h-4 text-blue-400" /> 
                                            <span className="font-medium">{content.commentCount || 0}</span>
                                        </motion.button>
                                        <motion.span 
                                            whileHover={{ scale: 1.1 }}
                                            className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-default"
                                        >
                                            <Eye className="w-4 h-4 text-purple-400" /> 
                                            <span className="font-medium">{content.viewsCount || 0}</span>
                                        </motion.span>
                                        {content.priceInUsd && (
                                            <motion.span 
                                                whileHover={{ scale: 1.1 }}
                                                className="ml-auto text-green-400 font-semibold flex items-center gap-1 px-2 py-1 rounded-lg bg-green-400/10 border border-green-400/30"
                                            >
                                                <DollarSign className="w-4 h-4" /> 
                                                {parseFloat(content.priceInUsd).toFixed(2)}
                                            </motion.span>
                                        )}
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex items-center justify-between gap-2">
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all duration-200 font-medium text-sm border border-white/10 hover:border-purple-400/30"
                                                onClick={() => {
                                                    setContentToEdit(content);
                                                    setEditDialogOpen(true);
                                                }}
                                            >
                                            <Edit className="w-4 h-4" /> 
                                            Edit
                                        </motion.button>
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-200 font-medium text-sm ${
                                                deletingContentId === content.id 
                                                    ? "bg-red-500/50 cursor-not-allowed" 
                                                    : "bg-red-500/20 hover:bg-red-500/30 border border-red-400/30 hover:border-red-400/50"
                                            }`}
                                            disabled={deletingContentId === content.id}
                                            onClick={() => {
                                                setSelectedContent(content);
                                                setDeleteDialogOpen(true);
                                            }}
                                        >
                                            {deletingContentId === content.id ? (
                                                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            ) : (
                                                <>
                                                    <Trash2 className="w-4 h-4 text-red-400" />
                                                    Delete
                                                </>
                                            )}
                                        </motion.button>
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="flex items-center justify-center gap-2 mt-8"
                    >
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl transition-all duration-200 font-medium text-sm ${
                                currentPage === 1
                                    ? "bg-white/5 text-white/30 cursor-not-allowed border border-white/10"
                                    : "bg-white/10 hover:bg-white/20 text-white border border-white/10 hover:border-purple-400/30"
                            }`}
                        >
                            <ChevronLeft className="w-4 h-4" />
                            Previous
                        </motion.button>

                        <div className="flex items-center gap-2">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                                // Show first page, last page, current page, and pages around current
                                if (
                                    page === 1 ||
                                    page === totalPages ||
                                    (page >= currentPage - 1 && page <= currentPage + 1)
                                ) {
                                    return (
                                        <motion.button
                                            key={page}
                                            whileHover={{ scale: 1.1 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={() => handlePageChange(page)}
                                            className={`w-10 h-10 rounded-xl transition-all duration-200 font-medium text-sm ${
                                                currentPage === page
                                                    ? "bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-lg shadow-purple-500/30"
                                                    : "bg-white/10 hover:bg-white/20 text-white border border-white/10 hover:border-purple-400/30"
                                            }`}
                                        >
                                            {page}
                                        </motion.button>
                                    );
                                } else if (
                                    page === currentPage - 2 ||
                                    page === currentPage + 2
                                ) {
                                    return (
                                        <span key={page} className="text-white/50 px-2">
                                            ...
                                        </span>
                                    );
                                }
                                return null;
                            })}
                        </div>

                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl transition-all duration-200 font-medium text-sm ${
                                currentPage === totalPages
                                    ? "bg-white/5 text-white/30 cursor-not-allowed border border-white/10"
                                    : "bg-white/10 hover:bg-white/20 text-white border border-white/10 hover:border-purple-400/30"
                            }`}
                        >
                            Next
                            <ChevronRight className="w-4 h-4" />
                        </motion.button>
                    </motion.div>
                )}

                {/* Page Info */}
                {filteredContent.length > 0 && (
                    <div className="text-center text-sm text-white/60 mt-4">
                        Showing {startIndex + 1} - {Math.min(endIndex, filteredContent.length)} of {filteredContent.length} content items
                    </div>
                )}
                </>
            )}

            <Dialog
                open={editDialogOpen}
                onOpenChange={(open) => {
                    setEditDialogOpen(open);
                    if (!open) {
                        setContentToEdit(null);
                    }
                }}
            >
                <DialogContent className="relative bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 text-white border border-white/20 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-purple-500/20 p-0">
                    {/* Animated gradient background */}
                    <div className="absolute inset-0 opacity-30 pointer-events-none">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl animate-pulse" />
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
                    </div>
                    
                    <DialogHeader className="relative z-10 px-4 sm:px-6 pt-4 sm:pt-6 pb-4 border-b border-white/10 flex-shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/50">
                                <Edit className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <DialogTitle className="text-lg sm:text-xl font-bold text-white">Edit Content</DialogTitle>
                                <p className="text-xs text-purple-200/70 mt-0.5">Update your content details</p>
                            </div>
                        </div>
                    </DialogHeader>
                    
                    <div className="relative z-10 px-4 sm:px-6 pb-4 sm:pb-6 flex-1 overflow-y-auto">
                    {contentToEdit && (
                        <QuickUploadForm
                            mode="edit"
                            initialContent={contentToEdit}
                            onSuccess={() => {
                                fetchContentList();
                                setEditDialogOpen(false);
                                setContentToEdit(null);
                            }}
                            onClose={() => {
                                setEditDialogOpen(false);
                                setContentToEdit(null);
                            }}
                        />
                    )}
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog
                open={deleteDialogOpen}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeleteDialogOpen(false);
                        setSelectedContent(null);
                    }
                }}
            >
                <DialogContent className="bg-black/90 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-6 sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-semibold text-white">Delete Content</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 text-sm text-gray-300">
                        <p>
                            Are you sure you want to delete "{selectedContent?.title}"? This action cannot be undone.
                        </p>
                        <p>Views: {selectedContent?.viewsCount || 0}</p>
                    </div>
                    <DialogFooter className="mt-6 flex justify-end gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            className="text-slate-900 bg-white hover:bg-gray-100 border-white/30"
                            onClick={() => {
                                setDeleteDialogOpen(false);
                                setSelectedContent(null);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            className="bg-red-500 hover:bg-red-600 text-white"
                            onClick={handleDeleteContent}
                            disabled={!!deletingContentId}
                        >
                            {deletingContentId ? "Deleting..." : "Delete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Media Viewer Modal - Full Image/Video */}
            <Dialog open={mediaViewerOpen} onOpenChange={setMediaViewerOpen}>
                <DialogContent className="bg-black/95 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-0 sm:max-w-5xl max-w-[95vw] max-h-[95vh] overflow-hidden">
                    {viewingContent && (
                        <div className="relative w-full h-full">
                            {viewingContent.fileType === "image" ? (
                                <div className="relative w-full bg-black min-h-[400px] flex items-center justify-center">
                                    <img
                                        src={viewingContent.mediaUrl || viewingContent.media}
                                        alt={viewingContent.title}
                                        className="w-full h-full max-h-[90vh] object-contain"
                                        onError={(e) => {
                                            console.error('Full image failed to load:', viewingContent.mediaUrl);
                                            e.target.style.display = 'none';
                                        }}
                                    />
                                    {/* Image Info Overlay */}
                                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/70 to-transparent p-6 pointer-events-none">
                                        <h3 className="text-white font-bold text-xl mb-2">{viewingContent.title}</h3>
                                        {viewingContent.description && (
                                            <p className="text-white/80 text-sm mb-2">{viewingContent.description}</p>
                                        )}
                                        <p className="text-white/60 text-xs">
                                            {new Date(viewingContent.createdAt).toLocaleDateString("en-US", {
                                                year: "numeric",
                                                month: "long",
                                                day: "numeric",
                                            })}
                                        </p>
                                    </div>
                                </div>
                            ) : viewingContent.fileType === "video" ? (
                                <div className="relative w-full bg-black min-h-[400px] flex items-center justify-center">
                                    <CloudflareVideoPlayer
                                        src={viewingContent.mediaUrl || viewingContent.media}
                                        poster={viewingContent.thumbnailUrl}
                                        className="w-full bg-black"
                                    />
                                    
                                    <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/90 via-black/70 to-transparent p-6 pointer-events-none z-10">
                                        <h3 className="text-white font-bold text-xl mb-2">{viewingContent.title}</h3>
                                        {viewingContent.description && (
                                            <p className="text-white/80 text-sm mb-2">{viewingContent.description}</p>
                                        )}
                                        <p className="text-white/60 text-xs">
                                            {new Date(viewingContent.createdAt).toLocaleDateString("en-US", {
                                                year: "numeric",
                                                month: "long",
                                                day: "numeric",
                                            })}
                                        </p>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Chat Style Comments Modal */}
            <ChatStyleCommentModal
                isOpen={commentsDialogOpen}
                onClose={() => {
                    setCommentsDialogOpen(false);
                    setCommentsContentId(null);
                    setCommentsContent(null);
                }}
                contentId={commentsContentId}
                creator={{
                    name: commentsContent?.title || 'Content Comments',
                    avatar: commentsContent?.creator?.profileImage 
                        ? getImageUrl(commentsContent.creator.profileImage) 
                        : null,
                    handle: commentsContent?.creator?.username 
                        ? `@${commentsContent.creator.username}` 
                        : '',
                }}
            />
        </div>
    );
}

