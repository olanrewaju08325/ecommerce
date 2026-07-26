"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { Bell, Check, CheckCircle2, ShoppingCart, AlertCircle, Package } from "lucide-react";
import { format } from "date-fns";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const loadNotifications = async () => {
    try {
      const data = await fetchApi("/admin/notifications");
      setNotifications(data || []);
    } catch {
      toast.error("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadNotifications(); }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await fetchApi(`/admin/notifications/${id}/read`, { method: "PATCH" });
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch {
      toast.error("Failed to mark as read");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetchApi("/admin/notifications/mark-all-read", { method: "POST" });
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
      toast.success("All caught up!");
    } catch {
      toast.error("Failed to mark all as read");
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "order_paid": return <ShoppingCart className="w-5 h-5 text-emerald-600" />;
      case "low_stock": return <AlertCircle className="w-5 h-5 text-red-600" />;
      case "new_order": return <Package className="w-5 h-5 text-indigo-600" />;
      default: return <Bell className="w-5 h-5 text-slate-600" />;
    }
  };

  const getBg = (type: string) => {
    switch (type) {
      case "order_paid": return "bg-emerald-100";
      case "low_stock": return "bg-red-100";
      case "new_order": return "bg-indigo-100";
      default: return "bg-slate-100";
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="text-slate-500">Stay updated on orders, stock alerts, and platform news.</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={handleMarkAllRead} className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl bg-white text-slate-600 text-sm hover:bg-slate-50 font-medium shadow-sm">
            <CheckCircle2 className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">Loading...</div>
        ) : notifications.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
              <Bell className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-1">No notifications yet</h3>
            <p className="text-slate-500">You're all caught up!</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div key={n.id} className={`p-6 flex gap-4 transition-colors ${!n.is_read ? 'bg-indigo-50/30' : 'hover:bg-slate-50'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${getBg(n.type)}`}>
                  {getIcon(n.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-1">
                    <h4 className={`text-sm font-semibold text-slate-900 ${!n.is_read ? 'font-bold' : ''}`}>{n.title}</h4>
                    <span className="text-xs text-slate-400 whitespace-nowrap">
                      {n.created_at ? format(new Date(n.created_at), "MMM d, h:mm a") : ""}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mb-2">{n.message}</p>
                  
                  {!n.is_read && (
                    <button onClick={() => handleMarkRead(n.id)} className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Mark as read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
