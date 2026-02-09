"use client";

import React from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/services";
import { getRelativeUrl } from "@/lib/utils/imageUrl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Image, Upload, FileText, Video, DollarSign, Sparkles, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

// Size limits
const VIDEO_MAX_FILE_SIZE = 95 * 1024 * 1024; // 95MB

export default function QuickUploadForm({ onSuccess, onClose, initialContent = null, mode = "create" }) {
    const isEditMode = mode === "edit";
    const [title, setTitle] = React.useState("");
    const [description, setDescription] = React.useState("");
    const [visibilityFor, setVisibilityFor] = React.useState("public");
    const [price, setPrice] = React.useState("");
    const [file, setFile] = React.useState(null);
    const [fileName, setFileName] = React.useState("");
    const [fileType, setFileType] = React.useState("image");
    const [loading, setLoading] = React.useState(false);
    const [thumbnailFile, setThumbnailFile] = React.useState(null);
    const [thumbnailFileName, setThumbnailFileName] = React.useState("");
    const [fileError, setFileError] = React.useState("");
    const [thumbnailError, setThumbnailError] = React.useState("");
    const [existingMediaUrl, setExistingMediaUrl] = React.useState("");
    const [existingMediaLabel, setExistingMediaLabel] = React.useState("");
    const [existingThumbnailUrl, setExistingThumbnailUrl] = React.useState("");
    const [existingThumbnailLabel, setExistingThumbnailLabel] = React.useState("");
    const [existingContentList, setExistingContentList] = React.useState([]);
    const [titleError, setTitleError] = React.useState("");
    const [priceError, setPriceError] = React.useState("");

    // Fetch existing content list when in create mode
    React.useEffect(() => {
        if (!isEditMode) {
            const fetchExistingContent = async () => {
                try {
                    const contentList = await api.getCreatorContent();
                    setExistingContentList(Array.isArray(contentList) ? contentList : []);
                } catch (error) {
                    console.error("Failed to fetch existing content:", error);
                    setExistingContentList([]);
                }
            };
            fetchExistingContent();
        }
    }, [isEditMode]);

    React.useEffect(() => {
        if (initialContent) {
            setTitle(initialContent.title || "");
            setDescription(initialContent.description || "");
            
            // Handle visibilityFor - normalize to lowercase
            const normalizedVisibilityFor = initialContent.visibilityFor 
                ? String(initialContent.visibilityFor).toLowerCase() 
                : "public";
            setVisibilityFor(normalizedVisibilityFor);
            
            setPrice(
                initialContent.priceInUsd != null && initialContent.priceInUsd !== ""
                    ? String(initialContent.priceInUsd)
                    : ""
            );
            
            // Normalize fileType to lowercase (handles "IMAGE"/"VIDEO" -> "image"/"video")
            const normalizedFileType = initialContent.fileType 
                ? String(initialContent.fileType).toLowerCase() 
                : "image";
            setFileType(normalizedFileType);
            // Prefer original relative URLs for editing (backend expects relative paths)
            // Fall back to absolute URLs if original not available
            const existingMediaPath = initialContent.originalMediaUrl || initialContent.media || initialContent.mediaUrl || "";
            const existingThumbPath = initialContent.originalThumbnailUrl || initialContent.thumbnail || initialContent.thumbnailUrl || initialContent.thumbnailPath || "";
            setExistingMediaUrl(existingMediaPath);
            setExistingThumbnailUrl(existingThumbPath);
            // Extract filename from URL, handling query parameters
            const mediaFilename = existingMediaPath ? existingMediaPath.split("/").pop().split("?")[0] : "";
            const thumbnailFilename = existingThumbPath ? existingThumbPath.split("/").pop().split("?")[0] : "";
            setExistingMediaLabel(mediaFilename);
            setExistingThumbnailLabel(thumbnailFilename);
            setFile(null);
            setFileName("");
            setThumbnailFile(null);
            setThumbnailFileName("");
            setFileError("");
            setThumbnailError("");
        } else {
            setExistingMediaUrl("");
            setExistingThumbnailUrl("");
            setExistingMediaLabel("");
            setExistingThumbnailLabel("");
        }
    }, [initialContent]);

    const resetFileInput = () => {
        const inputEl = document.getElementById("fileUploadInput");
        if (inputEl) inputEl.value = "";
    };

    const resetThumbnailInput = () => {
        const inputEl = document.getElementById("thumbnailUploadInput");
        if (inputEl) inputEl.value = "";
    };


    const handleFileChange = (e) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        // Detect the actual file type from the selected file
        const inferredType = selectedFile.type.startsWith("video/") ? "video" : "image";
        
        // Validate that the uploaded file type matches the selected content type
        if (fileType === "image") {
            // For image content, only accept image file types
            if (inferredType === "video") {
                setFileError("The content should be an image");
                resetFileInput();
                setFile(null);
                setFileName("");
                return;
            }
            // Additional validation: check if it's actually an image MIME type
            if (!selectedFile.type.startsWith("image/")) {
                setFileError("Please select a valid image file (jpg, png, webp, etc.)");
                resetFileInput();
                setFile(null);
                setFileName("");
                return;
            }
        } else if (fileType === "video") {
            // For video content, only accept video file types
            if (inferredType === "image") {
                setFileError("The content should be a video");
                resetFileInput();
                setFile(null);
                setFileName("");
                return;
            }
            // Additional validation: check if it's actually a video MIME type
            if (!selectedFile.type.startsWith("video/")) {
                setFileError("Please select a valid video file");
                resetFileInput();
                setFile(null);
                setFileName("");
                return;
            }
            // Validate video file size (max 95MB)
            if (selectedFile.size > VIDEO_MAX_FILE_SIZE) {
                setFileError(`Video file exceeds 95MB limit. Please choose a smaller file.`);
                resetFileInput();
                setFile(null);
                setFileName("");
                return;
            }
        }

        // File type matches, proceed with upload
        setFile(selectedFile);
        setFileName(selectedFile.name);
        setFileError("");
    };

    const handleThumbnailChange = (e) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        // Validate that the file is an image type
        if (!selectedFile.type.startsWith("image/")) {
            setThumbnailError("Please select a valid image file (jpg, png, webp, etc.)");
            resetThumbnailInput();
            setThumbnailFile(null);
            setThumbnailFileName("");
            return;
        }

        setThumbnailFile(selectedFile);
        setThumbnailFileName(selectedFile.name);
        setThumbnailError("");
    };

    const triggerFileUpload = () => {
        document.getElementById("fileUploadInput")?.click();
    };

    const triggerThumbnailUpload = () => {
        document.getElementById("thumbnailUploadInput")?.click();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!title.trim()) {
            toast.error("Please enter a title");
            return;
        }

        // Validate duplicate title in create mode
        if (!isEditMode) {
            const trimmedTitle = title.trim();
            
            // Check if title matches existing content (case-insensitive)
            const duplicateContent = existingContentList.find((content) => {
                const existingTitle = (content.title || "").trim();
                
                return existingTitle.toLowerCase() === trimmedTitle.toLowerCase();
            });

            if (duplicateContent) {
                setTitleError("Title already exists");
                toast.error("Title already exists");
                return;
            } else {
                setTitleError("");
            }

            if (!file && !existingMediaUrl) {
                const errorMessage = "Please select a media file";
                setFileError(errorMessage);
                toast.error(errorMessage);
                return;
            }


            // Validate price for PPV content
            if (visibilityFor === "ppv") {
                const priceValue = price.trim();
                if (!priceValue || priceValue === "" || parseFloat(priceValue) <= 0) {
                    const errorMessage = "Price is required for Pay to Unlock content";
                    setPriceError(errorMessage);
                    toast.error(errorMessage);
                    return;
                } else {
                    setPriceError("");
                }
            } else {
                setPriceError("");
            }
        }

        setLoading(true);

        try {
            const formData = new FormData();
            formData.append("title", title.trim());
            if (description.trim()) {
                formData.append("description", description.trim());
            }
            
            // In edit mode, only send title and description
            if (!isEditMode) {
                formData.append("fileType", fileType || "image");
                formData.append("visibilityFor", visibilityFor);
                const tagsArray = [fileType === "video" ? "Video" : "Image", visibilityFor].filter(Boolean);
                formData.append("tags", JSON.stringify(tagsArray));
                // Price is validated above, so if visibilityFor is "ppv", price will always exist
                if (visibilityFor === "ppv") {
                    formData.append("priceInUsd", price.trim());
                }
                if (file) {
                    formData.append("media", file);
                } else if (existingMediaUrl) {
                    // Convert absolute URL to relative path if needed (backend expects relative paths)
                    const relativeMediaUrl = getRelativeUrl(existingMediaUrl);
                    formData.append("mediaUrl", relativeMediaUrl);
                }
            }

            let createdContent = null;
            if (isEditMode && initialContent?.id) {
                createdContent = await api.updateCreatorContent(initialContent.id, formData);
            } else {
                createdContent = await api.createContent(formData);
            }

            setTitle("");
            setDescription("");
            setVisibilityFor("public");
            setPrice("");
            setFile(null);
            setFileName("");
            setFileType("image");
            setThumbnailFile(null);
            setThumbnailFileName("");
            setExistingMediaUrl("");
            setExistingThumbnailUrl("");
            setExistingMediaLabel("");
            setExistingThumbnailLabel("");
            resetFileInput();
            resetThumbnailInput();
            setFileError("");
            setThumbnailError("");
            setThumbnailError("");

            // Pass the created content to onSuccess callback
            if (onSuccess) {
                onSuccess(createdContent);
            }
            if (onClose) {
                onClose();
            }
        } catch (error) {
            console.error("Failed to create content:", error);
            const errorMessage = error.response?.data?.data?.message || error.response?.data?.message || error.message || "Failed to upload content";
            const messageText = Array.isArray(errorMessage) ? errorMessage.join(", ") : errorMessage;
            toast.error(messageText);
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6 mt-6">
            {/* Title Field */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="space-y-2"
            >
                <Label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Title {isEditMode ? null : <span className="text-red-400">*</span>}
                </Label>
                <div className="relative group">
                <Input
                        placeholder="Enter content title..."
                    value={title}
                    onChange={(e) => {
                        setTitle(e.target.value);
                        setTitleError(""); // Clear error when user types
                    }}
                    required
                    style={{ userSelect: 'text', WebkitUserSelect: 'text' }}
                        className={`bg-white/5 border-white/20 text-white placeholder:text-gray-500 pl-4 pr-4 py-3 rounded-xl focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200 select-text ${
                            titleError ? "border-red-400" : ""
                        }`}
                />
                    {/* Input glow effect */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
            </div>
            {titleError && (
                <motion.p 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="text-xs text-red-400 mt-2 flex items-center gap-1"
                >
                    <span>⚠️</span> {titleError}
                </motion.p>
            )}
            </motion.div>

            {/* Description Field */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="space-y-2"
            >
                <Label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    Description
                </Label>
                <div className="relative group">
                <Textarea
                        placeholder="Describe your content..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                    style={{ userSelect: 'text', WebkitUserSelect: 'text' }}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-500 pl-4 pr-4 py-3 rounded-xl focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200 select-text resize-none"
                />
                    {/* Input glow effect */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
            </div>
            </motion.div>

            {!isEditMode && (
                <>
                    {/* Content Type */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="space-y-2"
                    >
                        <Label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                            <Video className="w-4 h-4" />
                            Content Type <span className="text-red-400">*</span>
                        </Label>
                        <div className="relative group">
                        <Select key={`fileType-${fileType}`} value={fileType} onValueChange={(value) => {
                            setFileType(value);
                            setFileError(""); // Clear error when file type changes
                        }}>
                                <SelectTrigger className="bg-white/5 border-white/20 text-white w-full py-3 rounded-xl focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200">
                                <SelectValue placeholder="Select content type" />
                            </SelectTrigger>
                                <SelectContent className="bg-slate-900/95 backdrop-blur-xl text-white border-white/10 rounded-xl">
                                    <SelectItem value="image" className="hover:bg-white/10">Image</SelectItem>
                                    <SelectItem value="video" className="hover:bg-white/10">Video</SelectItem>
                            </SelectContent>
                        </Select>
                            {/* Select glow effect */}
                            <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
                    </div>
                    </motion.div>

                    {/* Content Category */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="space-y-2"
                    >
                        <Label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                            <Sparkles className="w-4 h-4" />
                            Content Category <span className="text-red-400">*</span>
                        </Label>
                        <div className="relative group">
                        <Select key={`visibilityFor-${visibilityFor}`} onValueChange={(value) => {
                            setVisibilityFor(value);
                            // Clear price error when switching away from PPV
                            if (value !== "ppv") {
                                setPriceError("");
                            }
                        }} value={visibilityFor}>
                                <SelectTrigger className="bg-white/5 border-white/20 text-white w-full py-3 rounded-xl focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200">
                                <SelectValue placeholder="Select Category" />
                            </SelectTrigger>
                                <SelectContent className="bg-slate-900/95 backdrop-blur-xl text-white border-white/10 rounded-xl">
                                    <SelectItem value="subscribers" className="hover:bg-white/10">Wall Post (Subscription)</SelectItem>
                                    <SelectItem value="ppv" className="hover:bg-white/10">Pay to Unlock</SelectItem>
                                    <SelectItem value="public" className="hover:bg-white/10">Public</SelectItem>
                            </SelectContent>
                        </Select>
                            {/* Select glow effect */}
                            <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
                    </div>
                    </motion.div>

                    {/* Media Upload */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="space-y-2"
                    >
                        <Label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                            <Upload className="w-4 h-4" />
                            Media Upload <span className="text-red-400">*</span>
                        </Label>
                        <motion.div
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.99 }}
                            className={`relative group overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 border-2 border-dashed rounded-xl p-6 cursor-pointer transition-all duration-300 ${
                                fileError 
                                    ? "border-red-400/50 bg-red-500/10 animate-shake" 
                                    : fileName || existingMediaLabel
                                    ? "border-green-400/50 bg-green-500/10"
                                    : "border-white/20 hover:border-purple-400/50 hover:bg-white/10"
                            }`}
                            onClick={triggerFileUpload}
                        >
                            {/* Animated background */}
                            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-2xl opacity-20" />
                                <div className="absolute bottom-0 left-0 w-24 h-24 bg-pink-500 rounded-full blur-2xl opacity-20" />
                            </div>
                            
                            <div className="relative z-10 flex flex-col items-center justify-center gap-3">
                                {fileName || existingMediaLabel ? (
                                    <>
                                        <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center border-2 border-green-400/50">
                                            <CheckCircle2 className="w-6 h-6 text-green-400" />
                                        </div>
                                        <div className="text-center">
                                            <p className="text-white font-semibold text-sm">{fileName || existingMediaLabel}</p>
                                            <p className="text-green-400 text-xs mt-1">File selected</p>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center border-2 border-white/20 group-hover:border-purple-400/50 transition-colors">
                                            {fileType === "video" ? (
                                                <Video className="w-8 h-8 text-purple-300" />
                                            ) : (
                                                <Image className="w-8 h-8 text-purple-300" />
                                            )}
                                        </div>
                                        <div className="text-center">
                                            <p className="text-white font-medium text-sm mb-1">Click to upload or drag and drop</p>
                                            <p className="text-gray-400 text-xs">
                                                {fileType === "video"
                                                    ? "Video files"
                                                    : "Image files"}
                                            </p>
                                        </div>
                                    </>
                                )}
                            <Button
                                type="button"
                                    className="mt-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 hover:border-purple-400/50 transition-all duration-200"
                            >
                                    Browse Files
                            </Button>
                        </div>
                        </motion.div>
                        <input
                            type="file"
                            id="fileUploadInput"
                            accept={fileType === "image" ? "image/*" : "video/*"}
                            className="hidden"
                            onChange={handleFileChange}
                        />
                        {fileError ? (
                            <motion.p 
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="text-xs text-red-400 mt-2 flex items-center gap-1"
                            >
                                <span>⚠️</span> {fileError}
                            </motion.p>
                        ) : (
                            <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                                <span>ℹ️</span> {fileType === "video"
                                    ? "Upload video directly from your device (max 95MB)."
                                    : "Upload image directly from your device."}
                            </p>
                        )}
                    </motion.div>


                    {visibilityFor === "ppv" && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.7 }}
                            className="space-y-2"
                        >
                            <Label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                                <DollarSign className="w-4 h-4" />
                                Price (USD) <span className="text-red-400">*</span>
                            </Label>
                            <div className="relative group">
                            <Input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                value={price}
                                onChange={(e) => {
                                    setPrice(e.target.value);
                                    if (priceError) setPriceError("");
                                }}
                                style={{ userSelect: 'text', WebkitUserSelect: 'text' }}
                                    className={`bg-white/5 border-white/20 text-white placeholder:text-gray-500 pl-4 pr-4 py-3 rounded-xl focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200 select-text ${
                                        priceError ? 'border-red-400 focus:border-red-400 focus:ring-red-400/50' : ''
                                    }`}
                                />
                                {/* Input glow effect */}
                                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
                            </div>
                            {priceError ? (
                                <p className="text-xs text-red-400 flex items-center gap-1">
                                    <span>⚠️</span> {priceError}
                                </p>
                            ) : (
                                <p className="text-xs text-gray-400 flex items-center gap-1">
                                    <span>ℹ️</span> Price is required for Pay to Unlock content.
                                </p>
                            )}
                        </motion.div>
                    )}
                </>
            )}

            {/* Submit Button */}
            <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="flex justify-end pt-4 border-t border-white/10"
            >
                <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                >
                <Button
                    type="submit"
                    disabled={loading}
                        className="group relative overflow-hidden bg-gradient-to-r from-pink-600 via-purple-600 to-pink-600 text-white font-semibold px-8 py-3 rounded-xl shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:from-pink-500 hover:via-purple-500 hover:to-pink-500 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed border border-purple-400/20"
                >
                        {/* Shimmer effect */}
                        <motion.div
                            animate={{
                                x: ["-100%", "100%"],
                            }}
                            transition={{
                                duration: 2,
                                repeat: Infinity,
                                ease: "linear",
                            }}
                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                        />
                        <span className="relative z-10 flex items-center gap-2">
                            {loading ? (
                                <>
                                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    {isEditMode ? "Saving..." : "Uploading..."}
                                </>
                            ) : (
                                <>
                                    <Upload className="w-5 h-5 group-hover:rotate-12 transition-transform duration-300" />
                                    {isEditMode ? "Save Changes" : "Upload Content"}
                                </>
                            )}
                        </span>
                </Button>
                </motion.div>
            </motion.div>
        </form>
    );
}
