"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, ShoppingCart, Key, Settings, BarChart,
  Users, Bell, LogOut, Zap, Menu, X, Box, Search, Image as ImageIcon,
  Tag, BookOpen, Moon, Sun, MessageSquare, Sparkles, Mail, CreditCard
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ToastProvider } from "@/components/ToastProvider";
import { fetchApi } from "@/lib/api";
import CommandPalette from "@/components/CommandPalette";
import SessionWatcher from "@/components/SessionWatcher";

const navItems = [
  { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Analytics", href: "/admin/analytics", icon: BarChart },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Inventory", href: "/admin/inventory", icon: Box },
  { name: "Media", href: "/admin/media", icon: ImageIcon },
  { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { name: "Coupons", href: "/admin/coupons", icon: Tag },
  { name: "Customers", href: "/admin/customers", icon: Users },
  { name: "Marketing", href: "/admin/marketing", icon: Mail },
  { name: "Themes", href: "/admin/themes", icon: Sparkles },
  { name: "Onboarding", href: "/admin/onboarding", icon: Sparkles },
];

const superAdminNavItems = [
  { name: "Command Center", href: "/admin/superadmin", icon: LayoutDashboard },
  { name: "Merchants", href: "/admin/superadmin#merchants", icon: Users },
  { name: "Platform Stats", href: "/admin/superadmin#stats", icon: BarChart },
];

const configItems = [
  { name: "API Keys", href: "/admin/api-keys", icon: Key },
  { name: "API Playground", href: "/admin/playground", icon: Search },
  { name: "API Docs", href: "/admin/api-docs", icon: BookOpen },
  { name: "Notifications", href: "/admin/notifications", icon: Bell },
  { name: "Settings", href: "/admin/settings", icon: Settings },
  { name: "Billing", href: "/admin/settings/billing", icon: CreditCard },
  { name: "Advanced", href: "/admin/settings/advanced", icon: Zap },
];

const superAdminConfigItems = [
  { name: "Global Settings", href: "/admin/superadmin#settings", icon: Settings },
  { name: "Advanced", href: "/admin/settings/advanced", icon: Zap },
];

// Bottom tab bar shows only the 5 most important items on mobile
const mobileTabItems = [
  { name: "Home", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { name: "Analytics", href: "/admin/analytics", icon: BarChart },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

interface Notification { id: string; title: string; message: string; is_read: boolean; created_at: string; }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [merchantName, setMerchantName] = useState("My Store");
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: string; content: string; navigate_to?: string}[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadMerchantInfo = async () => {
    try {
      const data = await fetchApi("/admin/auth/me");
      if (data?.full_name) setMerchantName(data.full_name);
    } catch {}
  };

  const loadNotifications = async () => {
    try {
      const data = await fetchApi("/admin/notifications?limit=10");
      if (Array.isArray(data)) {
        setNotifications(data);
        setUnreadCount(data.filter((n: Notification) => !n.is_read).length);
      }
    } catch {}
  };

  useEffect(() => {
    setTimeout(() => setIsMobileOpen(false), 0);
  }, [pathname]);

  // Restore dark mode preference
  useEffect(() => {
    const saved = localStorage.getItem("darkMode");
    if (saved === "true") {
      setTimeout(() => setIsDarkMode(true), 0);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleDarkMode = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    localStorage.setItem("darkMode", String(next));
    document.documentElement.classList.toggle("dark", next);
  };

  // Auth guard — uses cookies (no localStorage token needed)
  useEffect(() => {
    const isAuthPage = ["/admin/login", "/admin/signup", "/admin/forgot-password"].some(p => pathname?.startsWith(p));
    const isOnboarding = pathname?.startsWith("/admin/onboarding");
    if (isAuthPage || isOnboarding) return;

    // Verify session by calling /me. If it fails (401), redirect to login.
    fetchApi("/admin/auth/me").then((me: { is_superadmin?: boolean; full_name?: string }) => {
      if (me?.full_name) setMerchantName(me.full_name);
      if (me?.is_superadmin) setIsSuperAdmin(true);
      loadNotifications();
    }).catch(() => {
      router.push("/admin/login");
    });
  }, [pathname, router]);

  // WebSocket: real-time new order push notifications
  useEffect(() => {
    // Only attempt WS connection if we are not on an auth page
    const isAuth = ["/admin/login", "/admin/signup", "/admin/forgot-password"].some(p => pathname?.startsWith(p));
    if (isAuth) return;

    let ws: WebSocket | null = null;
    let reconnectTimeout: NodeJS.Timeout;

    const connect = () => {
      // Connect without token in URL; backend will read httpOnly cookie
      ws = new WebSocket(`ws://localhost:8000/ws/merchant`);
      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.event === "new_order") {
            setUnreadCount(prev => prev + 1);
            loadNotifications();
          }
        } catch {}
      };
      ws.onclose = (event) => {
        // If unauthorized (4001), don't reconnect aggressively
        if (event.code === 4001) return;
        // Auto-reconnect after 5 seconds
        reconnectTimeout = setTimeout(connect, 5000);
      };
    };

    connect();
    return () => {
      ws?.close();
      clearTimeout(reconnectTimeout);
    };
  }, [pathname]);




  const markAllRead = async () => {
    try {
      await fetchApi("/admin/notifications/mark-all-read", { method: "POST" });
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch {}
  };

  const handleLogout = () => {
    // Call backend to clear httpOnly cookies
    fetchApi("/admin/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/admin/login");
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", content: msg }]);
    setChatLoading(true);
    try {
      const resp = await fetchApi("/admin/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message: msg, context: "admin" }),
      });
      setChatMessages(prev => [...prev, { role: "assistant", content: resp.reply, navigate_to: resp.navigate_to }]);
      if (resp.navigate_to) {
        setTimeout(() => router.push(resp.navigate_to), 1500);
      }
    } catch {
      setChatMessages(prev => [...prev, { role: "assistant", content: "I'm having trouble connecting. Please try again." }]);
    } finally {
      setChatLoading(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const isAuthPage = ["/admin/login", "/admin/signup", "/admin/forgot-password"].some(p => pathname?.startsWith(p));
  if (isAuthPage) {
    return (
      <ToastProvider>
        <div className={`min-h-screen font-sans ${isDarkMode ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-900"}`}>
          {children}
        </div>
      </ToastProvider>
    );
  }

  const isResetPage = pathname?.startsWith("/admin/reset-password");
  if (isResetPage) {
    return <ToastProvider><div className="min-h-screen font-sans bg-slate-50">{children}</div></ToastProvider>;
  }

  // Onboarding page: full-screen, no sidebar
  const isOnboardingPage = pathname?.startsWith("/admin/onboarding");
  if (isOnboardingPage) {
    return <ToastProvider><div className="min-h-screen font-sans">{children}</div></ToastProvider>;
  }

  return (
    <ToastProvider>
      <div className={`min-h-screen flex ${isDarkMode ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-900"} font-sans`}>
        <CommandPalette />
        <SessionWatcher />
        {/* Mobile Sidebar Overlay */}
        {isMobileOpen && (
          <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsMobileOpen(false)} />
        )}

        {/* Sidebar — hidden on mobile, replaced by bottom tab bar */}
        <aside className={`
          fixed lg:sticky top-0 h-screen z-50 w-64 flex flex-col transition-transform duration-300 ease-in-out border-r
          ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}
          ${isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}>
          {/* Logo + Merchant Name */}
          <div className={`h-16 flex items-center justify-between px-5 shrink-0 border-b ${isDarkMode ? "border-slate-800" : "border-slate-100"}`}>
            <Link href="/admin/dashboard" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-lg flex items-center justify-center shadow-sm">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-lg tracking-tight">TradePilot</span>
            </Link>
            <button onClick={() => setIsMobileOpen(false)} className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Merchant name pill */}
          <div className={`px-4 py-3 shrink-0 border-b ${isDarkMode ? "border-slate-800" : "border-slate-100"}`}>
            <Link href="/admin/settings" className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${isDarkMode ? "hover:bg-slate-800" : "hover:bg-slate-50"}`}>
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {merchantName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className={`text-xs font-semibold truncate ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>{merchantName}</p>
                <p className={`text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>
                  {isSuperAdmin ? "Super Admin" : "Merchant Admin"}
                </p>
              </div>
            </Link>
          </div>

          {/* Nav Links */}
          <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
            <div>
              <div className={`px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? "text-slate-600" : "text-slate-400"}`}>Overview</div>
              <div className="space-y-0.5">
                {(isSuperAdmin ? superAdminNavItems : navItems).map((item) => {
                  const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
                  return (
                    <Link key={item.name} href={item.href} className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? isDarkMode ? "bg-indigo-500/15 text-indigo-400 shadow-sm" : "bg-indigo-50 text-indigo-700"
                        : isDarkMode ? "text-slate-400 hover:bg-slate-800 hover:text-slate-200" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}>
                      <item.icon className={`w-4 h-4 shrink-0 ${isActive ? "text-indigo-500" : ""}`} />
                      {item.name}
                      {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-500" />}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <div className={`px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? "text-slate-600" : "text-slate-400"}`}>Configuration</div>
              <div className="space-y-0.5">
                {(isSuperAdmin ? superAdminConfigItems : configItems).map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link key={item.name} href={item.href} className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? isDarkMode ? "bg-indigo-500/15 text-indigo-400" : "bg-indigo-50 text-indigo-700"
                        : isDarkMode ? "text-slate-400 hover:bg-slate-800 hover:text-slate-200" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}>
                      <item.icon className={`w-4 h-4 shrink-0 ${isActive ? "text-indigo-500" : ""}`} />
                      {item.name}
                      {item.name === "Notifications" && unreadCount > 0 && (
                        <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{unreadCount}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`p-3 shrink-0 border-t ${isDarkMode ? "border-slate-800" : "border-slate-200"} space-y-1`}>
            <button onClick={toggleDarkMode} className={`flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isDarkMode ? "text-slate-400 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"}`}>
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {isDarkMode ? "Light Mode" : "Dark Mode"}
            </button>
            <button onClick={handleLogout} className={`flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isDarkMode ? "text-red-400 hover:bg-red-500/10" : "text-red-500 hover:bg-red-50"}`}>
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
          {/* Topbar */}
          <header className={`h-14 lg:h-16 flex items-center justify-between px-4 lg:px-6 border-b shrink-0 sticky top-0 z-30 ${isDarkMode ? "bg-slate-900/95 border-slate-800 backdrop-blur" : "bg-white/95 border-slate-200 backdrop-blur"}`}>
            <div className="flex items-center gap-3 lg:hidden">
              <button onClick={() => setIsMobileOpen(true)} className={`p-2 -ml-1 rounded-lg ${isDarkMode ? "text-slate-400 hover:bg-slate-800" : "text-slate-500 hover:bg-slate-100"}`}>
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-md flex items-center justify-center">
                  <Zap className="w-3 h-3 text-white" />
                </div>
                <span className="font-bold text-sm tracking-tight">TradePilot</span>
              </div>
            </div>

            <div className="hidden lg:flex items-center">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" placeholder="Search orders, products..." className={`pl-9 pr-4 py-1.5 rounded-lg border text-sm w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all ${isDarkMode ? "bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500" : "bg-slate-50 border-slate-200 placeholder:text-slate-400"}`} />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Dark mode toggle (desktop) */}
              <button onClick={toggleDarkMode} className={`hidden lg:flex p-2 rounded-lg transition-colors ${isDarkMode ? "text-slate-400 hover:bg-slate-800" : "text-slate-500 hover:bg-slate-100"}`}>
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Notifications */}
              <div className="relative">
                <button onClick={() => { setShowNotifications(!showNotifications); if (!showNotifications) loadNotifications(); }}
                  className={`p-2 rounded-lg relative transition-colors ${isDarkMode ? "text-slate-400 hover:bg-slate-800" : "text-slate-500 hover:bg-slate-100"}`}>
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[9px] text-white font-bold">{unreadCount}</span>
                  )}
                </button>

                {showNotifications && (
                  <div className={`absolute right-0 mt-2 w-80 rounded-xl shadow-xl border overflow-hidden z-50 ${isDarkMode ? "bg-slate-800 border-slate-700" : "bg-white border-slate-200"}`}>
                    <div className={`px-4 py-3 border-b flex items-center justify-between ${isDarkMode ? "border-slate-700" : "border-slate-100"}`}>
                      <span className="text-sm font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button onClick={markAllRead} className="text-xs text-indigo-500 hover:text-indigo-600 font-medium">Mark all read</button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {notifications.length > 0 ? notifications.map((n) => (
                        <div key={n.id} className={`px-4 py-3 border-b last:border-0 cursor-pointer transition-colors ${isDarkMode ? "border-slate-700 hover:bg-slate-750" : "border-slate-50 hover:bg-slate-50"} ${!n.is_read ? (isDarkMode ? "bg-indigo-500/5" : "bg-indigo-50/50") : ""}`}>
                          <p className="text-xs font-semibold mb-0.5">{n.title}</p>
                          <p className={`text-xs ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>{n.message}</p>
                        </div>
                      )) : (
                        <div className="p-8 text-center">
                          <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                          <p className="text-sm text-slate-400">No notifications yet</p>
                        </div>
                      )}
                    </div>
                    <Link href="/admin/notifications" onClick={() => setShowNotifications(false)} className={`block p-3 text-center text-xs font-medium text-indigo-600 hover:text-indigo-700 border-t ${isDarkMode ? "border-slate-700 bg-slate-900" : "border-slate-100 bg-slate-50"}`}>
                      View all →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Page Content */}
          <div className="flex-1 overflow-auto p-4 md:p-6 lg:p-8">{children}</div>
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
          <div className="flex items-center justify-around h-16 px-2">
            {mobileTabItems.map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
              return (
                <Link key={item.name} href={item.href} className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl flex-1 transition-all ${isActive ? (isDarkMode ? "text-indigo-400" : "text-indigo-600") : (isDarkMode ? "text-slate-500" : "text-slate-400")}`}>
                  <item.icon className={`w-5 h-5 ${isActive ? "scale-110" : ""} transition-transform`} />
                  <span className="text-[10px] font-medium">{item.name}</span>
                  {isActive && <span className="absolute bottom-1 w-1 h-1 rounded-full bg-indigo-500" />}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* TradePilot AI Chatbot */}
        <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50">
          {showChatbot && (
            <div className={`absolute bottom-14 right-0 w-80 lg:w-96 rounded-2xl shadow-2xl border overflow-hidden flex flex-col ${isDarkMode ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200"}`} style={{ height: "420px" }}>
              {/* Chat header */}
              <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white shrink-0">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">TradePilot AI</p>
                  <p className="text-[10px] opacity-75">Ask me anything about TradePilot</p>
                </div>
                <button onClick={() => setShowChatbot(false)} className="ml-auto p-1 hover:bg-white/20 rounded-lg transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {chatMessages.length === 0 && (
                  <div className={`text-center py-6 ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>
                    <Zap className="w-8 h-8 mx-auto mb-2 text-indigo-400" />
                    <p className="text-xs font-medium">Hi! I&apos;m TradePilot AI.</p>
                    <p className="text-xs mt-1">Ask me how to get API keys, add products, manage orders, and more.</p>
                  </div>
                )}
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-indigo-600 text-white rounded-br-sm"
                        : isDarkMode ? "bg-slate-800 text-slate-200 rounded-bl-sm" : "bg-slate-100 text-slate-800 rounded-bl-sm"
                    }`}>
                      {msg.content}
                      {msg.navigate_to && (
                        <p className="text-[10px] mt-1 opacity-75">↗ Navigating to {msg.navigate_to}...</p>
                      )}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className={`px-3 py-2 rounded-xl rounded-bl-sm text-xs ${isDarkMode ? "bg-slate-800" : "bg-slate-100"}`}>
                      <span className="flex gap-1 items-center">
                        <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input */}
              <div className={`p-3 border-t shrink-0 ${isDarkMode ? "border-slate-700" : "border-slate-100"}`}>
                <div className="flex gap-2">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendChatMessage()}
                    placeholder="Ask anything..."
                    className={`flex-1 px-3 py-2 text-xs rounded-lg border outline-none focus:ring-2 focus:ring-indigo-500/50 ${isDarkMode ? "bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500" : "bg-slate-50 border-slate-200"}`}
                  />
                  <button onClick={sendChatMessage} disabled={chatLoading} className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50">
                    Send
                  </button>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={() => setShowChatbot(!showChatbot)}
            className="w-12 h-12 lg:w-14 lg:h-14 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl shadow-lg flex items-center justify-center text-white hover:shadow-indigo-500/30 transition-all hover:scale-105 active:scale-95"
          >
            {showChatbot ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
          </button>
        </div>

      </div>
    </ToastProvider>
  );
}
