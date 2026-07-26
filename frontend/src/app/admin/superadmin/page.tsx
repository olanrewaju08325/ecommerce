"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import { Users, Activity, ShieldCheck, HardDrive, Download, Search, LayoutDashboard, Globe, Zap } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { format } from "date-fns";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

interface PlatformStats {
  total_merchants?: number;
  total_orders?: number;
  active_merchants?: number;
  total_api_calls?: number;
}

const mockChartData = [
  { name: 'Mon', revenue: 4000, merchants: 24 },
  { name: 'Tue', revenue: 3000, merchants: 13 },
  { name: 'Wed', revenue: 2000, merchants: 98 },
  { name: 'Thu', revenue: 2780, merchants: 39 },
  { name: 'Fri', revenue: 1890, merchants: 48 },
  { name: 'Sat', revenue: 2390, merchants: 38 },
  { name: 'Sun', revenue: 3490, merchants: 43 },
];

const mockAuditLogs = [
  { id: 1, action: "Merchant Created", user: "system", time: "2 min ago", status: "success" },
  { id: 2, action: "API Key Revoked", user: "admin@tradepilot", time: "15 min ago", status: "warning" },
  { id: 3, action: "Mass Delete Products", user: "john@store.com", time: "1 hr ago", status: "danger" },
  { id: 4, action: "Subscription Upgraded", user: "sarah@boutique.co", time: "3 hrs ago", status: "success" },
  { id: 5, action: "Failed Login Attempt", user: "unknown (IP: 192.168.1.1)", time: "5 hrs ago", status: "danger" },
];

