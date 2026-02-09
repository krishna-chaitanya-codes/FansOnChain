"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/lib/api/services";
import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import Link from "next/link";

function KycCompleteContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState("checking");
  const [kycStatus, setKycStatus] = useState(null);
  const [error, setError] = useState(null);
  const [reference, setReference] = useState(null);

  useEffect(() => {
    const checkKycStatus = async () => {
      try {
        // Get reference from URL params or sessionStorage
        const refFromUrl = searchParams?.get("reference");
        const refFromSession = sessionStorage.getItem("kyc_reference");
        const ref = refFromUrl || refFromSession;

        if (!ref) {
          setError("No KYC reference found. Please start the KYC process again.");
          setStatus("error");
          return;
        }

        setReference(ref);

        // Check status from backend
        const statusResponse = await api.getKycStatus(ref);

        setKycStatus(statusResponse);

        // Map status to UI state
        if (statusResponse.status === "verified") {
          setStatus("verified");
          // Clear reference from session
          sessionStorage.removeItem("kyc_reference");
          // Redirect to login after 3 seconds
          setTimeout(() => {
            router.push("/login?kyc=verified");
          }, 3000);
        } else if (statusResponse.status === "rejected") {
          setStatus("rejected");
        } else if (statusResponse.status === "pending") {
          setStatus("pending");
          // Poll for status updates if pending
          pollKycStatus(ref);
        } else if (statusResponse.status === "timeout" || statusResponse.status === "cancelled") {
          setStatus("timeout");
        } else {
          setStatus("unknown");
        }
      } catch (error) {
        console.error("Error checking KYC status:", error);
        setError(error.message || "Failed to check KYC status");
        setStatus("error");
      }
    };

    checkKycStatus();
  }, [searchParams, router]);

  const pollKycStatus = async (ref) => {
    // Poll every 5 seconds for up to 2 minutes
    let attempts = 0;
    const maxAttempts = 24; // 24 * 5 seconds = 2 minutes

    const pollInterval = setInterval(async () => {
      attempts++;
      try {
        const statusResponse = await api.getKycStatus(ref);
        setKycStatus(statusResponse);

        if (statusResponse.status === "verified") {
          clearInterval(pollInterval);
          setStatus("verified");
          sessionStorage.removeItem("kyc_reference");
          setTimeout(() => {
            router.push("/login?kyc=verified");
          }, 3000);
        } else if (statusResponse.status === "rejected") {
          clearInterval(pollInterval);
          setStatus("rejected");
        } else if (statusResponse.status === "timeout" || statusResponse.status === "cancelled") {
          clearInterval(pollInterval);
          setStatus("timeout");
        }

        if (attempts >= maxAttempts) {
          clearInterval(pollInterval);
          // Keep as pending but stop polling
        }
      } catch (error) {
        console.error("Error polling KYC status:", error);
        if (attempts >= maxAttempts) {
          clearInterval(pollInterval);
        }
      }
    }, 5000);

    // Cleanup on unmount
    return () => clearInterval(pollInterval);
  };

  const renderStatus = () => {
    switch (status) {
      case "checking":
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center space-y-6 py-12"
          >
            <Loader2 className="h-16 w-16 text-purple-500 animate-spin" />
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">Checking KYC Status</h2>
              <p className="text-gray-400">Please wait while we verify your KYC status...</p>
            </div>
          </motion.div>
        );

      case "verified":
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center space-y-6 py-12"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center"
            >
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </motion.div>
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">KYC Verification Successful!</h2>
              <p className="text-gray-400">
                Your identity has been verified. You can now log in to your account.
              </p>
              <p className="text-sm text-gray-500 mt-4">
                Redirecting to login page...
              </p>
            </div>
            <Button
              onClick={() => router.push("/login?kyc=verified")}
              className="mt-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500"
            >
              Go to Login
            </Button>
          </motion.div>
        );

      case "rejected":
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center space-y-6 py-12"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center"
            >
              <XCircle className="h-12 w-12 text-red-500" />
            </motion.div>
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">KYC Verification Rejected</h2>
              <p className="text-gray-400">
                {kycStatus?.declined_reason ||
                  "Your KYC verification was rejected. Please try again with valid documents."}
              </p>
              {kycStatus?.declined_codes && (
                <p className="text-sm text-gray-500 mt-2">
                  Error codes: {Array.isArray(kycStatus.declined_codes) 
                    ? kycStatus.declined_codes.join(", ")
                    : kycStatus.declined_codes}
                </p>
              )}
            </div>
            <div className="flex gap-4 mt-4">
              <Button
                onClick={() => router.push("/sign-up?role=creator")}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500"
              >
                Try Again
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/")}
                className="border-white/20 text-white hover:bg-white/10"
              >
                Go Home
              </Button>
            </div>
          </motion.div>
        );

      case "pending":
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center space-y-6 py-12"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-20 h-20 rounded-full border-4 border-purple-500 border-t-transparent"
            />
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">KYC Verification Pending</h2>
              <p className="text-gray-400">
                Your KYC verification is being reviewed. This may take a few minutes.
              </p>
              <p className="text-sm text-gray-500 mt-4">
                We'll automatically update you when the status changes...
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push("/")}
              className="mt-4 border-white/20 text-white hover:bg-white/10"
            >
              Go Home
            </Button>
          </motion.div>
        );

      case "timeout":
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center space-y-6 py-12"
          >
            <Clock className="h-16 w-16 text-yellow-500" />
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">KYC Verification Timeout</h2>
              <p className="text-gray-400">
                The KYC verification process timed out. Please try again.
              </p>
            </div>
            <div className="flex gap-4 mt-4">
              <Button
                onClick={() => router.push("/sign-up?role=creator")}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500"
              >
                Try Again
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/")}
                className="border-white/20 text-white hover:bg-white/10"
              >
                Go Home
              </Button>
            </div>
          </motion.div>
        );

      case "error":
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center space-y-6 py-12"
          >
            <XCircle className="h-16 w-16 text-red-500" />
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">Error</h2>
              <p className="text-gray-400">{error || "An error occurred while checking KYC status"}</p>
            </div>
            <div className="flex gap-4 mt-4">
              <Button
                onClick={() => router.push("/sign-up?role=creator")}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500"
              >
                Try Again
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/")}
                className="border-white/20 text-white hover:bg-white/10"
              >
                Go Home
              </Button>
            </div>
          </motion.div>
        );

      default:
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center space-y-6 py-12"
          >
            <Clock className="h-16 w-16 text-gray-500" />
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">Unknown Status</h2>
              <p className="text-gray-400">
                Unable to determine KYC status. Please contact support.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push("/")}
              className="mt-4 border-white/20 text-white hover:bg-white/10"
            >
              Go Home
            </Button>
          </motion.div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-8">
          {renderStatus()}
        </div>
      </div>
    </div>
  );
}

export default function KycCompletePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 flex items-center justify-center">
          <Loader2 className="h-8 w-8 text-purple-500 animate-spin" />
        </div>
      }
    >
      <KycCompleteContent />
    </Suspense>
  );
}

