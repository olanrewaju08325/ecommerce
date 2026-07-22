'use client';

import { useEffect, useState } from 'react';
import { fetchApi } from '@/lib/api';

interface Order {
  id: string;
  user_id: string;
  status: string;
  total_amount: number;
  payment_reference: string;
  created_at: string;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [summarizing, setSummarizing] = useState<Record<string, boolean>>({});

  const loadOrders = () => {
    setLoading(true);
    fetchApi('/admin/orders')
      .then(data => setOrders(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleFulfill = async (id: string) => {
    if (!confirm('Mark this order as fulfilled?')) return;
    try {
      await fetchApi(`/admin/orders/${id}/fulfill`, { method: 'POST' });
      loadOrders();
    } catch (err: any) {
      alert(err.message || 'Failed to fulfill order');
    }
  };

  const handleSummarize = async (id: string) => {
    setSummarizing(prev => ({ ...prev, [id]: true }));
    try {
      const res = await fetchApi(`/admin/orders/${id}/summarize`, { method: 'POST' });
      setSummaries(prev => ({ ...prev, [id]: res.summary }));
    } catch (err: any) {
      alert(err.message || 'Failed to generate summary');
    } finally {
      setSummarizing(prev => ({ ...prev, [id]: false }));
    }
  };

  if (loading) return <div>Loading orders...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-200">
            <tr>
              <th className="px-6 py-3 font-medium text-neutral-500">Order ID</th>
              <th className="px-6 py-3 font-medium text-neutral-500">Date</th>
              <th className="px-6 py-3 font-medium text-neutral-500">Total (NGN)</th>
              <th className="px-6 py-3 font-medium text-neutral-500">Status</th>
              <th className="px-6 py-3 font-medium text-neutral-500 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {orders.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-8 text-center text-neutral-500">No orders found.</td></tr>
            ) : orders.map(o => (
              <tr key={o.id} className="hover:bg-neutral-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="font-medium font-mono text-xs">{o.id.split('-')[0]}...</div>
                  <div className="text-xs text-neutral-500 mt-1">{o.payment_reference || 'No ref'}</div>
                </td>
                <td className="px-6 py-4">{new Date(o.created_at).toLocaleDateString()}</td>
                <td className="px-6 py-4">NGN {o.total_amount}</td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    o.status === 'completed' ? 'bg-green-100 text-green-700' :
                    o.status === 'fulfilled' ? 'bg-blue-100 text-blue-700' :
                    o.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {o.status.charAt(0).toUpperCase() + o.status.slice(1)}
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-y-2">
                  <div className="flex justify-end gap-3">
                    {o.status === 'completed' && (
                      <button onClick={() => handleFulfill(o.id)} className="text-blue-600 hover:underline font-medium">Mark Fulfilled</button>
                    )}
                    <button onClick={() => handleSummarize(o.id)} disabled={summarizing[o.id]} className="text-neutral-600 hover:text-black">
                      {summarizing[o.id] ? '✨ Summarizing...' : '✨ Summarize'}
                    </button>
                  </div>
                  {summaries[o.id] && (
                    <div className="text-xs text-left bg-neutral-100 p-2 rounded mt-2 text-neutral-700">
                      <strong>AI Summary:</strong> {summaries[o.id]}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
