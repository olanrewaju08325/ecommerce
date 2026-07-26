"use client";

import { useState, useEffect } from "react";
import {
  Search,
  PackageCheck,
  AlertTriangle,
  ArrowUpDown,
  History,
  Sparkles,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { format } from "date-fns";

export default function InventoryPage() {
  const [inventory, setInventory] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterWarehouse, setFilterWarehouse] = useState("all");
  const [suggestions, setSuggestions] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadInventory() {
      try {
        const [invData, suggData] = await Promise.all([
          fetchApi("/admin/inventory/"),
          fetchApi("/admin/ai/restock-suggestions").catch(() => null)
        ]);
        setInventory(invData.items || []);
        if (suggData && suggData.suggestions) {
          setSuggestions(suggData);
        }
      } catch (error) {
        console.error("Failed to load inventory", error);
      } finally {
        setLoading(false);
      }
    }
    loadInventory();
  }, []);

  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.product?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.product?.sku?.toLowerCase().includes(searchTerm.toLowerCase());
    if (filterWarehouse === "all") return matchesSearch;
    return matchesSearch && item.warehouse_id === filterWarehouse;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inventory
          </h1>
          <p className="text-slate-500">
            Manage stock levels across all your warehouses.
          </p>
        </div>
        <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm">
          <ArrowUpDown className="w-4 h-4" /> Receive Stock
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by product name or SKU..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-shadow"
          />
        </div>
        <select 
          value={filterWarehouse}
          onChange={(e) => setFilterWarehouse(e.target.value)}
          className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 font-medium outline-none"
        >
          <option value="all">All Warehouses</option>
          <option value="main">Main Warehouse</option>
          <option value="retail">Retail Store</option>
        </select>
      </div>

      {suggestions && suggestions.suggestions.length > 0 && (
        <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-2xl p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">AI Inventory Forecast</h2>
              {suggestions.ai_narrative && <p className="text-sm text-slate-600 mt-1">{suggestions.ai_narrative}</p>}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            {suggestions.suggestions.slice(0, 3).map((sugg: any, i: number) => (
              <div key={i} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-slate-900 line-clamp-1" title={sugg.product_name}>{sugg.product_name}</h3>
                  <span className={`px-2 py-1 rounded-md text-xs font-bold ${sugg.urgency === 'critical' ? 'bg-red-100 text-red-700' : sugg.urgency === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {sugg.urgency.toUpperCase()}
                  </span>
                </div>
                <div className="text-sm text-slate-500 mb-3">
                  <p>Stock: <strong className="text-slate-900">{sugg.current_stock}</strong></p>
                  <p>Velocity: <strong className="text-slate-900">{sugg.sold_30d}/mo</strong></p>
                  <p>Runs out in: <strong className={sugg.days_until_stockout < 7 ? "text-red-600" : "text-slate-900"}>{sugg.days_until_stockout} days</strong></p>
                </div>
                <button className="mt-auto w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-sm transition-colors">
                  Restock {sugg.recommended_restock_qty} units
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
              <tr>
                <th className="px-6 py-4">Product</th>
                <th className="px-6 py-4">SKU</th>
                <th className="px-6 py-4">Warehouse</th>
                <th className="px-6 py-4 text-right">In Stock</th>
                <th className="px-6 py-4 text-right">Committed</th>
                <th className="px-6 py-4 text-right">Available</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-slate-500"
                  >
                    <div className="flex items-center justify-center space-x-2">
                      <div
                        className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce"
                        style={{ animationDelay: "0ms" }}
                      ></div>
                      <div
                        className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce"
                        style={{ animationDelay: "150ms" }}
                      ></div>
                      <div
                        className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce"
                        style={{ animationDelay: "300ms" }}
                      ></div>
                    </div>
                  </td>
                </tr>
              ) : filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                      <PackageCheck className="w-8 h-8 text-slate-300" />
                    </div>
                    <h3 className="text-lg font-medium text-slate-900 mb-1">
                      No inventory records
                    </h3>
                  </td>
                </tr>
              ) : (
                filteredInventory.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">
                        {item.product?.name || "Unknown Product"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-mono text-xs">
                      {item.product?.sku || "—"}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {item.warehouse_id}
                    </td>
                    <td className="px-6 py-4 text-right font-medium">
                      {item.quantity}
                    </td>
                    <td className="px-6 py-4 text-right text-amber-600 font-medium">
                      {item.locked_quantity}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {item.quantity - item.locked_quantity <= 5 && (
                          <AlertTriangle
                            className="w-4 h-4 text-red-500"
                          />
                        )}
                        <span
                          className={`font-bold ${item.quantity - item.locked_quantity <= 5 ? "text-red-600" : "text-emerald-600"}`}
                        >
                          {item.quantity - item.locked_quantity}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Adjust Stock"
                        >
                          <ArrowUpDown className="w-4 h-4" />
                        </button>
                        <button
                          className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors"
                          title="View History"
                        >
                          <History className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
