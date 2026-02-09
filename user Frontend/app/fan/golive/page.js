"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlarmClock,
  ArrowLeft,
  Calendar,
  Clock,
  Heart,
  PlayCircle,
  Radio,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";

export default function FanLiveLoungePage() {
  const router = useRouter();
  const [reminderTitle, setReminderTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [creator, setCreator] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notifyFriends, setNotifyFriends] = useState(true);

  const handleSaveReminder = () => {
    toast.success("⏰ Live reminder saved! We’ll keep you posted.");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/30 to-slate-900 text-white flex flex-col">
      <header className="flex items-center justify-between px-4 sm:px-6 lg:px-12 py-6 border-b border-white/10 backdrop-blur-md">
        <div className="flex items-center gap-5">
          <Button
            onClick={() => router.push("/fan/dashboard")}
            variant="ghost"
            className="flex items-center justify-center text-white hover:bg-white/10 p-2 rounded-full"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>

          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-pink-500 to-purple-500 p-3 rounded-2xl shadow-lg">
              <Radio className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-white">Live Lounge</h1>
              <p className="text-sm text-gray-400">
                Organize reminders and share the hype with fellow fans.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-700/50 to-pink-700/50 border border-white/10 rounded-full px-5 py-2 shadow-md flex items-center gap-2">
          <Users className="w-4 h-4 text-pink-300" />
          <span className="text-sm text-white font-medium">Friends joining: 4</span>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-12 py-10 grid lg:grid-cols-3 gap-8 flex-1">
        <div className="lg:col-span-2 bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-lg">
          <h2 className="text-xl font-semibold mb-6">Set Live Reminder</h2>

          <Label className="text-sm font-medium">Event Title *</Label>
          <Input
            placeholder="Creator drop, behind-the-scenes, or live Q&A..."
            value={reminderTitle}
            onChange={(e) => setReminderTitle(e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 mt-1 mb-5"
          />

          <Label className="text-sm font-medium">Creator</Label>
          <Input
            placeholder="Who are you tuning in for?"
            value={creator}
            onChange={(e) => setCreator(e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 mt-1 mb-5"
          />

          <Label className="text-sm font-medium">Notes</Label>
          <Textarea
            placeholder="Anything special to bring up or share with the community?"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 mt-1 mb-5"
          />

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <Label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4" /> Date
              </Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-white/10 border-white/20 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4" /> Time
              </Label>
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="bg-white/10 border-white/20 text-white mt-1"
              />
            </div>
          </div>

          <div className="flex items-center justify-between mt-6 bg-white/5 border border-white/10 p-4 rounded-xl">
            <div>
              <p className="text-sm font-medium text-white flex items-center gap-2">
                <Heart className="w-4 h-4 text-purple-400" />
                Notify Fan Circle
              </p>
              <p className="text-xs text-gray-400">
                Ping friends who might want to tune in, too.
              </p>
            </div>
            <Switch
              checked={notifyFriends}
              onCheckedChange={setNotifyFriends}
              className="data-[state=checked]:bg-purple-500"
            />
          </div>

          <Button
            onClick={handleSaveReminder}
            className="mt-8 w-full bg-gradient-to-r from-pink-500 to-purple-500 text-white font-semibold py-3 rounded-xl hover:scale-[1.02] transition-transform"
          >
            <AlarmClock className="w-4 h-4 mr-2" />
            Save Reminder
          </Button>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-purple-900/30 to-slate-800/30 border border-white/10 rounded-2xl p-5">
            <h3 className="text-lg font-semibold mb-3">Upcoming watchlist</h3>
            <div className="space-y-3 text-sm text-gray-300">
              <WatchItem
                title="Fans On Chain Tour"
                creator="Sarah Chen"
                time="Tonight • 7:00 PM"
              />
              <WatchItem
                title="Live Music Session"
                creator="Amelia Fox"
                time="Tomorrow • 8:30 PM"
              />
              <WatchItem
                title="Weekly Fitness Challenge"
                creator="Noah Patel"
                time="Fri • 6:00 PM"
              />
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <h3 className="text-lg font-semibold mb-3">Fan Tips</h3>
            <ul className="space-y-2 text-sm text-gray-300 list-disc pl-5">
              <li>Set reminders for creators in different time zones.</li>
              <li>Share live events with your fan circle to earn rewards.</li>
              <li>Keep notes handy for questions during Q&As.</li>
              <li>Arrive early to secure limited interactive spots.</li>
              <li>Use watch parties for synchronized streaming.</li>
            </ul>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <h3 className="text-lg font-semibold mb-3">Watch Party Essentials</h3>
            <ul className="text-sm text-gray-300 list-disc pl-5 space-y-1">
              <li>Stable internet connection</li>
              <li>Headphones for immersive audio</li>
              <li>Second screen for chat and reactions</li>
              <li>Snacks and hydration ready</li>
            </ul>
          </div>
        </div>
      </main>

      <SiteFooter isLoggedIn={true} />
    </div>
  );
}

function WatchItem({ title, creator, time }) {
  return (
    <div className="flex items-start gap-3 bg-white/5 border border-white/10 rounded-xl p-3">
      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/70 to-pink-500/70 flex items-center justify-center">
        <PlayCircle className="w-5 h-5 text-white" />
      </div>
      <div>
        <p className="text-sm text-white font-medium">{title}</p>
        <p className="text-xs text-gray-400">{creator}</p>
        <p className="text-xs text-purple-300 mt-1">{time}</p>
      </div>
    </div>
  );
}


