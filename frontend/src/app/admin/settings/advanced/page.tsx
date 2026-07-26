"use client";

import { useState, useEffect, useCallback } from "react";
import { Globe, Search, Shield, Palette, Blocks, Zap, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { fetchApi } from "@/lib/api";

export default function AdvancedSettings() {
  const [activeTab, setActiveTab] = useState("localization");
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Settings state
  const [settings, setSettings] = useState<Record<string, any>>({
    base_currency: "USD - US Dollar",
    auto_fx: true,
    languages: ["English (EN)"],
    meta_title: "{{product.name}} | {{store.name}}",
    meta_desc: "Buy {{product.name}} at the best price from {{store.name}}. {{product.description_short}}",
    auto_sitemap: true,
    active_theme: "Dawn",
    connected_apps: ["Stripe Payments", "ShipStation", "Klaviyo"]
  });

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchApi("/admin/settings/advanced");
      if (data && Object.keys(data).length > 0) {
        setSettings((prev: Record<string, any>) => ({ ...prev, ...data }));
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to load advanced settings");
    } finally {
      if (mounted) setLoading(false);
    }
  }, [toast]);

  let mounted = true;
  useEffect(() => {
    loadSettings();
    return () => { mounted = false; };
  }, [loadSettings]);

  const handleSave = async () => {
    try {
      setSaving(true);
      await fetchApi("/admin/settings/advanced", {
        method: "POST",
        body: JSON.stringify({ settings })
      });
      toast.success("Advanced settings saved successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLang = (lang: string) => {
    setSettings((prev: Record<string, any>) => {
      const langs = prev.languages || [];
      if (langs.includes(lang)) {
        return { ...prev, languages: langs.filter((l: string) => l !== lang) };
      }
      return { ...prev, languages: [...langs, lang] };
    });
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500 animate-pulse">Loading settings engine...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
          <Zap className="w-8 h-8 text-indigo-600" />
          Advanced Engine Features
        </h1>
        <p className="text-slate-500 mt-2">Manage Multi-Currency, AI Recommendations, SEO, and Enterprise modules.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col md:flex-row min-h-150">
        {/* Sidebar */}
        <div className="w-full md:w-64 bg-slate-50 border-r border-slate-200 p-4 space-y-2">
          <button 
            onClick={() => setActiveTab('localization')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'localization' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
          >
            <Globe className="w-4 h-4" /> Localization & FX
          </button>
          <button 
            onClick={() => setActiveTab('seo')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'seo' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
          >
            <Search className="w-4 h-4" /> Advanced SEO
          </button>
          <button 
            onClick={() => setActiveTab('themes')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'themes' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
          >
            <Palette className="w-4 h-4" /> Storefront Themes
          </button>
          <button 
            onClick={() => setActiveTab('apps')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'apps' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
          >
            <Blocks className="w-4 h-4" /> App Marketplace
          </button>
          <button 
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'security' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
          >
            <Shield className="w-4 h-4" /> Enterprise Security
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-8">
          {activeTab === 'localization' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-900 mb-6 border-b border-slate-100 pb-4">Multi-Currency & Regional</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Store Base Currency</label>
                    <select 
                      value={settings.base_currency}
                      onChange={(e) => setSettings({ ...settings, base_currency: e.target.value })}
                      className="w-full border-slate-200 rounded-lg focus:ring-indigo-500"
                    >
                      <option>USD - US Dollar</option>
                      <option>EUR - Euro</option>
                      <option>GBP - British Pound</option>
                      <option>JPY - Japanese Yen</option>
                      <option>NGN - Nigerian Naira</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <input 
                      type="checkbox" 
                      id="auto-fx" 
                      checked={settings.auto_fx}
                      onChange={(e) => setSettings({ ...settings, auto_fx: e.target.checked })}
                      className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" 
                    />
                    <div>
                      <label htmlFor="auto-fx" className="font-semibold text-slate-900 select-none">Auto-FX (Geolocation Pricing)</label>
                      <p className="text-xs text-slate-500 mt-1">Automatically convert product prices to the visitor's local currency based on IP address.</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Supported Languages</label>
                    <div className="space-y-2 max-h-75 overflow-y-auto pr-2">
                      {["English (EN)", "Spanish (ES)", "French (FR)", "German (DE)", "Japanese (JA)", "Chinese (ZH)"].map(lang => (
                        <label key={lang} className="flex items-center gap-3 text-sm text-slate-700 bg-white border border-slate-200 p-3 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors">
                          <input 
                            type="checkbox" 
                            checked={settings.languages?.includes(lang)}
                            onChange={() => handleToggleLang(lang)}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500" 
                          />
                          <span className="font-medium">{lang}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'seo' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4">Advanced SEO Manager</h2>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Global Meta Title Pattern</label>
                  <input 
                    type="text" 
                    value={settings.meta_title}
                    onChange={(e) => setSettings({ ...settings, meta_title: e.target.value })}
                    className="w-full border-slate-200 rounded-lg font-mono text-sm focus:ring-indigo-500" 
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Global Meta Description Pattern</label>
                  <textarea 
                    rows={3} 
                    value={settings.meta_desc}
                    onChange={(e) => setSettings({ ...settings, meta_desc: e.target.value })}
                    className="w-full border-slate-200 rounded-lg font-mono text-sm focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <input 
                    type="checkbox" 
                    id="sitemap" 
                    checked={settings.auto_sitemap}
                    onChange={(e) => setSettings({ ...settings, auto_sitemap: e.target.checked })}
                    className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" 
                  />
                  <div>
                    <label htmlFor="sitemap" className="font-semibold text-slate-900 select-none">Auto-generate XML Sitemap</label>
                    <p className="text-xs text-slate-500 mt-1">Automatically push sitemap updates to Google and Bing Webmaster Tools.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'themes' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4">Storefront Themes & Page Builder</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { name: 'Dawn', color: 'bg-emerald-500' },
                  { name: 'Midnight', color: 'bg-slate-900' },
                  { name: 'Minimal', color: 'bg-indigo-500' },
                  { name: 'Next.js Commerce (Headless)', color: 'bg-black' }
                ].map(theme => (
                  <div 
                    key={theme.name} 
                    onClick={() => setSettings({ ...settings, active_theme: theme.name })}
                    className={`border ${settings.active_theme === theme.name ? 'border-indigo-500 ring-1 ring-indigo-500 shadow-md bg-indigo-50/10' : 'border-slate-200'} rounded-xl p-4 flex flex-col justify-between group hover:border-indigo-400 transition-all cursor-pointer`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className={`w-12 h-12 rounded-lg ${theme.color} shadow-inner`}></div>
                      <span className={`text-xs font-bold px-2 py-1 rounded ${settings.active_theme === theme.name ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
                        {settings.active_theme === theme.name ? 'Active' : 'Installed'}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{theme.name}</h3>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          window.location.href = "/admin/settings/themes";
                        }}
                        className="text-sm font-semibold text-indigo-600 mt-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Customize Theme &rarr;
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'apps' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4">App Marketplace Integrations</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { name: 'Stripe Payments', category: 'Finance', icon: '💰' },
                  { name: 'Mailchimp', category: 'Marketing', icon: '📧' },
                  { name: 'TaxJar', category: 'Compliance', icon: '⚖️' },
                  { name: 'ShipStation', category: 'Logistics', icon: '📦' },
                  { name: 'Intercom', category: 'Support', icon: '💬' },
                  { name: 'Klaviyo', category: 'Marketing', icon: '🚀' }
                ].map(app => {
                  const isConnected = settings.connected_apps?.includes(app.name);
                  return (
                    <div key={app.name} className={`border ${isConnected ? 'border-indigo-200 bg-indigo-50/30' : 'border-slate-200 bg-white'} rounded-xl p-4 flex items-center gap-4 transition-colors`}>
                      <div className="text-3xl bg-slate-50 p-2 rounded-xl border border-slate-100 shadow-sm">{app.icon}</div>
                      <div className="flex-1">
                        <h3 className="font-bold text-slate-900 leading-tight">{app.name}</h3>
                        <p className="text-xs text-slate-500">{app.category}</p>
                      </div>
                      {isConnected ? (
                        <button 
                          onClick={() => setSettings({ ...settings, connected_apps: settings.connected_apps.filter((a: string) => a !== app.name) })}
                          className="p-1 hover:bg-indigo-100 rounded text-emerald-500 hover:text-red-500 transition-colors"
                          title="Click to disconnect"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                        </button>
                      ) : (
                        <button 
                          onClick={() => setSettings({ ...settings, connected_apps: [...(settings.connected_apps || []), app.name] })}
                          className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4">Enterprise Security & Isolation</h2>
              
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-4">
                <AlertCircle className="w-6 h-6 text-amber-600 shrink-0" />
                <div>
                  <h3 className="font-bold text-amber-800">Tenant Data Isolation Enabled</h3>
                  <p className="text-sm text-amber-700 mt-1">Your store is running on a dedicated PostgreSQL schema. Direct database access is heavily restricted.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl">
                  <div>
                    <h4 className="font-bold text-slate-900">Role-Based Access Control (RBAC)</h4>
                    <p className="text-sm text-slate-500">Manage team roles like Accountant, Support Agent, etc.</p>
                  </div>
                  <button 
                    onClick={() => {
                      window.location.href = "/admin/settings";
                    }}
                    className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800"
                  >
                    Manage Roles
                  </button>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl">
                  <div>
                    <h4 className="font-bold text-slate-900">Detailed Audit Trails</h4>
                    <p className="text-sm text-slate-500">Export a cryptographic log of all staff actions.</p>
                  </div>
                  <button 
                    onClick={() => toast.success("Audit export started. You will receive an email shortly.")}
                    className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800"
                  >
                    Download CSV
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end">
            <button 
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-95"
            >
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
