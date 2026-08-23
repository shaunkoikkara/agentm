"use client";

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Save, Loader2, CheckCircle2, Camera, Sparkles } from 'lucide-react';

declare global {
  interface Window {
    fbAsyncInit: () => void;
    FB: any;
  }
}

export default function InstagramSettingsPage() {
  const [tenant, setTenant] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isConnectingMeta, setIsConnectingMeta] = useState(false);
  const [toast, setToast] = useState<{ show: boolean, message: string, type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });

  useEffect(() => {
    fetchTenant();
    loadFacebookSDK();
  }, []);

  const fetchTenant = async () => {
    try {
      const data = await api.getTenant();
      setTenant(data);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  const loadFacebookSDK = () => {
    if (document.getElementById('facebook-jssdk')) return;

    window.fbAsyncInit = function () {
      if (window.FB) {
        window.FB.init({
          appId: process.env.NEXT_PUBLIC_FACEBOOK_APP_ID || '28295769726675225',
          cookie: true,
          xfbml: true,
          version: 'v21.0'
        });
      }
    };

    const js = document.createElement('script');
    js.id = 'facebook-jssdk';
    js.src = 'https://connect.facebook.net/en_US/sdk.js';
    document.body.appendChild(js);
  };

  const launchInstagramOAuth = () => {
    setIsConnectingMeta(true);
    
    if (typeof window !== 'undefined' && window.FB) {
      window.FB.login((response: any) => {
        if (response.authResponse) {
          const token = response.authResponse.accessToken;
          handleOAuthResponse(token);
        } else {
          setIsConnectingMeta(false);
          showToast('Meta login canceled by user', 'error');
        }
      }, {
        config_id: process.env.NEXT_PUBLIC_FACEBOOK_CONFIG_ID || '1657735718644837',
        response_type: 'token,granted_scopes',
        scope: 'instagram_business_basic,instagram_business_manage_messages,instagram_business_manage_comments,pages_show_list,pages_read_engagement,pages_manage_metadata',
      });
    } else {
      setIsConnectingMeta(false);
      showToast('Facebook SDK not loaded yet. Please refresh the page.', 'error');
    }
  };

  const handleOAuthResponse = async (token: string) => {
    try {
      showToast('Exchanging token with Meta...');
      const result = await api.connectInstagram({ token });
      setTenant(result.tenant || tenant);
      showToast('Instagram Professional Account connected securely!');
    } catch (error: any) {
      showToast(error.message || 'Failed to complete Instagram onboarding', 'error');
    } finally {
      setIsConnectingMeta(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.updateTenant(tenant);
      showToast('Instagram settings saved successfully');
    } catch (error: any) {
      showToast(error.message || 'Failed to save settings', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-pink-600" /></div>;

  return (
    <div className="max-w-4xl animate-in fade-in duration-500 relative pb-12">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`fixed top-6 right-6 p-4 rounded-xl shadow-xl border flex items-center gap-3 animate-in slide-in-from-top-2 z-50 ${
          toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      )}

      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <span className="bg-pink-100 text-pink-700 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Camera className="w-3.5 h-3.5" /> Instagram Suite
          </span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Instagram Settings</h1>
        <p className="text-slate-500 text-sm mt-1">Configure your independent Instagram AI receptionist, brand profile, and Meta credentials.</p>
      </div>

      {/* Instagram Meta Connect Banner */}
      <div className="glass-card bg-gradient-to-br from-pink-950 via-purple-950 to-slate-950 text-white rounded-2xl p-6 mb-6 shadow-xl border border-pink-500/30 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Connect Instagram DMs with Meta</h2>
            <p className="text-slate-300 text-sm mt-1">
              Link your Instagram Business account to receive and answer Instagram DMs automatically.
            </p>
          </div>

          <button
            type="button"
            onClick={launchInstagramOAuth}
            disabled={isConnectingMeta}
            className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-pink-600/30 flex items-center gap-2 transition-all shrink-0 text-sm disabled:opacity-50"
          >
            {isConnectingMeta ? <Loader2 className="w-4 h-4 animate-spin text-yellow-300" /> : <Sparkles className="w-4 h-4 text-yellow-300" />}
            Connect Instagram DMs
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="glass-card bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Instagram Business Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Instagram Page Name / Handle</label>
              <input
                type="text"
                value={tenant?.instagram_business_name || tenant?.business_name || ''}
                onChange={(e) => setTenant({...tenant, instagram_business_name: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-500/20 transition-all placeholder:text-slate-400"
                placeholder="e.g. @smilecare_clinic"
              />
            </div>
          </div>
        </div>

        <div className="glass-card bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Instagram AI Receptionist Configuration</h2>
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Instagram Receptionist Name</label>
                <input
                  type="text"
                  value={tenant?.instagram_receptionist_name || 'Maya'}
                  onChange={(e) => setTenant({...tenant, instagram_receptionist_name: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-500/20 transition-all placeholder:text-slate-400"
                  placeholder="e.g. Maya"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Instagram Personality</label>
                <select
                  value={tenant?.instagram_personality || 'Friendly and casual'}
                  onChange={(e) => setTenant({...tenant, instagram_personality: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-500/20 transition-all"
                >
                  <option value="Friendly and casual">Friendly & Casual (Best for Instagram DMs)</option>
                  <option value="Enthusiastic and energetic">Enthusiastic & Energetic</option>
                  <option value="Professional, friendly, and helpful">Professional & Polite</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Instagram System Prompt</label>
              <textarea
                value={tenant?.instagram_system_prompt || ''}
                onChange={(e) => setTenant({...tenant, instagram_system_prompt: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-500/20 transition-all h-32 font-mono text-sm placeholder:text-slate-400"
                placeholder="Custom behavior rules specifically for Instagram DMs..."
              />
            </div>
          </div>
        </div>

        <div className="glass-card bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-1">Instagram Account Credentials</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Instagram Account ID</label>
              <input
                type="text"
                value={tenant?.instagram_account_id || ''}
                onChange={(e) => setTenant({...tenant, instagram_account_id: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 font-mono text-sm focus:outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-500/20 transition-all placeholder:text-slate-400"
                placeholder="e.g. 17841400012345678"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Instagram Access Token</label>
              <input
                type="password"
                value={tenant?.instagram_access_token || ''}
                onChange={(e) => setTenant({...tenant, instagram_access_token: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 font-mono text-sm focus:outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-500/20 transition-all placeholder:text-slate-400"
                placeholder="••••••••••••••••"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 sticky bottom-8">
          <button
            type="submit"
            disabled={isSaving}
            className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white px-8 py-3 rounded-xl font-semibold shadow-md shadow-pink-600/20 flex items-center gap-2 transition-all disabled:opacity-50 text-sm"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Instagram Settings
          </button>
        </div>
      </form>
    </div>
  );
}
