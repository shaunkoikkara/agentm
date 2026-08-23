"use client";

import { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { Send, Loader2, Camera, User } from 'lucide-react';

export default function InstagramConversationsPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [convDetails, setConvDetails] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchMessages(selectedId);
      const interval = setInterval(() => fetchMessages(selectedId), 5000);
      return () => clearInterval(interval);
    }
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const responseData = await api.getConversations();
      const items = responseData.data || responseData;
      const igItems = Array.isArray(items) ? items.filter((item: any) => item.channel === 'instagram') : [];
      setConversations(igItems);
      setIsLoading(false);
    } catch (error) {
      console.error(error);
      setIsLoading(false);
    }
  };

  const fetchMessages = async (id: string) => {
    try {
      const data = await api.getConversation(id);
      setConvDetails(data.conversation || data);
      setMessages(data.messages || []);
    } catch (error) {
      console.error(error);
    }
  };

  const handleTakeoverToggle = async () => {
    if (!selectedId || !convDetails) return;
    try {
      if (convDetails.is_human_takeover) {
        await api.releaseConversation(selectedId);
      } else {
        await api.takeoverConversation(selectedId);
      }
      fetchMessages(selectedId);
      fetchConversations();
    } catch (error) {
      console.error(error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedId || isSending) return;

    setIsSending(true);
    try {
      await api.sendMessage(selectedId, replyText.trim());
      setReplyText('');
      fetchMessages(selectedId);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSending(false);
    }
  };

  const formatTime = (ts: string) => {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getAvatarDetails = (name?: string, number?: string) => {
    const text = name && name !== 'Unknown' ? name : number || '?';
    let initials = 'IG';
    if (name && name !== 'Unknown') {
      const parts = name.trim().split(' ');
      if (parts.length >= 2) {
        initials = (parts[0][0] + parts[1][0]).toUpperCase();
      } else if (parts[0]) {
        initials = parts[0].substring(0, 2).toUpperCase();
      }
    }
    return { initials, bgGradient: 'from-pink-500 via-rose-500 to-purple-600' };
  };

  return (
    <div className="h-[calc(100vh-6rem)] md:h-[calc(100vh-6rem)] flex gap-4 animate-in fade-in duration-500">
      {/* Left Sidebar (Instagram Inbox List) */}
      <div className={`w-full md:w-1/3 glass-card rounded-2xl flex flex-col overflow-hidden border-slate-200/80 shadow-sm bg-white ${
        selectedId ? 'hidden md:flex' : 'flex'
      }`}>
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <Camera className="w-4 h-4 text-pink-600" /> Instagram Conversations
          </h2>
          <span className="text-xs bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full font-semibold">
            {conversations.length} Threads
          </span>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {isLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-pink-600" /></div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm font-medium">No Instagram DMs found</div>
          ) : (
            conversations.map((c) => {
              const avatar = getAvatarDetails(c.contact_name, c.whatsapp_number);
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`p-4 cursor-pointer transition-all flex items-center gap-3.5 ${
                    selectedId === c.id 
                      ? 'bg-pink-50/80 border-l-4 border-l-pink-600' 
                      : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-tr ${avatar.bgGradient} text-white flex items-center justify-center font-bold text-xs shadow-xs flex-shrink-0`}>
                    {avatar.initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-slate-900 truncate pr-2 text-sm">{c.contact_name || c.whatsapp_number}</span>
                      <span className="text-[11px] text-slate-400 font-medium flex-shrink-0">
                        {c.updated_at ? formatTime(c.updated_at) : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`w-2 h-2 rounded-full ${c.is_human_takeover ? 'bg-amber-500' : 'bg-pink-500'}`} />
                      <span className="text-xs text-slate-500 font-medium capitalize">{c.is_human_takeover ? 'Human Mode' : 'AI Mode'}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Chat Area */}
      <div className={`flex-1 glass-card rounded-2xl flex flex-col overflow-hidden border-slate-200/80 shadow-sm bg-white ${
        !selectedId ? 'hidden md:flex' : 'flex'
      }`}>
        {selectedId ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setSelectedId(null)}
                  className="md:hidden text-slate-500 hover:text-slate-700 text-sm font-semibold p-1"
                >
                  ← Back
                </button>
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-pink-500 via-rose-500 to-purple-600 text-white flex items-center justify-center font-bold text-xs">
                  {getAvatarDetails(convDetails?.contact_name, convDetails?.whatsapp_number).initials}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{convDetails?.contact_name || convDetails?.whatsapp_number}</h3>
                  <p className="text-xs text-slate-500 font-medium">📸 Instagram DM Thread</p>
                </div>
              </div>

              <button
                onClick={handleTakeoverToggle}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  convDetails?.is_human_takeover
                    ? 'bg-amber-500 text-white shadow-xs hover:bg-amber-600'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {convDetails?.is_human_takeover ? 'Human Takeover Active' : 'Switch to Human Mode'}
              </button>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/30">
              {messages.map((m) => {
                const isInbound = m.direction === 'inbound';
                return (
                  <div key={m.id} className={`flex gap-2.5 ${isInbound ? 'justify-start' : 'justify-end'}`}>
                    {isInbound && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-pink-500 to-purple-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-1">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <div className={`max-w-[75%] rounded-2xl p-3.5 shadow-xs text-sm ${
                      isInbound 
                        ? 'bg-white border border-slate-200/80 text-slate-900 rounded-tl-xs' 
                        : 'bg-gradient-to-r from-pink-600 to-purple-600 text-white rounded-tr-xs'
                    }`}>
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                      <span className={`text-[10px] block mt-1 text-right ${isInbound ? 'text-slate-400' : 'text-pink-100'}`}>
                        {formatTime(m.created_at)}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-100 bg-white flex gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={convDetails?.is_human_takeover ? "Type your human reply..." : "AI is automatically replying..."}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-500/20 transition-all placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={isSending || !replyText.trim()}
                className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white px-5 py-2.5 rounded-xl font-semibold transition-all flex items-center justify-center disabled:opacity-50 text-sm shadow-xs"
              >
                {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
            <Camera className="w-12 h-12 mb-3 text-pink-300 stroke-[1.5]" />
            <p className="font-semibold text-slate-600">Select an Instagram DM thread</p>
            <p className="text-xs text-slate-400 mt-1 font-medium">View messages or manage human takeover mode.</p>
          </div>
        )}
      </div>
    </div>
  );
}
