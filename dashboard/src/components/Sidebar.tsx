"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { LayoutDashboard, BookOpen, MessageSquare, Settings, Camera, Sparkles, LogOut } from 'lucide-react';

const whatsappNavItems = [
  { href: '/dashboard', label: 'WhatsApp Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/knowledge', label: 'WhatsApp Knowledgebase', icon: BookOpen },
  { href: '/dashboard/conversations', label: 'WhatsApp Conversations', icon: MessageSquare },
  { href: '/dashboard/settings', label: 'WhatsApp Settings', icon: Settings },
];

const instagramNavItems = [
  { href: '/dashboard/instagram', label: 'Instagram Dashboard', icon: Camera },
  { href: '/dashboard/instagram/knowledge', label: 'Instagram Knowledgebase', icon: Sparkles },
  { href: '/dashboard/instagram/conversations', label: 'Instagram Conversations', icon: MessageSquare },
  { href: '/dashboard/instagram/settings', label: 'Instagram Settings', icon: Settings },
];

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const { logout } = useAuth();

  return (
    <div className="flex flex-col w-64 bg-white border-r border-slate-200/80 h-full transition-all duration-300 shadow-sm">
      <div className="flex items-center gap-3 px-6 py-6 border-b border-slate-100">
        <img src="/brand-logo.png" alt="BusDesk Logo" className="w-8 h-8 object-contain" />
        <span className="font-bold text-lg tracking-tight">
          <span className="text-blue-700 font-extrabold">Bus</span>
          <span className="text-emerald-600 font-bold">Desk</span>
        </span>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-6 overflow-y-auto">
        {/* WHATSAPP SUITE */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-emerald-700 uppercase flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> WhatsApp
            </span>
          </div>
          <div className="space-y-1">
            {whatsappNavItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => onClose && onClose()}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* INSTAGRAM SUITE */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-pink-700 uppercase flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-pink-500" /> Instagram
            </span>
          </div>
          <div className="space-y-1">
            {instagramNavItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => onClose && onClose()}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-pink-50 text-pink-700 border border-pink-200/80 shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-pink-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="p-4 border-t border-slate-100">
        <button
          onClick={() => {
            if (onClose) onClose();
            logout();
          }}
          className="flex items-center gap-3 w-full px-4 py-2.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors duration-200 text-xs font-semibold"
        >
          <LogOut className="w-4 h-4 text-slate-400" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
