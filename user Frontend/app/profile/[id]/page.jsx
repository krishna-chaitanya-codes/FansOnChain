"use client";

// Organized import from feature folder
import { ProfilePage } from "@/features/fan/profile";
import { useParams } from "next/navigation";

/**
 * Creator Profile Page
 * 
 * Displays detailed creator information and their content.
 */
export default function CreatorProfilePage() {
  const params = useParams();
  const creatorId = params.id;

  return <ProfilePage creatorId={creatorId} />;
}

