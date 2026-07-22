'use client';

import { useEffect, useState } from 'react';
import { fetchApi } from '@/lib/api';

interface InventoryItem {
  id: string;
  product_id: string;
  quantity: number;
  reserved_quantity: number;
  location: string;
}

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadInventory = () => {
    setLoading(true);
    fetchApi('/admin/inventory')
      .then(data => setItems(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInventory();
  }, []);

  if (loading) return <div>Loading inventory...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Inventory</h1>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-200">
            <tr>
              <th className="px-6 py-3 font-medium text-neutral-500">Product ID</th>
              <th className="px-6 py-3 font-medium text-neutral-500">Total Quantity</th>
              <th className="px-6 py-3 font-medium text-neutral-500">Reserved</th>
              <th className="px-6 py-3 font-medium text-neutral-500">Available</th>
              <th className="px-6 py-3 font-medium text-neutral-500 text-right">Location</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {items.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-8 text-center text-neutral-500">No inventory records found.</td></tr>
            ) : items.map(item => (
              <tr key={item.id} className="hover:bg-neutral-50 transition-colors">
                <td className="px-6 py-4 font-mono text-xs">{item.product_id}</td>
                <td className="px-6 py-4">{item.quantity}</td>
                <td className="px-6 py-4">{item.reserved_quantity}</td>
                <td className="px-6 py-4 font-medium text-black">{item.quantity - item.reserved_quantity}</td>
                <td className="px-6 py-4 text-right text-neutral-500">{item.location || 'Default'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
