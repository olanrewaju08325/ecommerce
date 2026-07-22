'use client';

import { useEffect, useState } from 'react';
import { fetchApi } from '@/lib/api';
import Link from 'next/link';

interface DashboardSummary {
  requests_today: number;
  requests_this_month: number;
  quota_remaining: number;
  total_products: number;
  total_orders: number;
  pending_payments: number;
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApi('/admin/analytics/dashboard-summary')
      .then(data => setSummary(data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="animate-pulse flex space-x-4"><div className="flex-1 space-y-4 py-1"><div className="h-4 bg-neutral-200 rounded w-3/4"></div><div className="space-y-2"><div className="h-4 bg-neutral-200 rounded"></div><div className="h-4 bg-neutral-200 rounded w-5/6"></div></div></div></div>;

  if (!summary) return <div>Failed to load dashboard data.</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <div className="text-sm text-neutral-500">
          Quota Remaining: <span className="font-medium text-black">{summary.quota_remaining}</span> requests
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Revenue" value="NGN --" subtitle="Analytics coming soon" icon="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        <StatCard title="Total Orders" value={summary.total_orders.toString()} subtitle={`${summary.pending_payments} pending payments`} icon="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2 M15 2H9a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1z" />
        <StatCard title="Active Products" value={summary.total_products.toString()} subtitle="In your catalog" icon="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">API Usage</h2>
          <div className="space-y-4">
            <div>
              <div className="text-sm text-neutral-500">Today</div>
              <div className="text-2xl font-semibold">{summary.requests_today}</div>
            </div>
            <div>
              <div className="text-sm text-neutral-500">This Month</div>
              <div className="text-2xl font-semibold">{summary.requests_this_month}</div>
            </div>
          </div>
        </div>
        
        <div className="bg-neutral-900 text-white p-6 rounded-2xl border border-neutral-800 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold mb-2">Need help?</h2>
            <p className="text-neutral-400 text-sm leading-relaxed">
              Our AI is here to help you generate product descriptions, summarize your orders, and provide financial insights.
            </p>
          </div>
          <Link href="/admin/products" className="mt-4 bg-white text-black text-center py-2 rounded-lg text-sm font-medium hover:bg-neutral-100 transition-colors">
            Try AI Product Descriptions →
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon }: { title: string, value: string, subtitle: string, icon: string }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <h3 className="text-sm font-medium text-neutral-500">{title}</h3>
        <svg className="w-5 h-5 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={icon} />
        </svg>
      </div>
      <div className="mt-4">
        <div className="text-3xl font-bold tracking-tight">{value}</div>
        <div className="text-sm text-neutral-500 mt-1">{subtitle}</div>
      </div>
    </div>
  );
}
