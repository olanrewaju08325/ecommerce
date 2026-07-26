"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { Plus, Package, Trash2, Edit2, PackagePlus } from "lucide-react";

interface Bundle {
  id: string;
  name: string;
  price: number;
  is_active: boolean;
  items: { id: string; variant_id: string; quantity: number }[];
}

export default function BundlesPage() {
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const loadBundles = async () => {
    try {
      const data = await fetchApi("/admin/bundles");
      setBundles(data || []);
    } catch {
      toast.error("Failed to load bundles");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBundles();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try {
      await fetchApi(`/admin/bundles/${id}`, { method: "DELETE" });
      toast.success("Bundle deleted");
      loadBundles();
    } catch {
      toast.error("Failed to delete bundle");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <PackagePlus className="w-6 h-6 text-indigo-600" />
            Product Bundles
          </h1>
          <p className="text-slate-500">Group multiple products together and sell them at a discount.</p>
        </div>
        <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm">
          <Plus className="w-4 h-4" /> Create Bundle
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading...</div>
        ) : bundles.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
              <PackagePlus className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-1">No bundles yet</h3>
            <p className="text-slate-500 text-sm mb-4">Create your first product bundle to increase average order value.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
              <tr>
                <th className="px-6 py-4">Bundle Name</th>
                <th className="px-6 py-4">Price</th>
                <th className="px-6 py-4">Items</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bundles.map(bundle => (
                <tr key={bundle.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-900">{bundle.name}</td>
                  <td className="px-6 py-4 font-medium text-slate-900">₦ {bundle.price.toLocaleString()}</td>
                  <td className="px-6 py-4 text-slate-500">{bundle.items.length} products</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => handleDelete(bundle.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
