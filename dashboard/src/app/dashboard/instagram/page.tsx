"use client";

import { useState, useEffect } from 'react';
import { Camera, MessageSquare, Users, Sparkles, ArrowUpRight, Plus, HelpCircle } from 'lucide-react';
import Link from 'next/link';

export default function InstagramDashboardPage() {
  const [stats, setStats] = useState({
    totalConversations: 0,
    totalMessages: 0,
    activeLeads: 0,
    humanTakeovers: 0
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-pink-100 text-pink-700 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <Camera className="w-3.5 h-3.5" /> Instagram Suite
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Instagram Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Overview of your Instagram DMs, AI receptionist activity, and lead performance.</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/instagram/knowledge"
            className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs"
          >
            <Sparkles className="w-4 h-4 text-pink-600" /> Add Instagram FAQ
          </Link>
          <Link
            href="/dashboard/instagram/conversations"
            className="bg-gradient-to-r from-pink-600 to-purple-600 text-white hover:from-pink-700 hover:to-purple-700 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-md shadow-pink-600/20"
          >
            <MessageSquare className="w-4 h-4" /> View Instagram DMs
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total DMs</span>
            <div className="p-2 bg-pink-50 rounded-xl text-pink-600">
              <MessageSquare className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{stats.totalConversations}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Instagram DM threads</p>
        </div>

        <div className="glass-card bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Messages Today</span>
            <div className="p-2 bg-purple-50 rounded-xl text-purple-600">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{stats.totalMessages}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Inbound & AI replies</p>
        </div>

        <div className="glass-card bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Leads</span>
            <div className="p-2 bg-rose-50 rounded-xl text-rose-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{stats.activeLeads}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Instagram user profiles</p>
        </div>

        <div className="glass-card bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Human Takeovers</span>
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{stats.humanTakeovers}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Chats in manual mode</p>
        </div>
      </div>

      {/* Main Banner */}
      <div className="glass-card bg-gradient-to-br from-pink-950 via-purple-950 to-slate-950 text-white rounded-2xl p-8 shadow-xl border border-pink-500/30 relative overflow-hidden">
        <div className="max-w-xl">
          <span className="bg-pink-500/20 text-pink-300 border border-pink-500/30 text-xs font-semibold px-3 py-1 rounded-full inline-block mb-3">
            📸 Dedicated Instagram AI Suite
          </span>
          <h2 className="text-2xl font-bold text-white mb-2">Instagram AI Receptionist Ready</h2>
          <p className="text-slate-300 text-sm leading-relaxed mb-6">
            Build and train your Instagram AI receptionist independently. Upload Instagram FAQs, set custom behavior rules, and manage DMs without affecting WhatsApp.
          </p>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/instagram/settings"
              className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white px-5 py-2.5 rounded-xl font-semibold text-xs transition-all shadow-lg shadow-pink-600/30"
            >
              Configure Instagram Profile
            </Link>
            <Link
              href="/dashboard/instagram/knowledge"
              className="bg-white/10 hover:bg-white/20 text-white px-5 py-2.5 rounded-xl font-semibold text-xs transition-all border border-white/20"
            >
              Add Instagram Knowledge
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
