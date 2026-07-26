"use client";

import { useState, useEffect } from "react";
import { Tag, Plus, X, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { format } from "date-fns";

interface Coupon {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed_amount" | "bogo";
  discount_value: number;
  bogo_buy_qty?: number | null;
  bogo_get_qty?: number | null;
  is_active: boolean;
  usage_limit: number | null;
  times_used: number;
  min_order_value: number | null;
  expires_at: string | null;
  created_at: string;
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const toast = useToast();

  const [form, setForm] = useState({
    code: "",
    discount_type: "percentage" as "percentage" | "fixed_amount" | "bogo",
    discount_value: "",
    bogo_buy_qty: "",
    bogo_get_qty: "",
    usage_limit: "",
    min_order_value: "",
    expires_at: "",
  });

  const loadCoupons = async () => {
    try {
      const data = await fetchApi("/admin/coupons");
      setCoupons(data || []);
    } catch {
      toast.error("Failed to load coupons");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi("/admin/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: form.code,
          discount_type: form.discount_type,
          discount_value: form.discount_type === 'bogo' ? 0 : parseFloat(form.discount_value),
          bogo_buy_qty: form.discount_type === 'bogo' && form.bogo_buy_qty ? parseInt(form.bogo_buy_qty) : null,
          bogo_get_qty: form.discount_type === 'bogo' && form.bogo_get_qty ? parseInt(form.bogo_get_qty) : null,
          usage_limit: form.usage_limit ? parseInt(form.usage_limit) : null,
          min_order_value: form.min_order_value ? parseFloat(form.min_order_value) : null,
          expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
        }),
      });
      toast.success("Coupon created!", `Code: ${form.code.toUpperCase()}`);
      setIsModalOpen(false);
      setForm({ code: "", discount_type: "percentage", discount_value: "", bogo_buy_qty: "", bogo_get_qty: "", usage_limit: "", min_order_value: "", expires_at: "" });
      loadCoupons();
    } catch {
      toast.error("Failed to create coupon");
    }
  };

  const handleToggle = async (coupon: Coupon) => {
    try {
      await fetchApi(`/admin/coupons/${coupon.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !coupon.is_active }),
      });
      toast.success(`Coupon ${coupon.is_active ? "deactivated" : "activated"}`);
      loadCoupons();
    } catch {
      toast.error("Failed to update coupon");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this coupon? This cannot be undone.")) return;
    try {
      await fetchApi(`/admin/coupons/${id}`, { method: "DELETE" });
      toast.success("Coupon deleted");
      loadCoupons();
    } catch {
      toast.error("Failed to delete coupon");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Discount Coupons</h1>
          <p className="text-slate-500">Create and manage discount codes for your store.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" /> New Coupon
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
            <tr>
              <th className="px-6 py-4">Code</th>
              <th className="px-6 py-4">Discount</th>
              <th className="px-6 py-4">Min Order</th>
              <th className="px-6 py-4">Used</th>
              <th className="px-6 py-4">Expires</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-12 text-slate-400">Loading...</td></tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                    <Tag className="w-8 h-8 text-slate-300" />
                  </div>
                  <h3 className="text-lg font-medium text-slate-900 mb-1">No coupons yet</h3>
                  <button onClick={() => setIsModalOpen(true)} className="text-indigo-600 font-medium hover:text-indigo-700">
                    Create your first coupon →
                  </button>
                </td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded">{c.code}</span>
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-900">
                    {c.discount_type === "bogo" 
                      ? `Buy ${c.bogo_buy_qty}, Get ${c.bogo_get_qty} Free` 
                      : c.discount_type === "percentage" 
                        ? `${c.discount_value}%` 
                        : `₦${c.discount_value.toLocaleString()}`}
                  </td>
                  <td className="px-6 py-4 text-slate-500 font-medium">
                    {c.min_order_value ? `₦${parseFloat(String(c.min_order_value)).toLocaleString()}` : "None"}
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {c.times_used}{c.usage_limit ? ` / ${c.usage_limit}` : " / ∞"}
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {c.expires_at ? format(new Date(c.expires_at), "MMM d, yyyy") : "Never"}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${c.is_active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {c.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleToggle(c)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg" title={c.is_active ? "Deactivate" : "Activate"}>
                        {c.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">New Coupon</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Coupon Code</label>
                <input required type="text" placeholder="e.g. SAVE20" value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-mono uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select value={form.discount_type}
                    onChange={(e) => setForm({ ...form, discount_type: e.target.value as any })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed_amount">Fixed Amount (₦)</option>
                    <option value="bogo">Buy X Get Y Free (BOGO)</option>
                  </select>
                </div>
                {form.discount_type !== "bogo" && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Value</label>
                    <input required type="number" min="0" step="0.01" placeholder={form.discount_type === "percentage" ? "e.g. 20" : "e.g. 5000"}
                      value={form.discount_value}
                      onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                )}
              </div>
              
              {form.discount_type === "bogo" && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Buy Quantity (X)</label>
                    <input required type="number" min="1" placeholder="e.g. 2"
                      value={form.bogo_buy_qty}
                      onChange={(e) => setForm({ ...form, bogo_buy_qty: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Get Quantity (Y)</label>
                    <input required type="number" min="1" placeholder="e.g. 1"
                      value={form.bogo_get_qty}
                      onChange={(e) => setForm({ ...form, bogo_get_qty: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Usage Limit</label>
                  <input type="number" min="1" placeholder="Unlimited" value={form.usage_limit}
                    onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Min Order Value (₦)</label>
                  <input type="number" min="0" step="0.01" placeholder="None" value={form.min_order_value}
                    onChange={(e) => setForm({ ...form, min_order_value: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Expires At</label>
                <input type="date" value={form.expires_at}
                  onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 mt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium">Create Coupon</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
