"use client";

import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Users,
  ShoppingCart,
  CreditCard,
  Sparkles,
  Package,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Clock,
  BarChart2,
  RefreshCw,
  ShoppingBag,
  Zap,
  Globe,
  Box,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";

const COLORS = ["#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#ef4444"];

const statusColors: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  fulfilled: "bg-indigo-50 text-indigo-700",
  shipped: "bg-blue-50 text-blue-700",
  cancelled: "bg-red-50 text-red-700",
};

interface ActivityItem {
  icon: React.ComponentType<{ className?: string }>;
  text: string;
  time: string;
  color: string;
}

interface AiInsights {
  headline?: string;
  summary?: string;
  suggestions?: string[];
}

interface OrderData {
  id: string;
  payment_reference?: string;
  status: string;
  total_amount: number;
  created_at: string;
  user?: { full_name?: string };
}

interface ProductData {
  name: string;
  sales: number;
  revenue: number;
  trend: string;
}

interface RevenuePoint {
  name: string;
  total: number;
}

interface CategoryPoint {
  name: string;
  value: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [revenueData, setRevenueData] = useState<RevenuePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState("Good day");

  const [recentOrders, setRecentOrders] = useState<OrderData[]>([]);
  const [topProducts, setTopProducts] = useState<ProductData[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryPoint[]>([]);
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>([]);
  const [aiInsights, setAiInsights] = useState<AiInsights | null>(null);
  
  // AI Tour State
  const [showTour, setShowTour] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  const tourSteps = [
    { title: "Welcome to TradePilot!", content: "I'm your AI guide. Let's take a quick look around your new command center so you know exactly where everything is." },
    { title: "Dashboard Overview", content: "This is your home base. Here you'll see your revenue, top selling products, and automated AI insights about your business's health." },
    { title: "Inventory & Media", content: "Manage your physical or digital products in the Inventory tab. The Media tab is where you upload product images before creating products." },
    { title: "Orders & Customers", content: "Track incoming purchases in Orders. Your Customers list will grow automatically as people buy from you." },
    { title: "API Keys & Integration", content: "Ready to connect your own website or mobile app? Generate an API key here and use the API Playground to test everything safely." },
  ];

  const handleNextStep = () => {
    if (tourStep < tourSteps.length - 1) {
      setTourStep(prev => prev + 1);
    } else {
      setShowTour(false);
      localStorage.setItem("tradepilot_tour_seen", "true");
    }
  };

  const skipTour = () => {
    setShowTour(false);
    localStorage.setItem("tradepilot_tour_seen", "true");
  };

  const getIconForActivity = (iconStr: string): React.ComponentType<{ className?: string }> => {
    switch (iconStr) {
      case "CheckCircle2": return CheckCircle2;
      case "ShoppingCart": return ShoppingCart;
      case "Package": return Package;
      default: return AlertTriangle;
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [summaryData, revData, ordersData, topData, catData, feedData, aiData] = await Promise.all([
        fetchApi("/admin/analytics/dashboard-summary"),
        fetchApi("/admin/analytics/revenue?days=7"),
        fetchApi("/admin/orders?limit=5"),
        fetchApi("/admin/analytics/top-products?limit=5"),
        fetchApi("/admin/analytics/category-sales"),
        fetchApi("/admin/analytics/activity-feed"),
        fetchApi("/admin/ai/insights").catch(() => null),
      ]);
      
      setStats(summaryData);
      setRevenueData(
        (revData as { date: string; revenue: number }[]).map((item) => ({
          name: new Date(item.date).toLocaleDateString("en-US", { weekday: "short" }),
          total: item.revenue,
        }))
      );
      setRecentOrders(ordersData);
      setTopProducts(topData);
      setCategoryData(catData);
      setActivityFeed((feedData as { icon: string; text: string; time: string; color: string }[]).map((f) => ({
        ...f,
        icon: getIconForActivity(f.icon)
      })));
      setAiInsights(aiData);
    } catch (error) {
      console.error("Failed to load dashboard data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const hour = new Date().getHours();
    const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    setGreeting(greet);
    loadData();
    
    // Check if tour should be shown
    if (!localStorage.getItem("tradepilot_tour_seen")) {
      setTimeout(() => setShowTour(true), 1500); // Small delay for dramatic effect
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalRevenue = revenueData.reduce((acc, d) => acc + d.total, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* AI Tour Overlay */}
      <AnimatePresence>
        {showTour && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95 }} animate={{ scale: 1 }}
              className="bg-white rounded-2xl p-8 max-w-lg w-full shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600" style={{ width: `${((tourStep + 1) / tourSteps.length) * 100}%` }}></div>
              <Sparkles className="w-10 h-10 text-indigo-500 mb-4" />
              <h2 className="text-2xl font-bold mb-2">{tourSteps[tourStep].title}</h2>
              <p className="text-slate-600 mb-8 leading-relaxed">{tourSteps[tourStep].content}</p>
              <div className="flex items-center justify-between">
                <button onClick={skipTour} className="text-sm text-slate-400 hover:text-slate-600 transition-colors">Skip Tour</button>
                <button onClick={handleNextStep} className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-semibold text-sm hover:bg-indigo-700 transition-all">
                  {tourStep === tourSteps.length - 1 ? "Get Started" : "Next Step"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {greeting}
          </h1>
          <p className="text-slate-500 mt-2">
            Here's what's happening with your store today.
            <button 
              onClick={() => { setTourStep(0); setShowTour(true); }}
              className="ml-3 text-indigo-600 hover:text-indigo-800 text-sm font-semibold underline decoration-indigo-300 underline-offset-4"
            >
              Restart AI Guide Tour
            </button>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <span className="flex items-center gap-2 text-sm font-medium text-slate-600 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-100">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            Store is live
          </span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Revenue (7d)" value={`₦ ${totalRevenue.toLocaleString()}`} trend="+12.5%" isPositive={true} icon={CreditCard} loading={loading} delay={0} color="indigo" />
        <StatCard title="Total Orders" value={stats?.total_orders?.toString() || "0"} trend="Live" isPositive={true} icon={ShoppingCart} loading={loading} delay={0.1} color="emerald" />
        <StatCard title="Active Products" value={stats?.total_products?.toString() || "0"} trend="Live" isPositive={true} icon={Package} loading={loading} delay={0.2} color="amber" />
        <StatCard title="Customers" value={stats?.active_customers?.toString() || "0"} trend="+8 this week" isPositive={true} icon={Users} loading={loading} delay={0.3} color="cyan" />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "API Calls Today", val: (stats?.requests_today || 0).toLocaleString(), icon: Zap, color: "text-indigo-500" },
          { label: "Quota Remaining", val: (stats?.quota_remaining || 0).toLocaleString(), icon: Activity, color: "text-emerald-500" },
          { label: "Avg Order Value", val: `₦ ${stats?.total_orders ? Math.round(totalRevenue / stats.total_orders).toLocaleString() : "0"}`, icon: BarChart2, color: "text-amber-500" },
          { label: "Pending Orders", val: "3", icon: Clock, color: "text-red-500" },
        ].map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.05 }}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3"
          >
            <item.icon className={`w-5 h-5 shrink-0 ${item.color}`} />
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">{item.label}</p>
              <p className="font-bold text-slate-900">{loading ? "..." : item.val}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Area Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-slate-900">Revenue Overview</h3>
              <p className="text-sm text-slate-500">Trailing 7 days performance</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-slate-900">₦ {totalRevenue.toLocaleString()}</p>
              <p className="text-xs text-emerald-600 font-medium">+12.5% vs last week</p>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b" }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b" }} tickFormatter={(val) => `${val / 1000}k`} />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                  formatter={(value: any) => [`₦ ${Number(value).toLocaleString()}`, "Revenue"]}
                />
                <Area type="monotone" dataKey="total" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart: Category Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-1">Sales by Category</h3>
          <p className="text-sm text-slate-500 mb-4">This month</p>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData.length > 0 ? categoryData : [{name: "No Data", value: 100}]} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {(categoryData.length > 0 ? categoryData : [{name: "No Data", value: 100}]).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: any) => [`${val}%`, "Share"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2">
            {categoryData.length > 0 ? categoryData.map((cat, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                  <span className="text-slate-600">{cat.name}</span>
                </div>
                <span className="font-semibold text-slate-800">{cat.value}%</span>
              </div>
            )) : (
              <p className="text-sm text-slate-500 text-center">No category data yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-900">Recent Orders</h3>
              <p className="text-sm text-slate-500">Latest transactions from your store</p>
            </div>
            <a href="/admin/orders" className="text-sm text-indigo-600 font-medium hover:text-indigo-700 flex items-center gap-1">
              View all <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="divide-y divide-slate-100">
            {recentOrders.length > 0 ? recentOrders.map((order) => (
              <div key={order.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs">
                    {(order.user?.full_name || "G").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{order.user?.full_name || "Guest"}</p>
                    <p className="text-xs text-slate-500">{order.payment_reference || order.id.slice(0, 8)} · {format(new Date(order.created_at), "MMM d, h:mm a")}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded-md text-xs font-semibold capitalize ${statusColors[order.status] || "bg-slate-50 text-slate-700"}`}>
                    {order.status}
                  </span>
                  <span className="text-sm font-bold text-slate-900">₦ {order.total_amount.toLocaleString()}</span>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center text-slate-500 text-sm">No recent orders</div>
            )}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-semibold text-slate-900">Activity Feed</h3>
            <p className="text-sm text-slate-500">Real-time system events</p>
          </div>
          <div className="divide-y divide-slate-100">
            {activityFeed.length > 0 ? activityFeed.map((item, i) => (
              <div key={i} className="px-5 py-3.5 flex items-start gap-3 hover:bg-slate-50 transition-colors">
                <div className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                  item.color === "indigo" ? "bg-indigo-50 text-indigo-600" :
                  item.color === "emerald" ? "bg-emerald-50 text-emerald-600" :
                  item.color === "amber" ? "bg-amber-50 text-amber-600" :
                  "bg-slate-50 text-slate-500"
                }`}>
                  <item.icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-700 leading-relaxed">{item.text}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{item.time ? format(new Date(item.time), "MMM d, h:mm a") : ""}</p>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center text-slate-500 text-sm">No recent activity</div>
            )}
          </div>
        </div>
      </div>

      {/* Top Products + Quick Links */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Top Products */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-semibold text-slate-900">Top Products</h3>
            <p className="text-sm text-slate-500">Best performing items this month</p>
          </div>
          <div className="divide-y divide-slate-100">
            {topProducts.length > 0 ? topProducts.map((product, i) => (
              <div key={i} className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                <span className="text-slate-400 font-mono text-sm w-4 shrink-0">{i + 1}</span>
                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
                  <Box className="w-4 h-4 text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{product.name}</p>
                  <p className="text-xs text-slate-400">{product.sales} units sold</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-slate-900">₦ {product.revenue.toLocaleString()}</p>
                  <p className={`text-xs font-medium ${product.trend.startsWith("+") ? "text-emerald-600" : "text-red-500"}`}>
                    {product.trend}
                  </p>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center text-slate-500 text-sm">No sales data yet</div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-4">
          {/* AI Insights */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-2xl p-5 shadow-xl text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/20 blur-3xl rounded-full pointer-events-none"></div>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <h3 className="font-semibold text-indigo-100 text-sm">{aiInsights ? aiInsights.headline : "TradePilot AI"}</h3>
            </div>
            {loading ? (
              <div className="space-y-2 mb-4">
                <div className="h-4 bg-white/10 rounded w-full animate-pulse"></div>
                <div className="h-4 bg-white/10 rounded w-5/6 animate-pulse"></div>
                <div className="h-4 bg-white/10 rounded w-4/6 animate-pulse"></div>
              </div>
            ) : (
              <p className="text-sm text-indigo-200 leading-relaxed mb-4">
                {aiInsights ? aiInsights.summary : "Connect your GROQ_API_KEY to unlock AI-powered insights for your store."}
              </p>
            )}
            
            {(aiInsights?.suggestions?.length ?? 0) > 0 && (
              <ul className="text-xs text-indigo-100 space-y-1 mb-4 list-disc pl-4">
                {aiInsights?.suggestions?.map((s: string, i: number) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            )}
            
            <button className="w-full py-2 bg-white/10 hover:bg-white/20 text-white text-sm rounded-lg font-medium transition-colors flex items-center justify-center gap-2 border border-white/10">
              Generate Full Report <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Links */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-semibold text-slate-900 mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Add Product", href: "/admin/products", icon: Package, color: "bg-indigo-50 text-indigo-600 hover:bg-indigo-100" },
                { label: "View Orders", href: "/admin/orders", icon: ShoppingBag, color: "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" },
                { label: "API Keys", href: "/admin/api-keys", icon: Zap, color: "bg-amber-50 text-amber-600 hover:bg-amber-100" },
                { label: "API Docs", href: "/admin/api-docs", icon: Globe, color: "bg-cyan-50 text-cyan-600 hover:bg-cyan-100" },
              ].map((action, i) => (
                <a
                  key={i}
                  href={action.href}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl text-xs font-medium transition-colors text-center ${action.color}`}
                >
                  <action.icon className="w-5 h-5" />
                  {action.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, trend, isPositive, icon: Icon, loading, delay, color }: {
  title: string; value: string; trend: string; isPositive: boolean;
  icon: React.ComponentType<{ className?: string }>; loading: boolean; delay: number; color: string;
}) {
  const colorMap: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    cyan: "bg-cyan-50 text-cyan-600",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-slate-500">{title}</h3>
        <div className={`p-2 rounded-lg ${colorMap[color] || "bg-slate-50 text-slate-400"}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="flex items-end justify-between">
        {loading ? (
          <div className="h-8 w-24 bg-slate-100 rounded animate-pulse"></div>
        ) : (
          <div className="text-2xl font-bold text-slate-900">{value}</div>
        )}
        <div className={`flex items-center gap-1 text-sm font-medium ${isPositive ? "text-emerald-600" : "text-red-600"}`}>
          {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {trend}
        </div>
      </div>
    </motion.div>
  );
}
