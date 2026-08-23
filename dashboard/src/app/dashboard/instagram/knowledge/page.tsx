"use client";

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Plus, Trash2, Edit2, Loader2, Sparkles, HelpCircle } from 'lucide-react';

export default function InstagramKnowledgePage() {
  const [items, setItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState({
    type: 'faq',
    title: '',
    content: '',
    sort_order: 0,
    channel: 'instagram'
  });

  useEffect(() => {
    fetchKnowledge();
  }, []);

  const fetchKnowledge = async () => {
    try {
      const data = await api.getKnowledge('instagram');
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (item?: any) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        type: item.type || 'faq',
        title: item.title || '',
        content: item.content || '',
        sort_order: item.sort_order || 0,
        channel: 'instagram'
      });
    } else {
      setEditingItem(null);
      setFormData({ type: 'faq', title: '', content: '', sort_order: 0, channel: 'instagram' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await api.updateKnowledge(editingItem.id, formData);
      } else {
        await api.createKnowledge({ ...formData, channel: 'instagram' });
      }
      setIsModalOpen(false);
      fetchKnowledge();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this Instagram FAQ?')) return;
    try {
      await api.deleteKnowledge(id);
      fetchKnowledge();
    } catch (error) {
      console.error(error);
    }
  };

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-pink-600" /></div>;

  return (
    <div className="max-w-5xl animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-pink-100 text-pink-700 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Instagram Knowledgebase
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Instagram Knowledgebase</h1>
          <p className="text-slate-500 text-sm mt-1">
            Train your Instagram AI Receptionist with Instagram-specific FAQs, service rules, and pricing.
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white px-5 py-2.5 rounded-xl font-semibold shadow-md shadow-pink-600/20 flex items-center gap-2 transition-all text-sm shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Instagram FAQ
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.length === 0 ? (
          <div className="col-span-2 glass-card bg-white p-12 rounded-2xl text-center border border-slate-200/80">
            <HelpCircle className="w-12 h-12 text-pink-300 mx-auto mb-3 stroke-[1.5]" />
            <p className="font-semibold text-slate-700">No Instagram FAQs created yet</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Add FAQs, pricing, or service rules specifically for customers DMing you on Instagram.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="glass-card bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-pink-300 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-pink-600 bg-pink-50 px-2.5 py-1 rounded-lg">
                    {item.type}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenModal(item)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <h3 className="font-bold text-slate-900 text-base mb-2">{item.title}</h3>
                <p className="text-slate-600 text-sm whitespace-pre-wrap leading-relaxed">{item.content}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-100">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              {editingItem ? 'Edit Instagram FAQ' : 'New Instagram FAQ'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Category Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-pink-500"
                >
                  <option value="faq">FAQ</option>
                  <option value="pricing">Pricing & Packages</option>
                  <option value="hours">Hours & Location</option>
                  <option value="policy">Policy / Terms</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Question / Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Do you accept Instagram DM bookings?"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-pink-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Answer / AI Instructions</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Provide the exact answer or response rule for the AI..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-pink-500 h-28 resize-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-gradient-to-r from-pink-600 to-purple-600 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-md shadow-pink-600/20"
                >
                  Save FAQ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
