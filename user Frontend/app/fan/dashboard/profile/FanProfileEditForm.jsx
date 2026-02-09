"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/services";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Image, X } from "lucide-react";

export default function FanProfileEditForm({ initialUser, onSuccess, onCancel }) {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [username, setUsername] = useState("");
    const [bio, setBio] = useState("");
    // const [subscriptionPrice, setSubscriptionPrice] = useState("");
    const [profileImageFile, setProfileImageFile] = useState(null);
    const [profileImageFileName, setProfileImageFileName] = useState("");
    const [existingProfileImageUrl, setExistingProfileImageUrl] = useState("");
    const [existingProfileImageLabel, setExistingProfileImageLabel] = useState("");
    const [loading, setLoading] = useState(false);
    const [imageError, setImageError] = useState("");

    useEffect(() => {
        if (initialUser) {
            setFirstName(initialUser.firstName || "");
            setLastName(initialUser.lastName || "");
            setUsername(initialUser.username || "");
            setBio(initialUser.bio || "");
            // setSubscriptionPrice(
            //     initialUser.subscriptionPrice != null && initialUser.subscriptionPrice !== ""
            //         ? String(initialUser.subscriptionPrice)
            //         : ""
            // );
            const existingImage = initialUser.profileImage || "";
            setExistingProfileImageUrl(existingImage);
            const imageFilename = existingImage ? existingImage.split("/").pop().split("?")[0] : "";
            setExistingProfileImageLabel(imageFilename);
        }
    }, [initialUser]);

    const resetImageInput = () => {
        const inputEl = document.getElementById("fanProfileImageInput");
        if (inputEl) inputEl.value = "";
    };

    const handleImageChange = (e) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        setProfileImageFile(selectedFile);
        setProfileImageFileName(selectedFile.name);
        setImageError("");
    };

    const triggerImageUpload = () => {
        document.getElementById("fanProfileImageInput")?.click();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setLoading(true);

        try {
            const formData = new FormData();
            
            if (firstName.trim()) {
                formData.append("firstName", firstName.trim());
            }
            if (lastName.trim()) {
                formData.append("lastName", lastName.trim());
            }
            if (username.trim()) {
                formData.append("username", username.trim());
            }
            if (bio.trim()) {
                formData.append("bio", bio.trim());
            }
            // if (subscriptionPrice) {
            //     formData.append("subscriptionPrice", subscriptionPrice);
            // }
            if (profileImageFile) {
                formData.append("profileImage", profileImageFile);
            } else if (existingProfileImageUrl) {
                formData.append("profileImage", existingProfileImageUrl);
            }

            await api.updateUserProfile(formData);
            
            if (onSuccess) {
                onSuccess();
            }
        } catch (error) {
            console.error("Failed to update profile:", error);
            const errorMessage = error.response?.data?.data?.message || error.response?.data?.message || error.message || "Failed to update profile";
            const messageText = Array.isArray(errorMessage) ? errorMessage.join(", ") : errorMessage;
            toast.error(messageText);
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5 mt-4">
            <div>
                <Label htmlFor="firstName" className="text-sm font-medium text-white">First Name</Label>
                <Input
                    id="firstName"
                    placeholder="Enter first name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 mt-1.5 focus:border-purple-400"
                />
            </div>

            <div>
                <Label htmlFor="lastName" className="text-sm font-medium text-white">Last Name</Label>
                <Input
                    id="lastName"
                    placeholder="Enter last name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 mt-1.5 focus:border-purple-400"
                />
            </div>

            <div>
                <Label htmlFor="username" className="text-sm font-medium text-white">Username</Label>
                <Input
                    id="username"
                    placeholder="Enter username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 mt-1.5 focus:border-purple-400"
                />
            </div>

            <div>
                <Label htmlFor="bio" className="text-sm font-medium text-white">Bio</Label>
                <Textarea
                    id="bio"
                    placeholder="Tell us about yourself"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 mt-1.5 resize-none focus:border-purple-400"
                    rows={4}
                />
            </div>

            {/* <div>
                <Label htmlFor="subscriptionPrice" className="text-sm font-medium text-white">Subscription Price (USD)</Label>
                <Input
                    id="subscriptionPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={subscriptionPrice}
                    onChange={(e) => setSubscriptionPrice(e.target.value)}
                    className="mt-1.5 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-400"
                />
                <p className="text-xs text-gray-400 mt-1.5">
                    Set your monthly subscription price for fans.
                </p>
            </div> */}

            <div>
                <Label className="text-sm font-medium text-white">Profile Image</Label>
                <div
                    className={`flex items-center justify-between bg-white/10 border border-white/20 text-white rounded-lg px-4 py-3 mt-1.5 cursor-pointer hover:bg-white/20 transition ${
                        imageError ? "border-red-400" : ""
                    }`}
                    onClick={triggerImageUpload}
                >
                    <span className="text-gray-300 text-sm flex items-center gap-2">
                        <Image className="w-4 h-4" />
                        {profileImageFileName ? (
                            <span className="text-white font-medium">{profileImageFileName}</span>
                        ) : existingProfileImageLabel && !profileImageFile ? (
                            <span className="text-white font-medium">{existingProfileImageLabel}</span>
                        ) : (
                            "Add Profile Image"
                        )}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="bg-transparent border-white/20 text-white hover:bg-white/10 hover:text-white"
                    >
                        Browse
                    </Button>
                </div>
                <input
                    type="file"
                    id="fanProfileImageInput"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                />
                {imageError ? (
                    <p className="text-xs text-red-400 mt-1.5">{imageError}</p>
                ) : (
                    <p className="text-xs text-gray-400 mt-1.5">
                        Upload profile image directly from your device.
                    </p>
                )}
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-white/10">
                <Button
                    type="button"
                    onClick={onCancel}
                    disabled={loading}
                    variant="outline"
                    className="bg-gray-800/50 border-gray-700 text-white hover:bg-gray-700/50 rounded-lg px-6 py-2"
                >
                    Cancel
                </Button>
                <Button
                    type="submit"
                    disabled={loading}
                    className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed rounded-lg px-6 py-2"
                >
                    {loading ? "Saving..." : "Save"}
                </Button>
            </div>
        </form>
    );
}

