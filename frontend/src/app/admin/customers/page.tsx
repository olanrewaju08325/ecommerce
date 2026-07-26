"use client";

import { useState, useEffect, useRef } from "react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { 
  Users, Search, TrendingUp, ShoppingBag, AlertCircle, 
  ChevronRight, Star, XCircle, RefreshCw,
  BarChart2, type LucideIcon
} from "lucide-react";

const SEGMENT_COLORS: Record<string, { bg: string; text: string; icon: LucideIcon }> = {
  VIP:           { bg: "bg-purple-100", text: "text-purple-700", icon: Star },
  "Returning":   { bg: "bg-blue-100",   text: "text-blue-700",   icon: TrendingUp },
  New:           { bg: "bg-emerald-100", text: "text-emerald-700", icon: ShoppingBag },
  "Churn Risk":  { bg: "bg-red-100",    text: "text-red-700",    icon: AlertCircle },
};

interface OrderData {
  id: string;
  payment_reference?: string;
  created_at?: string;
  total_amount?: number;
  status?: string;
}

interface CustomerData {
  id: string;
  full_name?: string;
  email?: string;
  segment: string;
  total_spend?: number;
  order_count?: number;
  orders?: OrderData[];
  b2b_tier?: string;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState<string | null>(null);
  const [selected, setSelected] = useState<CustomerData | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const toast = useToast();

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (segment) params.append("segment", segment);
      const data = await fetchApi(`/admin/customers?${params}`);
      setCustomers(data || []);
    } catch {
      toast.error("Failed to load customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    setTimeout(() => { loadCustomers(); }, 0); 
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segment]);

  const loadProfile = async (id: string) => {
    setProfileLoading(true);
    try {
      const data = await fetchApi(`/admin/customers/${id}`);
      setSelected(data);
    } catch {
      toast.error("Failed to load customer profile");
    } finally {
      setProfileLoading(false);
    }
  };

  const handleUpdateB2bTier = async (tier: string | null) => {
    if (!selected) return;
    try {
      const data = await fetchApi(`/admin/customers/${selected.id}/b2b-tier`, {
        method: "PATCH",
        body: JSON.stringify({ tier }),
      });
      setSelected({ ...selected, b2b_tier: data.b2b_tier });
      setCustomers(customers.map(c => c.id === selected.id ? { ...c, b2b_tier: data.b2b_tier } : c));
      toast.success("B2B tier updated");
    } catch {
      toast.error("Failed to update B2B tier");
    }
  };

  const counts = {
    all: customers.length,
    VIP: customers.filter(c => c.segment === "VIP").length,
    Returning: customers.filter(c => c.segment === "Returning").length,
    New: customers.filter(c => c.segment === "New").length,
    "Churn Risk": customers.filter(c => c.segment === "Churn Risk").length,
  };

  const filtered = customers.filter(c => {
    if (search) {
      const s = search.toLowerCase();
      return c.full_name?.toLowerCase().includes(s) || c.email?.toLowerCase().includes(s);
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Customers</h1>
          <p className="text-slate-500">Understand your buyers with smart segmentation.</p>
        </div>
        <button onClick={loadCustomers} className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl bg-white text-slate-600 text-sm hover:bg-slate-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Segment cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {(["all", "VIP", "Returning", "New", "Churn Risk"] as const).slice(1).map((seg) => {
          const meta = SEGMENT_COLORS[seg];
          const Icon = meta.icon;
          return (
            <button
              key={seg}
              onClick={() => setSegment(segment === seg ? null : seg)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                segment === seg
                  ? `${meta.bg} border-transparent shadow-sm`
                  : "bg-white border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className={`w-8 h-8 rounded-lg ${meta.bg} ${meta.text} flex items-center justify-center mb-3`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{counts[seg]}</div>
              <div className={`text-sm font-medium ${segment === seg ? meta.text : "text-slate-500"}`}>{seg}</div>
            </button>
          );
        })}
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadCustomers()}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
          />
        </div>
        {segment && (
          <button onClick={() => setSegment(null)} className="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-sm font-medium flex items-center gap-2">
            <XCircle className="w-4 h-4" /> Clear filter
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Customer list */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="font-semibold text-slate-900">{filtered.length} customers</span>
          </div>
          <div className="divide-y divide-slate-100">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="p-4 flex gap-4 animate-pulse">
                  <div className="w-10 h-10 rounded-full bg-slate-100 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/3 bg-slate-100 rounded" />
                    <div className="h-3 w-1/2 bg-slate-100 rounded" />
                  </div>
                </div>
              ))
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center">
                <Users className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                <p className="text-slate-500">No customers found.</p>
              </div>
            ) : filtered.map((customer) => {
              const meta = SEGMENT_COLORS[customer.segment || "Returning"] || SEGMENT_COLORS["Returning"];
              const Icon = meta.icon;
              return (
                <button
                  key={customer.id}
                  onClick={() => loadProfile(customer.id)}
                  className={`w-full p-4 flex items-center gap-4 text-left hover:bg-slate-50 transition-colors ${selected?.id === customer.id ? "bg-indigo-50" : ""}`}
                >
                  <div className="w-10 h-10 rounded-full bg-linear-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold shrink-0">
                    {(customer.full_name || "?")[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-slate-900">{customer.full_name || "Unknown"}</div>
                    <div className="text-sm text-slate-500 truncate">{customer.email || "No Email"}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-slate-900">₦{customer.total_spend?.toLocaleString() || "0"}</div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.bg} ${meta.text}`}>
                      <Icon className="w-2.5 h-2.5" />{customer.segment || "New"}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Profile panel */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center min-h-75">
              <BarChart2 className="w-10 h-10 text-slate-200 mb-3" />
              <p className="text-slate-500 text-sm">Select a customer to view their full profile.</p>
            </div>
          ) : profileLoading ? (
            <div className="p-6 space-y-4 animate-pulse">
              <div className="w-16 h-16 rounded-full bg-slate-100 mx-auto" />
              <div className="h-5 w-1/2 bg-slate-100 rounded mx-auto" />
              <div className="h-4 w-2/3 bg-slate-100 rounded mx-auto" />
            </div>
          ) : (
            <div className="p-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-full bg-linear-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-2xl font-bold mx-auto mb-3">
                  {(selected.full_name || "?")[0].toUpperCase()}
                </div>
                <h3 className="font-bold text-slate-900 text-lg">{selected.full_name || "Unknown"}</h3>
                <p className="text-slate-500 text-sm">{selected.email || "No Email"}</p>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold mt-2 ${SEGMENT_COLORS[selected.segment || "Returning"]?.bg || "bg-slate-100"} ${SEGMENT_COLORS[selected.segment || "Returning"]?.text || "text-slate-600"}`}>
                  {selected.segment || "New"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-slate-50 rounded-xl p-3 text-center">
                  <div className="text-xl font-bold text-slate-900">{selected.order_count || 0}</div>
                  <div className="text-xs text-slate-500">Total Orders</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 text-center">
                  <div className="text-xl font-bold text-slate-900">₦{selected.total_spend?.toLocaleString() || "0"}</div>
                  <div className="text-xs text-slate-500">Lifetime Value</div>
                </div>
              </div>

              <div className="mb-6 p-4 rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-sm font-bold text-slate-900">B2B Wholesale Tier</h4>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                    selected.b2b_tier === "gold" ? "bg-amber-100 text-amber-700" :
                    selected.b2b_tier === "silver" ? "bg-slate-200 text-slate-700" :
                    selected.b2b_tier === "bronze" ? "bg-orange-100 text-orange-700" :
                    "bg-slate-100 text-slate-500"
                  }`}>
                    {selected.b2b_tier ? selected.b2b_tier.toUpperCase() : "NONE"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <select 
                    className="flex-1 text-sm border-slate-200 rounded-lg focus:ring-indigo-500"
                    value={selected.b2b_tier || ""}
                    onChange={(e) => handleUpdateB2bTier(e.target.value || null)}
                  >
                    <option value="">No B2B Tier</option>
                    <option value="bronze">Bronze (Low Volume)</option>
                    <option value="silver">Silver (Mid Volume)</option>
                    <option value="gold">Gold (High Volume)</option>
                  </select>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Recent Orders</h4>
                <div className="space-y-2">
                  {(selected.orders || []).slice(0, 5).map((order) => (
                    <div key={order.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                      <div>
                        <p className="text-xs font-medium text-slate-800">{order.payment_reference || order.id.slice(0, 8)}</p>
                        <p className="text-[11px] text-slate-400">{order.created_at ? new Date(order.created_at).toLocaleDateString() : "—"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900">₦{Number(order.total_amount || 0).toLocaleString()}</p>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          order.status === "paid" || order.status === "completed" ? "bg-emerald-100 text-emerald-700" :
                          order.status === "pending" ? "bg-amber-100 text-amber-700" :
                          "bg-slate-100 text-slate-600"
                        }`}>{order.status || "unknown"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
