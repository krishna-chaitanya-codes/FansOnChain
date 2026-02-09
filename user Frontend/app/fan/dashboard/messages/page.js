"use client";

import React from "react";
import { MessagesTab } from "./MessagesTab";

/**
 * Messages Page - Independent page for Messages tab
 * This page mounts the MessagesTab component independently
 * and handles its own routing and data management
 */
export default function MessagesPage() {
  return (
    <div className="min-h-screen">
      <MessagesTab />
    </div>
  );
}

