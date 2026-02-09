"use client";

import React from "react";
import { LiveTab } from "./LiveTab";

/**
 * Live Page - Independent page for Live tab
 * This page mounts the LiveTab component independently
 * and handles its own routing and data management
 * LiveTab uses useLiveData hook internally for data fetching
 */
export default function LivePage() {
  return (
    <div className="min-h-screen">
      <LiveTab />
    </div>
  );
}

