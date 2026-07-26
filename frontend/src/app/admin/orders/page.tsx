"use client";

import { useState, useEffect } from "react";
import {
  ShoppingCart,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  X,
  Package,
  Repeat,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { format } from "date-fns";

interface Order {
  id: string;
  payment_reference: string;
  status: string;
  total_amount: number;
  created_at: string;
  items: { variant_id: string; quantity: number }[];
  user: { full_name: string; email: string };
  shipping_address: string;
  internal_notes?: string;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [notesSaving, setNotesSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("orders");
  const [subscriptions, setSubscriptions] = useState<{ id: string; status: string; user: { email: string } }[]>([]);
  const toast = useToast();

  const loadSubscriptions = async () => {
    try {
      const data = await fetchApi("/admin/subscriptions");
      setSubscriptions(data || []);
    } catch {
      toast.error("Failed to load subscriptions");
    }
  };

  const handlePauseSubscription = async (id: string) => {
    try {
      await fetchApi(`/admin/subscriptions/${id}/pause`, { method: "POST" });
      toast.success("Subscription paused");
      loadSubscriptions();
    } catch {
      toast.error("Failed to pause subscription");
    }
  };

  const handleResumeSubscription = async (id: string) => {
    try {
      await fetchApi(`/admin/subscriptions/${id}/resume`, { method: "POST" });
      toast.success("Subscription resumed");
      loadSubscriptions();
    } catch {
      toast.error("Failed to resume subscription");
    }
  };

  const loadOrders = async () => {
    try {
      const data = await fetchApi("/admin/orders/");
      setOrders(data || []);
    } catch (error) {
      console.error("Failed to load orders", error);
    }
  };

  useEffect(() => {
    let mounted = true;
    const fetchAll = async () => {
      setLoading(true);
      await Promise.all([loadOrders(), loadSubscriptions()]);
      if (mounted) setLoading(false);
    };
    fetchAll();
    return () => { mounted = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      await fetchApi(`/admin/orders/${id}/status?new_status=${newStatus}`, {
        method: "PATCH",
      });
      toast.success("Status updated", `Order marked as ${newStatus}`);
      loadOrders();
      if (selectedOrder && selectedOrder.id === id) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleUpdateNotes = async (id: string, notes: string) => {
    setNotesSaving(true);
    try {
      await fetchApi(`/admin/orders/${id}/notes`, {
        method: "PATCH",
        body: JSON.stringify({ notes }),
      });
      toast.success("Notes saved");
      loadOrders();
      if (selectedOrder && selectedOrder.id === id) {
        setSelectedOrder({ ...selectedOrder, internal_notes: notes });
      }
    } catch {
      toast.error("Failed to save notes");
    } finally {
      setNotesSaving(false);
    }
  };

  const downloadCSV = () => {
    if (!orders || orders.length === 0) {
      toast.warning("No orders to export");
      return;
    }

    const headers = ["Order Reference", "Date", "Customer Name", "Customer Email", "Status", "Total Amount"];
    const csvContent = [
      headers.join(","),
      ...orders.map(o => [
        o.payment_reference || o.id,
        new Date(o.created_at).toISOString().split('T')[0],
        `"${o.user?.full_name || ''}"`,
        `"${o.user?.email || ''}"`,
        o.status,
        o.total_amount
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `orders_export_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV Downloaded");
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="w-3 h-3" /> Paid
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
            <Clock className="w-3 h-3" /> Pending
          </span>
        );
      case "fulfilled":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700">
            <Truck className="w-3 h-3" /> Shipped
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
            <X className="w-3 h-3" /> Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  const filteredOrders = orders.filter(o => {
    const searchString = searchTerm.toLowerCase();
    const matchesSearch = (o.payment_reference && o.payment_reference.toLowerCase().includes(searchString)) || 
                          (o.user?.full_name && o.user.full_name.toLowerCase().includes(searchString)) ||
                          (o.user?.email && o.user.email.toLowerCase().includes(searchString)) ||
                          o.id.toLowerCase().includes(searchString);
    if (filterStatus === "all") return matchesSearch;
    return matchesSearch && o.status === filterStatus;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Orders
          </h1>
          <p className="text-slate-500">
            Manage fulfillment and review manual bank transfers.
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={downloadCSV}
            className="bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-50 transition-colors shadow-sm"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="flex gap-4 border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab("orders")}
          className={`pb-4 px-2 font-medium border-b-2 transition-colors ${
            activeTab === "orders" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          One-time Orders
        </button>
        <button
          onClick={() => setActiveTab("subscriptions")}
          className={`pb-4 px-2 font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "subscriptions" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Repeat className="w-4 h-4" /> Subscriptions
        </button>
      </div>

      {activeTab === "orders" ? (
        <>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search orders by reference, customer name, or email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-shadow"
          />
        </div>
        <select 
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 font-medium outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending Payment</option>
          <option value="completed">Paid & Ready</option>
          <option value="fulfilled">Shipped</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
              <tr>
                <th className="px-6 py-4">Order</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-slate-500"
                  >
                    Loading...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                      <ShoppingCart className="w-8 h-8 text-slate-300" />
                    </div>
                    <h3 className="text-lg font-medium text-slate-900 mb-1">
                      No orders found
                    </h3>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-slate-50 transition-colors cursor-pointer group"
                    onClick={() => setSelectedOrder(order)}
                  >
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 group-hover:text-indigo-600 transition-colors">
                        #{order.payment_reference || order.id.substring(0, 8)}
                      </div>
                      <div className="text-slate-500 text-xs">
                        {order.items?.length || 0} items
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">
                        {order.user?.full_name || "Guest"}
                      </div>
                      <div className="text-slate-500 text-xs">
                        {order.user?.email || "No email"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {format(new Date(order.created_at), "MMM d, yyyy h:mm a")}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(order.status)}
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-slate-900">
                      ₦ {Number(order.total_amount).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                <tr>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4">Frequency</th>
                  <th className="px-6 py-4">Next Billing</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subscriptions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      No subscriptions found.
                    </td>
                  </tr>
                ) : (
                  subscriptions.map((sub: { id: string; status: string; user: { email: string }; customer_name?: string; customer_email?: string; product_name?: string; frequency?: string; next_billing_date?: string }) => (
                    <tr key={sub.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{sub.customer_name || "Unknown"}</div>
                        <div className="text-xs text-slate-500">{sub.customer_email}</div>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">{sub.product_name}</td>
                      <td className="px-6 py-4 capitalize">{sub.frequency}</td>
                      <td className="px-6 py-4 text-slate-500">{format(new Date(sub.next_billing_date), "MMM d, yyyy")}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          sub.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 
                          sub.status === 'paused' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {sub.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {sub.status === 'active' && (
                           <button onClick={() => handlePauseSubscription(sub.id)} className="text-amber-600 hover:text-amber-700 font-medium text-xs border border-amber-200 bg-amber-50 px-2 py-1 rounded">Pause</button>
                        )}
                        {sub.status === 'paused' && (
                           <button onClick={() => handleResumeSubscription(sub.id)} className="text-emerald-600 hover:text-emerald-700 font-medium text-xs border border-emerald-200 bg-emerald-50 px-2 py-1 rounded">Resume</button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10 shrink-0">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Order #{selectedOrder.payment_reference || selectedOrder.id.substring(0, 8)}
                </h2>
                <p className="text-sm text-slate-500">
                  Placed on {format(new Date(selectedOrder.created_at), "MMMM d, yyyy 'at' h:mm a")}
                </p>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)}
                className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <div className="md:col-span-2 space-y-6">
                  {/* Items */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-4">Items Ordered</h3>
                    <div className="space-y-4">
                      {selectedOrder.items?.map((item: {id: string; product?: {name: string}; quantity: number; unit_price: string}) => (
                        <div key={item.id} className="flex justify-between items-center pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                          <div className="flex gap-4 items-center">
                            <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                               <Package className="w-5 h-5 text-slate-400" />
                            </div>
                            <div>
                              <div className="font-medium text-slate-900">{item.product?.name || "Unknown Product"}</div>
                              <div className="text-slate-500 text-sm">Qty: {item.quantity} × ₦ {parseFloat(item.unit_price).toLocaleString()}</div>
                            </div>
                          </div>
                          <div className="font-medium text-slate-900">
                            ₦ {(item.quantity * parseFloat(item.unit_price)).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Payment Info */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-4">Payment Summary</h3>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between text-slate-500">
                        <span>Subtotal</span>
                        <span>₦ {Number(selectedOrder.total_amount).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>Shipping</span>
                        <span>₦ 0</span>
                      </div>
                      <div className="pt-3 border-t border-slate-100 flex justify-between font-bold text-slate-900 text-lg">
                        <span>Total</span>
                        <span>₦ {Number(selectedOrder.total_amount).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Actions */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-4">Actions</h3>
                    
                    <div className="mb-6">
                      <div className="text-sm text-slate-500 mb-2">Current Status</div>
                      {getStatusBadge(selectedOrder.status)}
                    </div>

                    <div className="space-y-3">
                      {selectedOrder.status === 'pending' && (
                        <>
                          <button 
                            onClick={() => handleUpdateStatus(selectedOrder.id, "completed")}
                            className="w-full py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium transition-colors"
                          >
                            Mark as Paid
                          </button>
                          <button 
                            onClick={() => handleUpdateStatus(selectedOrder.id, "cancelled")}
                            className="w-full py-2 bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 font-medium transition-colors"
                          >
                            Cancel Order
                          </button>
                        </>
                      )}
                      
                      {selectedOrder.status === 'completed' && (
                        <button 
                          onClick={() => handleUpdateStatus(selectedOrder.id, "fulfilled")}
                          className="w-full py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition-colors"
                        >
                          Mark as Shipped
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-4">Customer</h3>
                    <div className="text-sm space-y-1">
                      <div className="font-medium text-slate-900">{selectedOrder.user?.full_name || "Guest"}</div>
                      <div className="text-slate-500">{selectedOrder.user?.email}</div>
                    </div>
                  </div>

                  {/* Internal Notes */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-4">Internal Notes</h3>
                    <textarea 
                      className="w-full h-24 p-3 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none mb-3"
                      placeholder="Add private notes about this order..."
                      defaultValue={selectedOrder.internal_notes || ""}
                      id="internal-notes-textarea"
                    />
                    <button 
                      onClick={() => handleUpdateNotes(selectedOrder.id, (document.getElementById("internal-notes-textarea") as HTMLTextAreaElement).value)}
                      disabled={notesSaving}
                      className="w-full py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 font-medium transition-colors disabled:opacity-50"
                    >
                      {notesSaving ? "Saving..." : "Save Notes"}
                    </button>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
