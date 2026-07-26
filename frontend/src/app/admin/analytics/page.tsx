"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { 
  Download, FileText, AlertCircle, TrendingUp, 
  Calendar, ChevronDown, Package, BarChart3, Zap
} from "lucide-react";

export default function AnalyticsPage() {
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [insights, setInsights] = useState<any>(null);
  const [restock, setRestock] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [restockLoading, setRestockLoading] = useState(false);
  const [days, setDays] = useState(30);
  const [exportYear, setExportYear] = useState(new Date().getFullYear());
  const [exportMonth, setExportMonth] = useState<number | null>(null);
  const toast = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [rev, top, cat] = await Promise.all([
        fetchApi(`/admin/analytics/revenue?days=${days}`),
        fetchApi(`/admin/analytics/top-products?limit=10`),
        fetchApi(`/admin/analytics/category-sales`),
      ]);
      setRevenueData(rev || []);
      setTopProducts(top || []);
      setCategoryData(cat || []);
    } catch {
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  const loadInsights = async () => {
    setInsightsLoading(true);
    try {
      const data = await fetchApi("/admin/ai/insights");
      setInsights(data);
    } catch {
      toast.error("Failed to load AI insights");
    } finally {
      setInsightsLoading(false);
    }
  };

  const loadRestock = async () => {
    setRestockLoading(true);
    try {
      const data = await fetchApi("/admin/ai/restock-suggestions");
      setRestock(data);
    } catch {
      toast.error("Failed to load restock suggestions");
    } finally {
      setRestockLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [days]);
  useEffect(() => { loadInsights(); loadRestock(); }, []);

  const totalRevenue = revenueData.reduce((s, d) => s + d.revenue, 0);
  const maxRevenue = Math.max(...revenueData.map(d => d.revenue), 1);

  const handleExport = (type: "orders" | "products") => {
    const token = localStorage.getItem("access_token");
    const url = `/admin/export/${type}?format=csv&days=${days}`;
    const a = document.createElement("a");
    a.href = `http://localhost:8000${url}`;
    a.click();
  };

  const handleVatReport = () => {
    const params = new URLSearchParams({ format: "csv", year: String(exportYear) });
    if (exportMonth) params.set("month", String(exportMonth));
    const a = document.createElement("a");
    a.href = `http://localhost:8000/admin/export/vat-report?${params}`;
    a.click();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analytics</h1>
          <p className="text-slate-500">Revenue, product performance, and AI-powered insights.</p>
        </div>
        {/* Date range picker */}
        <div className="flex items-center gap-2">
          {[7, 30, 90].map(d => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                days === d ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-bold text-slate-900">Revenue — Last {days} Days</h3>
            <p className="text-2xl font-bold text-indigo-600 mt-1">₦{totalRevenue.toLocaleString()}</p>
          </div>
          <button onClick={() => handleExport("orders")} className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
        {revenueData.length > 0 ? (
          <div className="flex items-end gap-1 h-36">
            {revenueData.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                <div
                  className="w-full bg-indigo-500 hover:bg-indigo-600 transition-colors rounded-t-sm relative"
                  style={{ height: `${(d.revenue / maxRevenue) * 100}%`, minHeight: "2px" }}
                >
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none">
                    ₦{d.revenue?.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="h-36 flex items-center justify-center text-slate-400 text-sm">
            No revenue data for this period.
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-indigo-500" /> Top Products</h3>
            <button onClick={() => handleExport("products")} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
              <Download className="w-3 h-3" /> Export
            </button>
          </div>
          <div className="space-y-3">
            {topProducts.slice(0, 8).map((p, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400 w-5">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-slate-800 truncate">{p.name}</span>
                    <span className="font-bold text-slate-900 shrink-0 ml-2">₦{p.revenue?.toLocaleString()}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                      style={{ width: `${Math.min(100, (p.revenue / (topProducts[0]?.revenue || 1)) * 100)}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs text-slate-400 shrink-0">{p.sales} sold</span>
              </div>
            ))}
            {topProducts.length === 0 && <p className="text-slate-400 text-sm text-center py-4">No sales data yet.</p>}
          </div>
        </div>

        {/* Categories */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-4"><BarChart3 className="w-4 h-4 text-purple-500" /> Category Sales</h3>
          <div className="space-y-3">
            {categoryData.slice(0, 8).map((c, i) => (
              <div key={i}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-slate-700">{c.name}</span>
                  <span className="font-bold text-slate-900">{c.value}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${c.value}%`,
                      background: `hsl(${(i * 47) % 360}, 70%, 55%)`
                    }}
                  />
                </div>
              </div>
            ))}
            {categoryData.length === 0 && <p className="text-slate-400 text-sm text-center py-4">No category data yet.</p>}
          </div>
        </div>
      </div>

      {/* AI Insights */}
      <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-5 h-5 text-yellow-400" />
          <h3 className="font-bold text-lg">TradePilot AI Insights</h3>
        </div>
        {insightsLoading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-white/20 rounded w-1/2" />
            <div className="h-3 bg-white/10 rounded w-3/4" />
          </div>
        ) : insights ? (
          <div>
            <p className="font-bold text-xl mb-2">{insights.headline}</p>
            <p className="text-indigo-200 mb-4 text-sm leading-relaxed">{insights.summary}</p>
            <div className="grid sm:grid-cols-3 gap-3">
              {(insights.suggestions || []).map((s: string, i: number) => (
                <div key={i} className="bg-white/10 rounded-xl p-3 text-sm text-indigo-100">
                  <span className="font-bold text-yellow-400 mr-2">{i + 1}.</span>{s}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-indigo-300 text-sm">Unable to load AI insights. Make sure GROQ_API_KEY is configured.</p>
        )}
      </div>

      {/* Predictive Restock */}
      {restock && restock.suggestions?.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-2">
            <Package className="w-5 h-5 text-amber-500" />
            <h3 className="font-bold text-slate-900">AI Predictive Restock</h3>
          </div>
          {restock.ai_narrative && (
            <p className="text-sm text-slate-600 mb-4 italic">"{restock.ai_narrative}"</p>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {restock.suggestions.map((s: any, i: number) => (
              <div key={i} className={`flex items-center gap-4 p-4 rounded-xl border ${s.urgency === "critical" ? "bg-red-50 border-red-200" : "bg-amber-50 border-amber-200"}`}>
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${s.urgency === "critical" ? "bg-red-100" : "bg-amber-100"}`}>
                  <AlertCircle className={`w-5 h-5 ${s.urgency === "critical" ? "text-red-600" : "text-amber-600"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900 text-sm truncate">{s.product_name}</p>
                  <p className="text-xs text-slate-500">{s.current_stock} left · {s.days_until_stockout ?? "∞"} days remaining</p>
                  <p className="text-xs font-bold text-indigo-600 mt-0.5">Reorder {s.recommended_restock_qty} units</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${s.urgency === "critical" ? "bg-red-200 text-red-700" : "bg-amber-200 text-amber-700"}`}>
                  {s.urgency}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VAT Report Download */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-5 h-5 text-emerald-500" />
          <h3 className="font-bold text-slate-900">VAT / Tax Report</h3>
        </div>
        <p className="text-sm text-slate-500 mb-4">Generate and download a VAT report for a specific period to use for filing.</p>
        <div className="flex flex-wrap gap-3 items-center">
          <select
            value={exportYear}
            onChange={(e) => setExportYear(Number(e.target.value))}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <select
            value={exportMonth ?? ""}
            onChange={(e) => setExportMonth(e.target.value ? Number(e.target.value) : null)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Full Year</option>
            {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m, i) => (
              <option key={i} value={i + 1}>{m}</option>
            ))}
          </select>
          <button
            onClick={handleVatReport}
            className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" /> Download VAT Report
          </button>
        </div>
      </div>
    </div>
  );
}
