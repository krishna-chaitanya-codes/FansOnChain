"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, User, Users, Calendar, Clock, Loader2, ArrowRight, Percent, UserCheck, Crown, Sparkles } from "lucide-react";
import { api } from "@/lib/api/services";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import toast from "react-hot-toast";

export default function AgentsPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const [currentAgent, setCurrentAgent] = useState(null);
    const [allAgents, setAllAgents] = useState([]);
    const [error, setError] = useState(null);
    const [requesting, setRequesting] = useState({}); // Track which agent is being requested
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [selectedAgent, setSelectedAgent] = useState(null);
    const [proposedCommissionPercent, setProposedCommissionPercent] = useState("12");
    const [proposedLockPeriodMonths, setProposedLockPeriodMonths] = useState("6");

    // Fetch current agent function
    const fetchCurrentAgent = useCallback(async () => {
        try {
            setError(null);
            
            // Fetch current agent
            const currentAgentData = await api.getMyAgent().catch(() => null); // Returns null if no active contract
            setCurrentAgent(currentAgentData);
        } catch (err) {
            console.error('Error fetching agent data:', err);
            setError('Failed to load agent data. Please try again.');
        }
    }, []);

    // Fetch all agents function
    const fetchAgents = useCallback(async () => {
        try {
            const agents = await api.searchAgents();
            setAllAgents(agents || []);
        } catch (err) {
            console.error('Error fetching agents:', err);
            setAllAgents([]);
        }
    }, []);

    // Fetch current agent on mount
    useEffect(() => {
        fetchCurrentAgent();
    }, []);

    // Fetch all agents on mount
    useEffect(() => {
        fetchAgents();
    }, []);

    // Listen for refresh event from notification click
    useEffect(() => {
        const handleRefresh = () => {
            // Refetch both current agent and all agents
            fetchCurrentAgent();
            fetchAgents();
        };

        window.addEventListener('agents-data-refresh', handleRefresh);
        
        return () => {
            window.removeEventListener('agents-data-refresh', handleRefresh);
        };
    }, [fetchCurrentAgent, fetchAgents]);

    // Format date as "Month Day, Year" (e.g., "January 15, 2025")
    const formatDateMonthYear = (date) => {
        if (!date) return "N/A";
        try {
            const dateObj = date instanceof Date ? date : new Date(date);
            if (isNaN(dateObj.getTime())) return "N/A";
            return dateObj.toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
            });
        } catch {
            return "N/A";
        }
    };

    // Transform current agent data for display - Updated to match new API response format
    const currentEnrolledAgreement = useMemo(() => {
        if (!currentAgent) return null;
        
        // New API format: commissionPercent, lockPeriodMonths, validUntil are directly on the response
        const lockPeriodMonths = currentAgent.lockPeriodMonths || 0;
        const commissionPercent = parseFloat(currentAgent.commissionPercent || 0);
        
        // Use validUntil directly from backend
        let validUntilDate = null;
        if (currentAgent.validUntil) {
            try {
                validUntilDate = new Date(currentAgent.validUntil);
            } catch {
                validUntilDate = null;
            }
        }
        
        return {
            name: 'Agent Agreement', // Default name since planType is not in new format
            commission: commissionPercent,
            agreementPeriod: `${lockPeriodMonths} months`,
            agreementPeriodMonths: lockPeriodMonths,
            endDate: currentAgent.validUntil,
            validUntilDate: validUntilDate,
            status: currentAgent.status || 'active',
        };
    }, [currentAgent]);

    const currentAgentName = useMemo(() => {
        if (!currentAgent || !currentAgent.agent) return null;
        // New API format: agent object contains firstName, lastName, username, email
        const firstName = currentAgent.agent.firstName || '';
        const lastName = currentAgent.agent.lastName || '';
        const fullName = `${firstName} ${lastName}`.trim();
        // Fallback to username if name is not available
        return fullName || currentAgent.agent.username || 'Unknown Agent';
    }, [currentAgent]);

    // Handle opening request modal
    const handleOpenRequestModal = (agent) => {
        setSelectedAgent(agent);
        setProposedCommissionPercent("12");
        setProposedLockPeriodMonths("6");
        setShowRequestModal(true);
    };

    // Handle request to join agent
    const handleRequestAgent = async () => {
        if (!selectedAgent) return;

        // Use agent's user ID as agentIdentifier
        const agentIdentifier = selectedAgent.id;
        const commissionPercent = parseFloat(proposedCommissionPercent);
        const lockPeriodMonths = parseInt(proposedLockPeriodMonths);

        // Validation
        if (isNaN(commissionPercent) || commissionPercent <= 0 || commissionPercent > 100) {
            toast.error('Please enter a valid commission percentage (1-100)');
            return;
        }

        if (isNaN(lockPeriodMonths) || lockPeriodMonths <= 0) {
            toast.error('Please enter a valid lock period in months');
            return;
        }

        try {
            setRequesting(prev => ({ ...prev, [selectedAgent.id]: true }));
            await api.requestAgent(agentIdentifier, commissionPercent, lockPeriodMonths);
            setShowRequestModal(false);
            setSelectedAgent(null);
            // Optionally refresh data after successful request
            // You might want to refetch to show updated status
        } catch (err) {
            // Error is already handled by the API service with toast
            console.error('Error requesting agent:', err);
        } finally {
            setRequesting(prev => {
                const newState = { ...prev };
                delete newState[selectedAgent.id];
                return newState;
            });
        }
    };

    const filteredAgents = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();
        
        // Helper function to check if an agent is the current agent
        const isCurrentAgent = (agent) => {
            if (!currentAgent) return false;
            return currentAgent?.agentId === agent.id || 
                (currentAgent?.agent?.id === agent.id) ||
                (currentAgent?.agent?.referralCode && agent.referralCode && 
                 currentAgent.agent.referralCode === agent.referralCode);
        };
        
        // Filter agents based on search term
        let filtered = allAgents;
        if (search) {
            filtered = allAgents.filter((agent) => {
                const username = (agent.username || '').toLowerCase();
                const referralCode = (agent.referralCode || '').toLowerCase();
                
                return (
                    username.includes(search) ||
                    referralCode.includes(search)
                );
            });
        }
        
        // Sort: current agent first, then others
        return filtered.sort((a, b) => {
            const aIsCurrent = isCurrentAgent(a);
            const bIsCurrent = isCurrentAgent(b);
            
            if (aIsCurrent && !bIsCurrent) return -1;
            if (!aIsCurrent && bIsCurrent) return 1;
            return 0; // Keep original order for non-current agents
        });
    }, [searchTerm, allAgents, currentAgent]);

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        try {
            return new Date(dateString).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
            });
        } catch {
            return dateString;
        }
    };

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Card className="bg-white/5 backdrop-blur-xl border border-red-500/20">
                    <CardContent className="p-6 text-center">
                        <p className="text-red-400 mb-2">{error}</p>
                        <Button 
                            onClick={() => window.location.reload()} 
                            variant="outline"
                            className="mt-4"
                        >
                            Retry
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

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
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
                        <Users className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-3xl font-bold text-white">Agents</h2>
                        <p className="text-sm text-purple-200/70 mt-1">Find and connect with marketing agents</p>
                    </div>
            </div>
            </motion.div>

            {/* Current Agent Section - Top Section */}
            {currentAgent && currentAgentName ? (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                >
                    <Card className="relative overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-white/10 rounded-2xl shadow-xl hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-500 group">
                        {/* Animated background pattern */}
                        <div className="absolute inset-0 opacity-10">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
                            <div className="absolute bottom-0 left-0 w-64 h-64 bg-pink-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
                        </div>

                        {/* Shine effect on hover */}
                        <div className="absolute inset-0 overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-full shimmer-sweep opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        </div>

                        <CardContent className="p-6 relative z-10">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="relative">
                                    <div className="w-16 h-16 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 p-0.5 shadow-lg group-hover:scale-110 transition-transform duration-300">
                                    <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden">
                                        {(currentAgent.agent?.profileImage || currentAgent.profileImage) ? (
                                            <Image
                                                src={currentAgent.agent?.profileImage || currentAgent.profileImage}
                                                alt={currentAgentName}
                                                width={64}
                                                height={64}
                                                className="w-full h-full object-cover"
                                                unoptimized
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                                                <User className="h-8 w-8 text-white/70" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-slate-900 shadow-lg"></div>
                            </div>
                            <div>
                                    <div className="flex items-center gap-2">
                                        <Crown className="w-5 h-5 text-yellow-400" />
                                <h3 className="text-xl font-bold text-white">My Agent</h3>
                                    </div>
                                <p className="text-sm text-white/60">Currently assigned agent</p>
                            </div>
                        </div>
                        <div className="bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-purple-500/10 rounded-xl p-6 border border-purple-500/20 space-y-5">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                <div className="flex-1">
                                    <p className="text-white/70 text-xs mb-2 font-medium uppercase tracking-wide">Agent Name</p>
                                    <p className="text-white font-bold text-2xl">{currentAgentName}</p>
                                    {currentAgent?.agent?.username && (
                                        <p className="text-white/50 text-sm mt-1">@{currentAgent.agent.username}</p>
                                    )}
                                </div>
                                <div className="flex-1 sm:text-right">
                                    <p className="text-white/70 text-xs mb-2 font-medium uppercase tracking-wide">Commission</p>
                                    <div className="flex items-center gap-2 sm:justify-end">
                                        <p className="text-white font-bold text-2xl">{currentEnrolledAgreement?.commission || 0}%</p>
                                    </div>
                                    {currentEnrolledAgreement?.status && (
                                            <Badge className={`mt-2 text-xs font-semibold px-3 py-1 rounded-full ${
                                            currentEnrolledAgreement.status === 'active' 
                                                    ? 'bg-green-500/20 text-green-300 border border-green-400/50' 
                                                    : 'bg-yellow-500/20 text-yellow-300 border border-yellow-400/50'
                                        }`}>
                                            {currentEnrolledAgreement.status}
                                        </Badge>
                                    )}
                                </div>
                            </div>
                            
                            <div className="pt-4 border-t border-white/10">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                    <div className="flex-1">
                                        <p className="text-white/70 text-xs mb-2 font-medium uppercase tracking-wide flex items-center gap-2">
                                            <Clock className="h-4 w-4 text-purple-400" />
                                            Lock Period
                                        </p>
                                        <p className="text-white font-semibold text-lg">{currentEnrolledAgreement?.agreementPeriod || "N/A"}</p>
                                    </div>
                                    <div className="flex-1 sm:text-right">
                                        <p className="text-white/70 text-xs mb-2 font-medium uppercase tracking-wide flex items-center gap-2 sm:justify-end">
                                            <Calendar className="h-4 w-4 text-purple-400" />
                                            Valid Until
                                        </p>
                                        <p className="text-white font-semibold text-lg">
                                            {currentAgent?.validUntil 
                                                ? formatDateMonthYear(new Date(currentAgent.validUntil))
                                                : "N/A"}
                                        </p>
                                    </div>
                                </div>
                                {currentAgent?.createdAt && (
                                    <div className="mt-4 pt-4 border-t border-white/10">
                                        <p className="text-white/70 text-xs mb-1 font-medium uppercase tracking-wide">Contract Started</p>
                                        <p className="text-white/60 text-sm">{formatDate(currentAgent.createdAt)}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
                </motion.div>
            ) : (
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                >
                    <Card className="relative overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-dashed border-white/20 rounded-2xl">
                        <div className="absolute inset-0 opacity-10">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl" />
                            <div className="absolute bottom-0 left-0 w-64 h-64 bg-pink-500 rounded-full blur-3xl" />
                        </div>
                        <CardContent className="p-8 text-center relative z-10">
                            <Users className="w-16 h-16 text-white/30 mx-auto mb-4" />
                            <p className="text-white/60 text-lg font-semibold mb-2">You don't have an active agent contract yet.</p>
                            <p className="text-white/40 text-sm">Browse available agents below to request one.</p>
                    </CardContent>
                </Card>
                </motion.div>
            )}

            {/* Divider */}
            <div className="relative">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/10"></div>
                </div>
                <div className="relative flex justify-center">
                    <span className="px-4 text-white text-sm">All Agents</span>
                </div>
            </div>

            {/* Search All Agents Section */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="space-y-6"
            >
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                        <Search className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-white">Search All Agents</h3>
                        <p className="text-sm text-purple-200/70 mt-0.5">Search by username or referral code</p>
                    </div>
                </div>
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-purple-400" />
                <Input
                    placeholder="Search by username or referral code..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 w-full h-12 text-base pl-12 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-400 transition-all"
                />
                </div>

                {/* Agents List */}
                {filteredAgents.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5 }}
                        className="relative overflow-hidden bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border border-dashed border-white/20 rounded-2xl"
                    >
                        <div className="absolute inset-0 opacity-10">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl" />
                            <div className="absolute bottom-0 left-0 w-64 h-64 bg-pink-500 rounded-full blur-3xl" />
                        </div>
                        <CardContent className="p-12 text-center relative z-10">
                            <Search className="h-16 w-16 text-white/30 mx-auto mb-4" />
                            <p className="text-white text-lg font-semibold mb-2">
                                {searchTerm.trim() ? 'No agents found' : 'No agents available'}
                            </p>
                            <p className="text-white/60 text-sm">
                                {searchTerm.trim() 
                                    ? 'Try adjusting your search terms'
                                    : 'There are no agents available at the moment'}
                            </p>
                        </CardContent>
                    </motion.div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredAgents.map((agent, index) => {
                            // Transform API response to display format
                            const agentName = `${agent.firstName || ''} ${agent.lastName || ''}`.trim() || agent.username || 'Unknown Agent';
                            // Use referralCode for comparison to avoid false positives with duplicate names
                            const isCurrentAgent = currentAgent?.agentId === agent.id || 
                                (currentAgent?.agent?.id === agent.id) ||
                                (currentAgent?.agent?.referralCode && agent.referralCode && 
                                 currentAgent.agent.referralCode === agent.referralCode);
                            
                            return (
                                <motion.div
                                    key={agent.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05, duration: 0.4 }}
                                    className={`relative overflow-hidden rounded-2xl backdrop-blur-xl shadow-lg hover:shadow-2xl transition-all duration-500 group ${
                                        isCurrentAgent
                                            ? "bg-gradient-to-br from-white/5 via-purple-500/20 to-pink-500/20 border-2 border-purple-500/50 shadow-purple-500/20 ring-2 ring-purple-500/20"
                                            : "bg-gradient-to-br from-white/5 via-purple-500/10 to-pink-500/10 border border-white/10 hover:border-purple-400/40 hover:shadow-purple-500/20"
                                    }`}
                                >
                                    {/* Animated background pattern */}
                                    <div className="absolute inset-0 opacity-10">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
                                        <div className="absolute bottom-0 left-0 w-24 h-24 bg-pink-500 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
                                    </div>

                                    {/* Shine effect on hover */}
                                    <div className="absolute inset-0 overflow-hidden">
                                        <div className="absolute top-0 left-0 w-full h-full shimmer-sweep opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                    </div>
                                    <div className="p-6 relative z-10">
                                        <div className="flex items-start gap-4 mb-5">
                                            <div className="relative flex-shrink-0">
                                                <div className={`w-14 h-14 rounded-full p-0.5 transition-transform duration-300 group-hover:scale-110 ${
                                                    isCurrentAgent
                                                        ? "bg-gradient-to-r from-purple-500 to-pink-500 shadow-lg"
                                                        : "bg-white/10"
                                                }`}>
                                                    <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden">
                                                        {agent.profileImage ? (
                                                            <Image
                                                                src={getImageUrl(agent.profileImage)}
                                                                alt={agentName}
                                                                width={56}
                                                                height={56}
                                                                className="w-full h-full object-cover"
                                                                unoptimized
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                                                                <User className={`h-7 w-7 ${
                                                                    isCurrentAgent ? "text-white" : "text-white/70"
                                                                }`} />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                {isCurrentAgent && (
                                                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-slate-900 shadow-lg"></div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-bold text-white text-lg truncate mb-1">{agentName}</h3>
                                                {agent.username && (
                                                    <p className="text-white/50 text-sm truncate">@{agent.username}</p>
                                                )}
                                                {isCurrentAgent && (
                                                    <Badge className="text-xs bg-purple-500/20 text-purple-300 border border-purple-500/50 px-2 py-0.5 mt-1 font-semibold">
                                                        Current Agent
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                        
                                        <div className="space-y-3 pt-4 border-t border-white/10">
                                            {agent.referralCode && (
                                                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                                                    <div className="flex items-center gap-2">
                                                        <Sparkles className="h-4 w-4 text-purple-400" />
                                                        <span className="text-white/70 text-xs font-medium uppercase tracking-wide">Referral Code</span>
                                                    </div>
                                                    <span className="text-white font-bold text-sm font-mono">{agent.referralCode}</span>
                                                </div>
                                            )}
                                            
                                            {isCurrentAgent ? (
                                                <div className="mt-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                                                    <p className="text-green-300 text-xs text-center font-medium">You are currently working with this agent</p>
                                                </div>
                                            ) : !currentAgent && (
                                                <Button
                                                    onClick={() => handleOpenRequestModal(agent)}
                                                    disabled={requesting[agent.id]}
                                                    className="w-full mt-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all hover:scale-105 disabled:hover:scale-100"
                                                >
                                                    {requesting[agent.id] ? (
                                                        <>
                                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                            Requesting...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <UserCheck className="h-4 w-4 mr-2" />
                                                            Request to Join
                                                        </>
                                                    )}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </motion.div>

            {/* Request Agent Modal */}
            <Dialog open={showRequestModal} onOpenChange={setShowRequestModal}>
                <DialogContent className="bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 backdrop-blur-xl border border-white/20 text-white shadow-2xl rounded-3xl p-0 overflow-hidden max-w-md">
                    <DialogHeader className="px-6 pt-6 pb-4">
                        <DialogTitle className="text-2xl font-bold text-white flex items-center gap-2">
                            <User className="h-6 w-6 text-purple-400" />
                            Request to Join Agent
                        </DialogTitle>
                    </DialogHeader>
                    {selectedAgent && (
                        <div className="px-6 pb-6 space-y-6">
                            {/* Agent Info Section */}
                            <div className="flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-purple-500/10 border border-purple-500/20">
                                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 p-0.5 shrink-0">
                                    <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden">
                                        {selectedAgent.profileImage ? (
                                            <Image
                                                src={getImageUrl(selectedAgent.profileImage)}
                                                alt={selectedAgent.username || 'Agent'}
                                                width={64}
                                                height={64}
                                                className="w-full h-full object-cover"
                                                unoptimized
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                                                <User className="h-8 w-8 text-white/70" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-white font-bold text-lg truncate">
                                        {`${selectedAgent.firstName || ''} ${selectedAgent.lastName || ''}`.trim() || selectedAgent.username || 'Unknown Agent'}
                                    </p>
                                    {selectedAgent.username && (
                                        <p className="text-white/60 text-sm truncate">@{selectedAgent.username}</p>
                                    )}
                                    {selectedAgent.referralCode && (
                                        <p className="text-purple-300 text-xs font-mono mt-1">Code: {selectedAgent.referralCode}</p>
                                    )}
                                </div>
                            </div>

                            {/* Form Fields Section */}
                            <div className="space-y-5">
                                <div className="space-y-3">
                                    <Label htmlFor="commission" className="text-white font-semibold text-sm flex items-center gap-2">
                                        <Percent className="h-4 w-4 text-purple-400" />
                                        Proposed Commission Percentage (%)
                                    </Label>
                                    <Input
                                        id="commission"
                                        type="number"
                                        min="1"
                                        max="100"
                                        step="0.01"
                                        value={proposedCommissionPercent}
                                        onChange={(e) => setProposedCommissionPercent(e.target.value)}
                                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 h-12 rounded-xl px-4 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all"
                                        placeholder="e.g., 12"
                                    />
                                    <p className="text-xs text-white/50">Enter a percentage between 1% and 100%</p>
                                </div>

                                <div className="space-y-3">
                                    <Label htmlFor="lockPeriod" className="text-white font-semibold text-sm flex items-center gap-2">
                                        <Clock className="h-4 w-4 text-purple-400" />
                                        Proposed Lock Period (Months)
                                    </Label>
                                    <Input
                                        id="lockPeriod"
                                        type="number"
                                        min="1"
                                        value={proposedLockPeriodMonths}
                                        onChange={(e) => setProposedLockPeriodMonths(e.target.value)}
                                        className="bg-white/10 border-white/20 text-white placeholder:text-white/50 h-12 rounded-xl px-4 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all"
                                        placeholder="e.g., 6"
                                    />
                                    <p className="text-xs text-white/50">Minimum lock period is 1 month</p>
                                </div>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="px-6 pb-6 pt-4 border-t border-white/10 gap-3">
                        <Button
                            variant="outline"
                            onClick={() => setShowRequestModal(false)}
                            className="flex-1 bg-white/10 border-white/20 text-white hover:bg-white/20 h-12 rounded-xl font-semibold transition-all"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleRequestAgent}
                            disabled={requesting[selectedAgent?.id]}
                            className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white h-12 rounded-xl font-semibold shadow-lg shadow-purple-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            {requesting[selectedAgent?.id] ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Sending...
                                </>
                            ) : (
                                <>
                                    Send Request
                                    <ArrowRight className="h-4 w-4 ml-2" />
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

