"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Package, ShoppingCart, BarChart, Key, ChevronRight,
  CheckCircle2, ArrowRight, Sparkles, Users,
  BookOpen, Bell, Layers,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const steps = [
  {
    id: "welcome",
    emoji: "👋",
    title: "Welcome to TradePilot!",
    subtitle: "Your AI-powered eCommerce command center",
    color: "from-indigo-500 to-violet-600",
    content: `Think of TradePilot as the brain behind your online store. Whether you sell clothes, electronics, food, or anything else — TradePilot gives you a single place to manage everything.

You don&apos;t need to be technical at all! This quick tour will show you exactly what each section does and what you should do first.

Let&apos;s get you set up in 5 minutes! 🚀`,
    action: "Start Tour",
    icon: Sparkles,
  },
  {
    id: "products",
    emoji: "📦",
    title: "Step 1 — Add Your Products",
    subtitle: "Your catalog is the foundation of everything",
    color: "from-amber-500 to-orange-500",
    content: `The **Products** section is where you list everything you sell. Think of it like your shop&apos;s shelves.

**What to do first:**
→ Click "Products" in the sidebar
→ Click the "Add Product" button
→ Fill in the name, price, description, and upload a photo
→ If your product comes in sizes or colors, use the **Variants** feature`,
    action: "Got it, next!",
    icon: Package,
    href: "/admin/products",
    linkLabel: "Go to Products →",
  },
  {
    id: "inventory",
    emoji: "🏭",
    title: "Step 2 — Track Your Stock",
    subtitle: "Never accidentally sell something you don't have",
    color: "from-emerald-500 to-teal-500",
    content: `The **Inventory** section automatically tracks how many units you have for each product.

**How it works:**
→ When a customer places an order, the stock count goes down automatically
→ When stock gets low, you&apos;ll get a warning notification
→ You can manually adjust stock anytime after restocking

**What to do:** After adding your products, set the initial stock quantity for each one.`,
    action: "Understood!",
    icon: Layers,
    href: "/admin/inventory",
    linkLabel: "Check Inventory →",
  },
  {
    id: "orders",
    emoji: "🛒",
    title: "Step 3 — Manage Your Orders",
    subtitle: "See every purchase in real-time",
    color: "from-blue-500 to-cyan-500",
    content: `The **Orders** section shows every purchase a customer makes from your store in real time.

**For each order you can:**
→ See what was ordered, by whom, and for how much
→ Update the status: Pending → Paid → Shipped → Delivered
→ Issue refunds if needed
→ Add internal notes to yourself

**What to do:** Test it by placing a test order using the "Test Mode" toggle in Settings.`,
    action: "Makes sense!",
    icon: ShoppingCart,
    href: "/admin/orders",
    linkLabel: "View Orders →",
  },
  {
    id: "analytics",
    emoji: "📊",
    title: "Step 4 — Watch Your Business Grow",
    subtitle: "Data-driven decisions made simple",
    color: "from-purple-500 to-pink-500",
    content: `The **Analytics** section shows you charts about how your business is performing.

**You can see:**
→ How much revenue you&apos;ve made this week or month
→ Which products are your best sellers
→ Which categories generate the most sales
→ A live feed of all activity in your store

No spreadsheets needed! TradePilot collects all this data for you automatically.`,
    action: "Love it!",
    icon: BarChart,
    href: "/admin/analytics",
    linkLabel: "See Analytics →",
  },
  {
    id: "api",
    emoji: "🔑",
    title: "Step 5 — Connect Your Website",
    subtitle: "Link TradePilot to your storefront",
    color: "from-slate-600 to-slate-800",
    content: `**API Keys** are like a special password your website uses to securely communicate with TradePilot.

**Your website can:**
→ Show your product catalog to shoppers
→ Create orders when customers buy
→ Check inventory levels in real-time

**What to do:**
→ Go to **API Keys** in the sidebar
→ Copy your **Live Secret Key**
→ Share it with your developer or paste it into your website settings
→ Check **API Docs** for the full integration guide`,
    action: "Ready!",
    icon: Key,
    href: "/admin/api-keys",
    linkLabel: "Get API Keys →",
  },
  {
    id: "ai",
    emoji: "🤖",
    title: "Meet Your AI Assistant",
    subtitle: "Your 24/7 business advisor — powered by AI",
    color: "from-indigo-600 to-violet-700",
    content: `TradePilot has a built-in AI that helps you make smarter business decisions.

**The AI chatbot (bottom-right corner) can:**
→ Tell you which products to restock before they run out
→ Suggest what to do if orders are slowing down
→ Answer any question about how TradePilot works
→ Navigate you to the right page automatically

The **AI Insights** card on your Dashboard gives you a daily business summary — like having a business analyst on call, 24/7, completely free.`,
    action: "Amazing!",
    icon: Sparkles,
  },
  {
    id: "done",
    emoji: "🎉",
    title: "You&apos;re All Set!",
    subtitle: "TradePilot is ready to grow your business",
    color: "from-emerald-500 to-green-600",
    content: `Here&apos;s a quick recap of what to do first:

→ Add your products (Products section)
→ Set stock quantities (Inventory section)
→ Get your API key and share with your developer
→ Test an order using Test Mode in Settings
→ Watch your revenue on the Dashboard

If you ever get stuck, click the AI chatbot button at the bottom-right and ask anything. It&apos;s there to help you 24/7!`,
    action: "Go to Dashboard!",
    icon: CheckCircle2,
    href: "/admin/dashboard",
  },
];

