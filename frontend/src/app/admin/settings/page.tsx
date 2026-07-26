"use client";

import { useState, useEffect } from "react";
import { Save, Truck, Percent, Users, Shield, AlertCircle, Beaker, Trash2, Webhook, Plus, Activity, MonitorSmartphone } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [isTestMode, setIsTestMode] = useState<boolean>(() => typeof window !== "undefined" ? localStorage.getItem("tradePilot_testMode") === "true" : false);
  const [resettingSandbox, setResettingSandbox] = useState(false);
  const [activeTab, setActiveTab] = useState("general");
  const toast = useToast();
  
  const [form, setForm] = useState({
    business_name: "",
    support_email: "",
    shipping_fee_flat: 0,
    vat_percentage: 7.5,
  });

  const [team, setTeam] = useState<Record<string, any>[]>([]);
  const [webhooks, setWebhooks] = useState<Record<string, any>[]>([]);
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [addingWebhook, setAddingWebhook] = useState(false);
  const [sessions, setSessions] = useState<Record<string, any>[]>([]);
  const [auditLogs, setAuditLogs] = useState<Record<string, any>[]>([]);

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await fetchApi("/admin/merchants/me/config");
        setForm({
          business_name: data.business_name || "",
          support_email: data.support_email || "",
          shipping_fee_flat: data.shipping_fee_flat || 0,
          vat_percentage: data.vat_percentage || 7.5,
        });
        
        const teamData = await fetchApi("/admin/users/team");
        setTeam(teamData || []);

        const webhooksData = await fetchApi("/admin/webhooks");
        setWebhooks(webhooksData || []);

        const sessionsData = await fetchApi("/admin/auth/sessions");
        setSessions(sessionsData || []);

        const auditData = await fetchApi("/admin/audit");
        setAuditLogs(auditData || []);
      } catch {
        toast.error("Failed to load settings");
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, [toast]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi("/admin/merchants/me/config", {
        method: "PATCH",
        body: JSON.stringify({
          business_name: form.business_name,
          support_email: form.support_email,
          shipping_fee_flat: parseFloat(form.shipping_fee_flat.toString()),
          vat_percentage: parseFloat(form.vat_percentage.toString()),
        }),
      });
      toast.success("Settings saved successfully");
    } catch {
      toast.error("Failed to save settings");
    }
  };

  const toggleTestMode = (checked: boolean) => {
    setIsTestMode(checked);
    localStorage.setItem("tradePilot_testMode", String(checked));
    toast.success(`Dashboard is now in ${checked ? "Test" : "Live"} Mode`);
    // Optional: reload the page to refresh all dashboard data with the new mode
    window.location.reload();
  };

  const handleResetSandbox = async () => {
    if (!window.confirm("Are you sure? This will delete ALL test products, orders, and customers for your store. This cannot be undone.")) return;
    
    setResettingSandbox(true);
    try {
      await fetchApi("/admin/merchants/me/reset-sandbox", { method: "POST" });
      toast.success("Sandbox data has been completely reset");
    } catch {
      toast.error("Failed to reset sandbox data");
    } finally {
      setResettingSandbox(false);
    }
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWebhookUrl) return;
    setAddingWebhook(true);
    try {
      const data = await fetchApi("/admin/webhooks", {
        method: "POST",
        body: JSON.stringify({ url: newWebhookUrl, events: ["*"] }),
      });
      setWebhooks([data, ...webhooks]);
      setNewWebhookUrl("");
      toast.success("Webhook added successfully. Copy the secret now!");
    } catch {
      toast.error("Failed to add webhook");
    } finally {
      setAddingWebhook(false);
    }
  };

  const handleDeleteWebhook = async (id: string) => {
    if (!confirm("Are you sure you want to delete this webhook?")) return;
    try {
      await fetchApi(`/admin/webhooks/${id}`, { method: "DELETE" });
      setWebhooks(webhooks.filter(w => w.id !== id));
      toast.success("Webhook deleted");
    } catch {
      toast.error("Failed to delete webhook");
    }
  };

  const handleRevokeSession = async (id: string) => {
    if (!confirm("Revoke this session? The device will be logged out immediately.")) return;
    try {
      await fetchApi(`/admin/auth/sessions/${id}`, { method: "DELETE" });
      setSessions(sessions.filter(s => s.id !== id));
      toast.success("Session revoked");
    } catch {
      toast.error("Failed to revoke session");
    }
  };

  const handleRevokeAllOtherSessions = async () => {
    if (!confirm("Are you sure you want to log out of all other devices?")) return;
    try {
      await fetchApi(`/admin/auth/sessions`, { method: "DELETE" });
      toast.success("All other sessions revoked");
      // Reload sessions
      const sessionsData = await fetchApi("/admin/auth/sessions");
      setSessions(sessionsData || []);
    } catch {
      toast.error("Failed to revoke other sessions");
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading settings...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="text-slate-500">Manage your store configuration and team access.</p>
      </div>

      <div className="flex border-b border-slate-200">
        <button onClick={() => setActiveTab("general")} className={`px-6 py-3 font-medium text-sm transition-colors ${activeTab === "general" ? "border-b-2 border-indigo-600 text-indigo-600" : "text-slate-500 hover:text-slate-700"}`}>General</button>
        <button onClick={() => setActiveTab("integrations")} className={`px-6 py-3 font-medium text-sm transition-colors ${activeTab === "integrations" ? "border-b-2 border-indigo-600 text-indigo-600" : "text-slate-500 hover:text-slate-700"}`}>Integrations</button>
        <button onClick={() => setActiveTab("team")} className={`px-6 py-3 font-medium text-sm transition-colors ${activeTab === "team" ? "border-b-2 border-indigo-600 text-indigo-600" : "text-slate-500 hover:text-slate-700"}`}>Team & Roles</button>
        <button onClick={() => setActiveTab("security")} className={`px-6 py-3 font-medium text-sm transition-colors ${activeTab === "security" ? "border-b-2 border-indigo-600 text-indigo-600" : "text-slate-500 hover:text-slate-700"}`}>Security & Audit</button>
      </div>

      {activeTab === "general" && (
        <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <h3 className="text-lg font-medium text-slate-900">Store Details</h3>
          <p className="text-sm text-slate-500 mt-1">Configure your business information and support contact.</p>
        </div>
        <div className="md:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <form className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Business Name</label>
              <input 
                type="text" 
                value={form.business_name}
                onChange={(e) => setForm({...form, business_name: e.target.value})}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Support Email</label>
              <input 
                type="email" 
                value={form.support_email}
                onChange={(e) => setForm({...form, support_email: e.target.value})}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500" 
              />
            </div>
          </form>
        </div>
      </div>

      <hr className="border-slate-200" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <h3 className="text-lg font-medium text-slate-900">Commerce & Tax</h3>
          <p className="text-sm text-slate-500 mt-1">Set flat-rate shipping and default VAT percentage applied to orders.</p>
        </div>
        <div className="md:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <form className="space-y-6" onSubmit={handleSaveConfig}>
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                <Truck className="w-4 h-4 text-indigo-500" /> Flat-rate Shipping Fee (₦)
              </label>
              <input 
                type="number" 
                min="0"
                value={form.shipping_fee_flat}
                onChange={(e) => setForm({...form, shipping_fee_flat: parseFloat(e.target.value) || 0})}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500" 
              />
              <p className="text-xs text-slate-500 mt-1">This fee will be automatically added to checkout totals.</p>
            </div>
            
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-2">
                <Percent className="w-4 h-4 text-indigo-500" /> VAT Percentage (%)
              </label>
              <input 
                type="number" 
                min="0"
                step="0.1"
                value={form.vat_percentage}
                onChange={(e) => setForm({...form, vat_percentage: parseFloat(e.target.value) || 0})}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500" 
              />
            </div>

            <div className="flex justify-end pt-4">
              <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2">
                <Save className="w-4 h-4" /> Save Configuration
              </button>
            </div>
          </form>
        </div>
      </div>

      <hr className="border-slate-200" />

      {/* Sandbox Mode Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <h3 className="text-lg font-medium text-slate-900">Preferences</h3>
          <p className="text-sm text-slate-500 mt-1">Manage your sandbox environment and dashboard preferences.</p>
        </div>
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${isTestMode ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                <Beaker className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-slate-900">Dashboard Test Mode</p>
                <p className="text-xs text-slate-500">When enabled, the dashboard only shows data generated by test API keys.</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={isTestMode} onChange={(e) => toggleTestMode(e.target.checked)} />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-red-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-900">Reset Sandbox Data</p>
              <p className="text-xs text-slate-500">Permanently delete all test orders, products, and customers.</p>
            </div>
            <button 
              onClick={handleResetSandbox}
              disabled={resettingSandbox}
              className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" /> {resettingSandbox ? "Resetting..." : "Reset Data"}
            </button>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-900">Product Tour</p>
              <p className="text-xs text-slate-500">Replay the welcoming tour to see what&apos;s new in TradePilot.</p>
            </div>
            <button 
              onClick={() => {
                localStorage.removeItem("tradePilot_tour_seen");
                window.location.reload();
              }}
              className="bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Replay Tour
            </button>
          </div>
        </div>
      </div>

      <hr className="border-slate-200" />
      </div>
      )}

      {activeTab === "integrations" && (
      <div className="space-y-8">
      {/* Webhooks Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <h3 className="text-lg font-medium text-slate-900">Webhooks</h3>
          <p className="text-sm text-slate-500 mt-1">Receive real-time HTTP POST payloads when events happen in your store.</p>
        </div>
        
        <div className="md:col-span-2 space-y-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200">
            <h4 className="font-semibold text-slate-900 flex items-center gap-2 mb-4"><Webhook className="w-4 h-4" /> Endpoint URLs</h4>
            <form onSubmit={handleAddWebhook} className="flex gap-3">
              <input 
                type="url" 
                placeholder="https://your-server.com/webhook" 
                required
                value={newWebhookUrl}
                onChange={(e) => setNewWebhookUrl(e.target.value)}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
              <button 
                type="submit" 
                disabled={addingWebhook}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </form>
          </div>
          
          <div className="divide-y divide-slate-100">
            {webhooks.length > 0 ? webhooks.map(webhook => (
              <div key={webhook.id} className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900 font-mono text-sm">{webhook.url}</p>
                    <div className="flex gap-2 mt-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">ACTIVE</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">ALL EVENTS</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDeleteWebhook(webhook.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {webhook.secret && (
                  <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">Signing Secret (Copy now!)</p>
                      <p className="text-sm font-mono text-amber-900">{webhook.secret}</p>
                    </div>
                  </div>
                )}
                <div className="pt-2 flex justify-end">
                  <button className="text-xs text-indigo-600 font-medium hover:text-indigo-700 flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" /> View Deliveries
                  </button>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center">
                <Webhook className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No webhooks configured.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <hr className="border-slate-200" />
      </div>
      )}

      {activeTab === "team" && (
      <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <h3 className="text-lg font-medium text-slate-900">Team RBAC</h3>
          <p className="text-sm text-slate-500 mt-1">Manage who has access to this dashboard and their role permissions.</p>
          
          <div className="mt-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
            <h4 className="text-sm font-bold text-indigo-900 flex items-center gap-2 mb-2"><Shield className="w-4 h-4"/> Roles</h4>
            <ul className="text-xs text-indigo-800 space-y-2">
              <li><strong>Admin:</strong> Full access including API keys & refunds.</li>
              <li><strong>Support:</strong> View orders, process fulfillment, view customers.</li>
              <li><strong>Viewer:</strong> Read-only access to dashboard analytics.</li>
            </ul>
          </div>
        </div>
        
        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
            <h4 className="font-semibold text-slate-900 flex items-center gap-2"><Users className="w-4 h-4" /> Team Members</h4>
            <button onClick={() => toast.success("Invite sent! (Mock implementation for now)")} className="text-sm font-medium text-indigo-600 hover:text-indigo-700 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm">
              Invite Member
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {team.length > 0 ? team.map(member => (
              <div key={member.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">{member.full_name}</p>
                  <p className="text-sm text-slate-500">{member.email}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    member.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                    member.role === 'support' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {member.role?.toUpperCase()}
                  </span>
                  <button className="text-sm text-slate-400 hover:text-red-600">Remove</button>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No team members found. You are the only admin.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <hr className="border-slate-200" />
      </div>
      )}

      {activeTab === "security" && (
      <div className="space-y-8">
      {/* Active Sessions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <h3 className="text-lg font-medium text-slate-900">Active Sessions</h3>
          <p className="text-sm text-slate-500 mt-1">Manage devices currently logged into your account.</p>
        </div>
        
        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
            <h4 className="font-semibold text-slate-900 flex items-center gap-2"><MonitorSmartphone className="w-4 h-4" /> Device History</h4>
            <button onClick={handleRevokeAllOtherSessions} className="text-sm font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg shadow-sm transition-colors">Revoke All Others</button>
          </div>
          <div className="divide-y divide-slate-100">
            {sessions.length > 0 ? sessions.map(session => (
              <div key={session.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">{session.ip_address || "Unknown IP"}</p>
                  <p className="text-sm text-slate-500 truncate max-w-xs">{session.user_agent || "Unknown Device"}</p>
                  <p className="text-xs text-slate-400 mt-1">Started: {new Date(session.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <button 
                    onClick={() => handleRevokeSession(session.id)}
                    className="text-sm text-red-600 hover:text-red-700 font-medium px-3 py-1.5 border border-red-200 rounded-lg bg-red-50 hover:bg-red-100 transition-colors"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center">
                <MonitorSmartphone className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No active sessions found.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <hr className="border-slate-200" />

      {/* Audit Logs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <h3 className="text-lg font-medium text-slate-900">Audit Logs</h3>
          <p className="text-sm text-slate-500 mt-1">Review recent activity and changes across your store.</p>
        </div>
        
        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50">
            <h4 className="font-semibold text-slate-900 flex items-center gap-2"><Shield className="w-4 h-4" /> Activity Log</h4>
          </div>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {auditLogs.length > 0 ? auditLogs.map(log => (
              <div key={log.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900 font-mono text-sm">{log.action}</p>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {log.resource_type} {log.resource_id ? `(${log.resource_id.slice(0, 8)}...)` : ""}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {new Date(log.created_at).toLocaleString()} • {log.ip_address || "System"}
                  </p>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No activity logged yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
      )}
    </div>
  );
}