export default function SuperadminDashboard() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [merchants, setMerchants] = useState<Record<string, any>[]>([]);
  const [pendingUpgrades, setPendingUpgrades] = useState<Record<string, any>[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await fetchApi("/admin/superadmin/dashboard-stats") as Record<string, any>;
        setStats({ 
          total_merchants: data.total_merchants, 
          total_orders: data.total_orders, 
          total_api_calls: data.total_api_calls 
        });
        setMerchants(data.merchants || []);
        
        try {
          const upgrades = await fetchApi("/admin/superadmin/billing/pending");
          setPendingUpgrades(upgrades || []);
        } catch (e) {
          console.error("Failed to load pending upgrades", e);
        }
      } catch (err) {
        console.error("Failed to load superadmin data", err);
        toast.error("Failed to load platform data");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [toast]);

  const exportCsv = async () => {
    try {
      const response = await fetch("http://localhost:8000/admin/superadmin/export/users", {
        headers: { "Authorization": `Bearer ${document.cookie.split('access_token=')[1]?.split(';')[0]}` }
      });
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'users_export.csv';
      a.click();
    } catch {
      toast.error("Failed to export data");
    }
  };

  const handleApproveUpgrade = async (id: string) => {
    try {
      await fetchApi(`/admin/superadmin/billing/${id}/approve`, { method: "POST" });
      setPendingUpgrades(pendingUpgrades.filter((u: Record<string, any>) => u.id !== id));
      toast.success("Upgrade approved");
    } catch {
      toast.error("Failed to approve upgrade");
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 -mx-6 -mt-6 p-10 px-8 text-white mb-8 border-b border-indigo-500/20 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl -mr-20 -mt-20 mix-blend-screen pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl -ml-20 -mb-20 mix-blend-screen pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="p-4 bg-white/5 rounded-2xl backdrop-blur-xl border border-white/10 shadow-inner">
              <ShieldCheck className="w-10 h-10 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-white flex items-center gap-3">
                TradePilot Global
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30 uppercase tracking-widest mt-1 flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Live Core
                </span>
              </h1>
              <p className="text-indigo-200/70 mt-2 text-lg font-light tracking-wide">Enterprise Operations & Platform Telemetry</p>
            </div>
          </div>
          <button 
            onClick={exportCsv}
            className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white rounded-xl transition-all duration-300 font-semibold backdrop-blur-md shadow-xl hover:shadow-indigo-500/20"
          >
            <Download className="w-5 h-5" /> Export Data Lake
          </button>
        </div>
      </div>

      {/* Top Level Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 px-2">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-sm font-bold text-slate-400 tracking-wider uppercase">Total Merchants</p>
              <h3 className="text-4xl font-black text-slate-900 mt-2 tracking-tight">{loading ? "..." : stats?.total_merchants}</h3>
            </div>
            <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600 shadow-inner">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-emerald-600 font-semibold relative z-10">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Network Expanding
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-sm font-bold text-slate-400 tracking-wider uppercase">Global Orders</p>
              <h3 className="text-4xl font-black text-slate-900 mt-2 tracking-tight">{loading ? "..." : stats?.total_orders}</h3>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 shadow-inner">
              <Activity className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-50 rounded-bl-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-sm font-bold text-slate-400 tracking-wider uppercase">API Gateway Calls</p>
              <h3 className="text-4xl font-black text-slate-900 mt-2 tracking-tight">{loading ? "..." : stats?.total_api_calls}</h3>
            </div>
            <div className="p-3 bg-sky-50 rounded-xl text-sky-600 shadow-inner">
              <HardDrive className="w-6 h-6" />
            </div>
          </div>
        </div>
        
        <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-xl relative overflow-hidden group hover:shadow-indigo-500/20 transition-shadow text-white">
          <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-600/20 rounded-bl-full -mr-16 -mt-16 blur-2xl" />
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-sm font-bold text-indigo-300 tracking-wider uppercase">Platform Status</p>
              <h3 className="text-3xl font-black text-white mt-2 tracking-tight flex items-center gap-2">
                <Zap className="w-6 h-6 text-amber-400" />
                Operational
              </h3>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 px-2">
        {/* Charts Section */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-lg font-bold text-slate-900">Platform Gross Volume (PGV)</h2>
              <select className="bg-white border border-slate-200 text-sm font-medium text-slate-600 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
                <option>Year to Date</option>
              </select>
            </div>
            <div className="p-6 h-75">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(val) => `$${val}`} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ color: '#0f172a', fontWeight: 600 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Globe className="w-5 h-5 text-indigo-500" />
                Global Traffic
              </h2>
              <div className="aspect-4/3 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=800&auto=format&fit=crop')] bg-cover bg-center opacity-20 group-hover:scale-105 transition-transform duration-700"></div>
                <div className="absolute inset-0 bg-slate-900/10 mix-blend-multiply"></div>
                <div className="relative z-10 text-center">
                  <p className="text-sm font-semibold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full shadow-sm">Map visualization ready</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-6">New Merchant Signups</h2>
              <div className="h-50">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mockChartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" hide />
                    <YAxis hide />
                    <Tooltip contentStyle={{ borderRadius: '8px' }} />
                    <Line type="monotone" dataKey="merchants" stroke="#10b981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Live Audit Log Section */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-500" />
              Live Audit Stream
            </h2>
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {mockAuditLogs.map((log) => (
              <div key={log.id} className="p-4 rounded-xl border border-slate-100 hover:border-slate-200 hover:shadow-sm transition-all bg-slate-50 group">
                <div className="flex items-start justify-between mb-2">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                    log.status === 'success' ? 'bg-emerald-100 text-emerald-700' :
                    log.status === 'warning' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {log.status}
                  </span>
                  <span className="text-xs font-medium text-slate-400">{log.time}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{log.action}</p>
                <p className="text-xs text-slate-500 mt-1 font-mono bg-white inline-block px-1.5 py-0.5 rounded border border-slate-200">{log.user}</p>
              </div>
            ))}
          </div>
          <div className="p-4 border-t border-slate-100 bg-slate-50">
            <button className="w-full py-2.5 bg-white border border-slate-200 text-slate-700 font-semibold text-sm rounded-xl hover:bg-slate-50 transition-colors shadow-sm">
              View All Logs
            </button>
          </div>
        </div>
      </div>

      {/* Pending Upgrades Table */}
      {pendingUpgrades.length > 0 && (
        <div className="px-2 mb-8">
          <div className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-50 rounded-bl-full -mr-16 -mt-16 pointer-events-none" />
            <div className="p-6 border-b border-amber-100 flex justify-between items-center bg-amber-50/30 relative z-10">
              <h2 className="text-lg font-bold text-amber-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                Pending Plan Upgrades
              </h2>
            </div>
            
            <div className="overflow-x-auto relative z-10">
              <table className="w-full text-left text-sm">
                <thead className="bg-white border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-xs">
                  <tr>
                    <th className="px-6 py-4">Merchant Name</th>
                    <th className="px-6 py-4">Requested Plan</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingUpgrades.map((upgrade) => (
                    <tr key={upgrade.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900">{upgrade.merchant_name}</td>
                      <td className="px-6 py-4">
                        <span className="capitalize bg-indigo-50 text-indigo-700 px-3 py-1 rounded-lg text-xs font-bold border border-indigo-100">
                          {upgrade.plan_name}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-700">
                        ₦{Number(upgrade.price_naira).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-xs font-medium">
                        {format(new Date(upgrade.created_at), "MMM d, yyyy h:mm a")}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => handleApproveUpgrade(upgrade.id)}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors"
                        >
                          Approve
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Merchants Table */}
      <div className="px-2">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/50">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <LayoutDashboard className="w-5 h-5 text-indigo-600" />
              Active Merchants Directory
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search by name, email, or tier..." 
                className="w-full pl-9 pr-4 py-2.5 text-sm font-medium border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-xs">
                <tr>
                  <th className="px-6 py-4">Merchant Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Tier</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Health</th>
                  <th className="px-6 py-4">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  [...Array(4)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={6} className="px-6 py-4">
                        <div className="h-4 bg-slate-100 rounded animate-pulse w-full" />
                      </td>
                    </tr>
                  ))
                ) : merchants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500 font-medium">
                      No merchants found.
                    </td>
                  </tr>
                ) : (
                  merchants.map((merchant) => (
                    <tr key={merchant.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {merchant.name}
                      </td>
                      <td className="px-6 py-4 text-slate-500 font-medium">{merchant.email}</td>
                      <td className="px-6 py-4">
                        <span className="capitalize bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold border border-slate-200">
                          {merchant.tier}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold shadow-sm border ${
                          merchant.status === "active" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}>
                          {merchant.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                merchant.health_score > 80 ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : 
                                merchant.health_score > 50 ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]" : "bg-red-500"
                              }`}
                              style={{ width: `${merchant.health_score}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700">{Math.round(merchant.health_score)}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-400 font-medium">
                        {merchant.created_at ? format(new Date(merchant.created_at), "MMM d, yyyy") : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