const sectionCards = [
  { icon: Package, label: "Products", desc: "Your product catalog", color: "bg-amber-50 text-amber-600", href: "/admin/products" },
  { icon: Layers, label: "Inventory", desc: "Stock management", color: "bg-emerald-50 text-emerald-600", href: "/admin/inventory" },
  { icon: ShoppingCart, label: "Orders", desc: "Customer purchases", color: "bg-blue-50 text-blue-600", href: "/admin/orders" },
  { icon: BarChart, label: "Analytics", desc: "Revenue & insights", color: "bg-purple-50 text-purple-600", href: "/admin/analytics" },
  { icon: Users, label: "Customers", desc: "Your buyer list", color: "bg-pink-50 text-pink-600", href: "/admin/customers" },
  { icon: Key, label: "API Keys", desc: "Connect your website", color: "bg-slate-100 text-slate-600", href: "/admin/api-keys" },
  { icon: BookOpen, label: "API Docs", desc: "Integration guide", color: "bg-cyan-50 text-cyan-600", href: "/admin/api-docs" },
  { icon: Bell, label: "Notifications", desc: "Store alerts", color: "bg-red-50 text-red-600", href: "/admin/notifications" },
];

function parseContent(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    if (line.startsWith("**") && line.endsWith("**")) {
      return <p key={i} className="font-bold text-slate-900 mt-3 mb-1">{line.slice(2, -2)}</p>;
    }
    if (line.startsWith("→")) {
      return <p key={i} className="ml-3 text-slate-600 text-sm leading-relaxed">{line}</p>;
    }
    if (line === "") return <div key={i} className="h-1" />;
    const parts = line.split(/\*\*(.+?)\*\*/g);
    return (
      <p key={i} className="text-slate-600 text-sm leading-relaxed">
        {parts.map((part, j) => j % 2 === 1 ? <strong key={j} className="text-slate-900">{part}</strong> : part)}
      </p>
    );
  });
}

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const router = useRouter();

  const step = steps[currentStep];
  const isLast = currentStep === steps.length - 1;

  const handleAction = () => {
    if (isLast) {
      localStorage.setItem("onboarding_done", "true");
      router.push("/admin/dashboard");
      return;
    }
    setCompleted((prev) => [...prev, currentStep]);
    setCurrentStep((prev) => prev + 1);
  };

  const handleSkip = () => {
    localStorage.setItem("onboarding_done", "true");
    router.push("/admin/dashboard");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-violet-50/30 flex flex-col items-center justify-center p-4 font-sans">
      {/* Progress dots */}
      <div className="flex items-center gap-2 mb-8">
        {steps.map((s, i) => (
          <button
            key={i}
            onClick={() => setCurrentStep(i)}
            className={`transition-all duration-300 rounded-full ${
              i === currentStep
                ? "w-8 h-2.5 bg-indigo-600"
                : completed.includes(i)
                ? "w-2.5 h-2.5 bg-indigo-300"
                : "w-2.5 h-2.5 bg-slate-200"
            }`}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-2xl"
        >
          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
            {/* Header gradient */}
            <div className={`bg-gradient-to-br ${step.color} p-8 text-white text-center relative overflow-hidden`}>
              <div className="absolute inset-0 opacity-10">
                <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full bg-white" />
                <div className="absolute -bottom-12 -left-6 w-32 h-32 rounded-full bg-white" />
              </div>
              <div className="relative">
                <div className="text-5xl mb-3">{step.emoji}</div>
                <h1 className="text-2xl font-bold mb-1">{step.title}</h1>
                <p className="text-white/80 text-sm">{step.subtitle}</p>
              </div>
            </div>

            {/* Content */}
            <div className="p-8">
              <div className="space-y-1 mb-8">
                {parseContent(step.content)}
              </div>

              {/* Section overview on last step */}
              {step.id === "done" && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
                  {sectionCards.map((card) => (
                    <a
                      key={card.label}
                      href={card.href}
                      className="flex flex-col items-center gap-1.5 p-3 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/50 transition-all text-center group"
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.color} group-hover:scale-110 transition-transform`}>
                        <card.icon className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{card.label}</p>
                      <p className="text-[10px] text-slate-400">{card.desc}</p>
                    </a>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between">
                <div>
                  {"href" in step && step.href && (
                    <a
                      href={step.href}
                      className="text-indigo-600 text-sm font-medium hover:text-indigo-700 flex items-center gap-1"
                    >
                      {step.linkLabel} <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {!isLast && (
                    <button
                      onClick={handleSkip}
                      className="text-sm text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      Skip tour
                    </button>
                  )}
                  <button
                    onClick={handleAction}
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white transition-all hover:scale-105 active:scale-95 shadow-lg bg-gradient-to-r ${step.color}`}
                  >
                    {step.action}
                    {!isLast && <ChevronRight className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 mt-4">
            Step {currentStep + 1} of {steps.length} &middot; TradePilot Onboarding
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur rounded-full border border-indigo-100 text-xs text-slate-600 shadow-sm">
        <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
        <span>Powered by TradePilot AI — ask your AI assistant anything after setup</span>
      </div>
    </div>
  );
}
