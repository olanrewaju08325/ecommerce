"use client";

import Link from "next/link";
import { Check, Zap, HelpCircle } from "lucide-react";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-indigo-600 selection:text-white pb-24">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">TradePilot</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link href="/" className="text-slate-600 hover:text-indigo-600">
              Home
            </Link>
            <Link href="/docs" className="text-slate-600 hover:text-indigo-600">
              Docs
            </Link>
            <Link
              href="/admin/signup"
              className="bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 shadow-sm"
            >
              Sign In
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <div className="py-24 px-6 text-center max-w-3xl mx-auto space-y-6">
        <h1 className="text-5xl font-bold tracking-tight text-slate-900">
          Simple, transparent pricing
        </h1>
        <p className="text-xl text-slate-600">
          Start for free, scale as you grow. No hidden fees.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-3 gap-8">
        {/* Basic Tier */}
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200 flex flex-col">
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Basic</h3>
            <p className="text-slate-500">
              Perfect for side projects and testing.
            </p>
          </div>
          <div className="mb-8 flex items-baseline gap-2">
            <span className="text-5xl font-bold text-slate-900">₦0</span>
            <span className="text-slate-500 font-medium">/month</span>
          </div>
          <Link
            href="/admin/signup"
            className="w-full py-3 px-4 rounded-xl font-bold border-2 border-slate-200 text-slate-700 hover:border-slate-300 text-center transition-colors mb-8"
          >
            Start Building
          </Link>
          <div className="space-y-4 flex-1">
            <div className="text-sm font-bold text-slate-900 tracking-wide uppercase">
              Includes:
            </div>
            <FeatureItem text="1,000 API requests / month" />
            <FeatureItem text="Unlimited products" />
            <FeatureItem text="Community support" />
            <FeatureItem text="1 API Key" />
          </div>
        </div>

        {/* Pro Tier */}
        <div className="bg-indigo-900 rounded-3xl p-8 shadow-2xl shadow-indigo-900/20 border border-indigo-800 flex flex-col relative transform md:-translate-y-4">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-indigo-500 text-white px-4 py-1 rounded-full text-sm font-bold tracking-wide uppercase">
            Most Popular
          </div>
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-white mb-2">Pro</h3>
            <p className="text-indigo-200">
              For growing businesses and startups.
            </p>
          </div>
          <div className="mb-8 flex items-baseline gap-2">
            <span className="text-5xl font-bold text-white">₦19,900</span>
            <span className="text-indigo-300 font-medium">/month</span>
          </div>
          <Link
            href="/admin/signup"
            className="w-full py-3 px-4 rounded-xl font-bold bg-indigo-500 text-white hover:bg-indigo-400 text-center transition-colors mb-8 shadow-lg shadow-indigo-500/25"
          >
            Upgrade to Pro
          </Link>
          <div className="space-y-4 flex-1">
            <div className="text-sm font-bold text-indigo-300 tracking-wide uppercase">
              Everything in Basic, plus:
            </div>
            <FeatureItem text="50,000 API requests / month" dark />
            <FeatureItem text="AI Product Descriptions (500/mo)" dark />
            <FeatureItem text="Priority email support" dark />
            <FeatureItem text="5 API Keys" dark />
            <FeatureItem text="Advanced Analytics" dark />
          </div>
        </div>

        {/* Enterprise Tier */}
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200 flex flex-col">
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-slate-900 mb-2">
              Enterprise
            </h3>
            <p className="text-slate-500">
              Custom solutions for large operations.
            </p>
          </div>
          <div className="mb-8 flex items-baseline gap-2">
            <span className="text-5xl font-bold text-slate-900">Custom</span>
          </div>
          <Link
            href="https://wa.me/2349032517376"
            target="_blank"
            className="w-full py-3 px-4 rounded-xl font-bold border-2 border-slate-200 text-slate-700 hover:border-slate-300 text-center transition-colors mb-8"
          >
            Contact Sales
          </Link>
          <div className="space-y-4 flex-1">
            <div className="text-sm font-bold text-slate-900 tracking-wide uppercase">
              Everything in Pro, plus:
            </div>
            <FeatureItem text="Unlimited API requests" />
            <FeatureItem text="Unlimited AI generations" />
            <FeatureItem text="Dedicated success manager" />
            <FeatureItem text="Unlimited API Keys" />
            <FeatureItem text="SLA & Custom Contracts" />
          </div>
        </div>
      </div>

      {/* FAQ Sneak Peek */}
      <div className="max-w-3xl mx-auto mt-32 px-6 text-center">
        <h3 className="text-2xl font-bold text-slate-900 mb-4">
          Have questions?
        </h3>
        <p className="text-slate-600 mb-8">
          Check out our Frequently Asked Questions for more details on rate
          limits, payments, and integrations.
        </p>
        <Link
          href="/faq"
          className="inline-flex items-center gap-2 text-indigo-600 font-medium hover:text-indigo-700"
        >
          <HelpCircle className="w-5 h-5" /> View FAQ
        </Link>
      </div>
    </div>
  );
}

function FeatureItem({ text, dark = false }: { text: string; dark?: boolean }) {
  return (
    <div
      className={`flex items-start gap-3 ${dark ? "text-indigo-100" : "text-slate-600"}`}
    >
      <Check
        className={`w-5 h-5 shrink-0 ${dark ? "text-indigo-400" : "text-indigo-600"}`}
      />
      <span>{text}</span>
    </div>
  );
}
