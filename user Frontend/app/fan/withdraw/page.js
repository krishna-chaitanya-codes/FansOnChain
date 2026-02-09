"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  CreditCard,
  DollarSign,
  Info,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";

export default function FanWalletPage() {
  const router = useRouter();

  const wallet = {
    balance: 186.45,
    pending: 24.0,
    rewards: 4820,
    totalTopUps: 1240.75,
  };

  const history = [
    {
      type: "Top-up",
      amount: 120.0,
      date: "2024-11-22",
      method: "Visa ending 2045",
      status: "completed",
    },
    {
      type: "Tip",
      amount: -35.0,
      date: "2024-11-19",
      method: "Sarah Chen Live",
      status: "completed",
    },
    {
      type: "Unlock",
      amount: -18.5,
      date: "2024-11-14",
      method: "Exclusive drop",
      status: "completed",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/30 to-slate-900 text-white flex flex-col">
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-10 flex-1">
        <header className="flex items-center justify-between border-b border-white/10 pb-4 mb-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              onClick={() => router.push("/fan/dashboard")}
              className="text-white hover:bg-white/10 rounded-full p-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-semibold">Fan Wallet</h1>
              <p className="text-sm text-gray-400">
                Manage top-ups, rewards, and creator support activity.
              </p>
            </div>
          </div>
          <div className="bg-blue-500/20 border border-blue-400/40 text-blue-200 text-sm px-4 py-2 rounded-full">
            Rewards: {wallet.rewards.toLocaleString()} pts
          </div>
        </header>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="grid md:grid-cols-3 gap-6">
              <SummaryCard
                label="Current Balance"
                value={`$${wallet.balance.toFixed(2)}`}
                description="Ready for tips, unlocks, and live events"
                accent="from-green-500 to-emerald-500"
              />
              <SummaryCard
                label="Pending Holds"
                value={`$${wallet.pending.toFixed(2)}`}
                description="Clearing from recent unlocks"
                accent="from-yellow-400 to-orange-400"
              />
              <SummaryCard
                label="Total Top-ups"
                value={`$${wallet.totalTopUps.toFixed(2)}`}
                description="All time support"
                accent="from-purple-500 to-pink-500"
              />
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-lg space-y-5">
              <h2 className="text-xl font-semibold text-white mb-2">
                Add Funds
              </h2>
              <p className="text-sm text-gray-400 mb-4">
                Fuel your fan experiences with a quick top-up.
              </p>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-300">
                    Amount (USD)
                  </label>
                  <Input
                    type="number"
                    placeholder="$50.00"
                    className="bg-black/20 border border-white/20 text-white mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-300">
                    Payment Method
                  </label>
                  <Select>
                    <SelectTrigger className="bg-black/20 border border-white/20 text-white mt-1">
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 text-white">
                      <SelectItem value="card">Visa ending 2045</SelectItem>
                      <SelectItem value="apple">Apple Pay</SelectItem>
                      <SelectItem value="google">Google Pay</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-300">
                  Add a new card
                </label>
                <Input
                  placeholder="Card number"
                  className="bg-black/20 border border-white/20 text-white mt-1"
                />
              </div>

              <Button className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium w-full py-6 rounded-xl hover:scale-[1.02] transition-all">
                <CreditCard className="w-5 h-5 mr-2" /> Add Funds
              </Button>

              <p className="text-sm text-gray-400 mt-2 flex items-center gap-2">
                <Info className="w-4 h-4 text-purple-300" />
                Instant top-ups for verified fan accounts. Earn rewards on every $10 spent.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-lg">
              <h2 className="text-lg font-semibold text-white mb-4">
                Activity
              </h2>
              <p className="text-sm text-gray-400 mb-4">
                Recent top-ups, tips, and unlocks.
              </p>

              <div className="space-y-4">
                {history.map((item, index) => (
                  <motion.div
                    key={index}
                    whileHover={{ scale: 1.02 }}
                    className="flex justify-between items-center bg-white/5 border border-white/10 rounded-xl p-4 transition-all"
                  >
                    <div>
                      <p className="font-medium text-white flex items-center gap-2">
                        {item.type}
                        <span className="text-xs text-gray-400">{item.date}</span>
                      </p>
                      <p className="text-xs text-gray-400">{item.method}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-sm font-semibold ${
                          item.amount > 0 ? "text-green-400" : "text-pink-300"
                        }`}
                      >
                        {item.amount > 0 ? "+" : ""}
                        ${Math.abs(item.amount).toFixed(2)}
                      </span>
                      <span className="text-xs text-purple-200 bg-purple-500/10 border border-purple-500/20 px-2 py-1 rounded-full capitalize">
                        {item.status}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-lg">
              <h3 className="text-lg font-semibold text-white mb-3">
                Reward Boosts
              </h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li>• Earn double points on live event tips</li>
                <li>• Unlock bonus gifts every $100 spent</li>
                <li>• Invite friends and get $5 credits</li>
              </ul>
              <Button className="mt-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white w-full">
                <Sparkles className="w-4 h-4 mr-2" />
                View Reward Center
              </Button>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-lg">
              <h3 className="text-lg font-semibold text-white mb-3">
                Need Support?
              </h3>
              <p className="text-sm text-gray-300 mb-4">
                Questions about payments or reward tiers? We’re here to help.
              </p>
              <Button
                variant="outline"
                className="border-pink-500/40 text-pink-300 hover:bg-pink-500/10 w-full"
              >
                Contact Support
              </Button>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-lg">
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                Smart Auto-Top Up
                <ArrowUpRight className="w-4 h-4 text-purple-300" />
              </h3>
              <p className="text-sm text-gray-300">
                Enable auto top-ups when balance drops below $20. Never miss out on drops or live interactions.
              </p>
              <Button className="mt-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white w-full">
                <Wallet className="w-4 h-4 mr-2" />
                Enable Auto-Top Up
              </Button>
            </div>
          </div>
        </div>
      </div>

      <SiteFooter isLoggedIn={true} />
    </div>
  );
}

function SummaryCard({ label, value, description, accent }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-lg">
      <h3 className="text-gray-400 text-sm">{label}</h3>
      <div className="flex items-center mt-2 text-2xl font-semibold text-white">
        <div
          className={`w-10 h-10 mr-3 rounded-lg bg-gradient-to-br ${accent} flex items-center justify-center`}
        >
          <DollarSign className="w-5 h-5 text-white" />
        </div>
        {value}
      </div>
      <p className="text-xs text-gray-400 mt-1">{description}</p>
    </div>
  );
}


