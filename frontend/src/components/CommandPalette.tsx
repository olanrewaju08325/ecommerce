"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { fetchApi } from "@/lib/api";
import { Search, Package, ShoppingCart, Settings, CreditCard, LayoutDashboard, X, Users, Globe, BookOpen } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SearchResult {
  products: { id: string; name: string; price: number }[];
  orders: { id: string; payment_reference: string; status: string; customer_email: string }[];
}

const STATIC_PAGES = [
  { name: "Dashboard Overview", path: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Manage Products", path: "/admin/products", icon: Package },
  { name: "Order History", path: "/admin/orders", icon: ShoppingCart },
  { name: "Media Library", path: "/admin/media", icon: Globe },
  { name: "Customers", path: "/admin/customers", icon: Users },
  { name: "API Keys", path: "/admin/apikeys", icon: CreditCard },
  { name: "Store Settings", path: "/admin/settings", icon: Settings },
  { name: "Webhook Simulator", path: "/admin/webhooks/simulator", icon: BookOpen },
];

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult>({ products: [], orders: [] });
  const [isLoading, setIsLoading] = useState(false);
  
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Toggle on Cmd+K or Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      setQuery("");
      setResults({ products: [], orders: [] });
    }
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    if (query.trim().length === 0) {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      setResults({ products: [], orders: [] });
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setIsLoading(true);
      try {
        const data = await fetchApi(`/admin/search?q=${encodeURIComponent(query)}`) as SearchResult;
        setResults(data);
      } catch (error) {
        console.error("Search failed:", error);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  const filteredPages = STATIC_PAGES.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));

  const handleNavigate = (path: string) => {
    router.push(path);
    setIsOpen(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden relative z-10 flex flex-col max-h-[70vh]"
          >
            {/* Input Header */}
            <div className="flex items-center px-4 border-b border-slate-100">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, orders, or pages..."
                className="w-full bg-transparent border-0 focus:ring-0 px-4 py-5 text-slate-900 placeholder:text-slate-400 outline-none"
              />
              {isLoading && (
                <div className="w-4 h-4 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin shrink-0" />
              )}
              <button onClick={() => setIsOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 ml-2">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Results Area */}
            <div className="overflow-y-auto flex-1 p-2">
              {query.length === 0 ? (
                <div className="p-4">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-2">Quick Navigation</div>
                  {STATIC_PAGES.slice(0, 5).map(page => (
                    <button
                      key={page.path}
                      onClick={() => handleNavigate(page.path)}
                      className="w-full flex items-center gap-3 px-3 py-3 text-left rounded-xl hover:bg-indigo-50 hover:text-indigo-600 transition-colors group"
                    >
                      <div className="p-2 bg-slate-100 group-hover:bg-indigo-100 rounded-lg text-slate-500 group-hover:text-indigo-600">
                        <page.icon className="w-4 h-4" />
                      </div>
                      <span className="font-medium">{page.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  {filteredPages.length > 0 && (
                    <div className="mb-4">
                      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-4 mt-2">Pages</div>
                      {filteredPages.map(page => (
                        <button
                          key={page.path}
                          onClick={() => handleNavigate(page.path)}
                          className="w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        >
                          <page.icon className="w-4 h-4 text-slate-400" />
                          <span className="font-medium text-sm">{page.name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.products.length > 0 && (
                    <div className="mb-4">
                      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-4 mt-2">Products</div>
                      {results.products.map(prod => (
                        <button
                          key={prod.id}
                          onClick={() => handleNavigate(`/admin/products`)}
                          className="w-full flex flex-col px-4 py-2 text-left hover:bg-indigo-50 transition-colors"
                        >
                          <span className="font-semibold text-sm text-slate-900">{prod.name}</span>
                          <span className="text-xs text-slate-500">₦{prod.price.toLocaleString()}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.orders.length > 0 && (
                    <div className="mb-4">
                      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-4 mt-2">Orders</div>
                      {results.orders.map(order => (
                        <button
                          key={order.id}
                          onClick={() => handleNavigate(`/admin/orders/${order.id}`)}
                          className="w-full flex flex-col px-4 py-2 text-left hover:bg-indigo-50 transition-colors"
                        >
                          <span className="font-semibold text-sm text-slate-900">{order.payment_reference || "No Reference"}</span>
                          <span className="text-xs text-slate-500">{order.customer_email} • {order.status}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {filteredPages.length === 0 && results.products.length === 0 && results.orders.length === 0 && !isLoading && (
                    <div className="p-8 text-center text-slate-500 text-sm">
                      No results found for &quot;{query}&quot;
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-white border border-slate-200 rounded shadow-sm font-mono">↑↓</span> to navigate
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-white border border-slate-200 rounded shadow-sm font-mono">esc</span> to close
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
