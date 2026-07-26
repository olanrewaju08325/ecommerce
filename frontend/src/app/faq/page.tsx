"use client";

import Link from "next/link";
import { Zap, ChevronDown } from "lucide-react";
import { useState } from "react";

const faqs = [
  {
    q: "Do I need my own database?",
    a: "No. TradePilot hosts the database for you. Our multi-tenant architecture ensures your data is completely isolated from other merchants while we handle the scaling, backups, and maintenance.",
  },
  {
    q: "What payment methods are supported?",
    a: "TradePilot is currently optimized for regions where manual bank transfers are the preferred method of payment. You provide your bank details to the customer, they transfer funds, and you mark the order as 'Paid' in the admin dashboard.",
  },
  {
    q: "How do rate limits work?",
    a: "Rate limits depend on your pricing tier. Basic gives you 1,000 requests/month, Pro gives you 50,000, and Enterprise is unlimited. We return standard HTTP 429 Too Many Requests status codes if you exceed your limit.",
  },
  {
    q: "Can I use TradePilot with any frontend framework?",
    a: "Yes! Because TradePilot is an API-first headless commerce engine, you can use React, Vue, Svelte, iOS, Android, or even basic HTML/JS to build your storefront.",
  },
  {
    q: "How does the AI product description feature work?",
    a: "In your admin panel, when creating or editing a product, you simply provide a basic name (e.g. 'Red T-Shirt'). Click 'Generate Description' and our integrated Groq/LLaMA integration will write a high-converting, SEO-optimized product description for you in seconds.",
  },
  {
    q: "Are product images hosted by TradePilot?",
    a: "We integrate directly with Cloudinary to host your images securely on a global CDN. This ensures blazing fast load times for your storefront, regardless of where your customers are located.",
  },
];

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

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
            <Link
              href="/pricing"
              className="text-slate-600 hover:text-indigo-600"
            >
              Pricing
            </Link>
            <Link href="/docs" className="text-slate-600 hover:text-indigo-600">
              Docs
            </Link>
          </nav>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-6 py-24">
        <div className="text-center space-y-4 mb-16">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions
          </h1>
          <p className="text-xl text-slate-600">
            Everything you need to know about the product and billing.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-all duration-200"
            >
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full text-left px-6 py-5 flex items-center justify-between hover:bg-slate-50 focus:outline-none"
              >
                <span className="font-semibold text-lg text-slate-900">
                  {faq.q}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${openIndex === i ? "rotate-180" : ""}`}
                />
              </button>

              <div
                className={`px-6 overflow-hidden transition-all duration-300 ease-in-out ${
                  openIndex === i
                    ? "max-h-96 pb-6 opacity-100"
                    : "max-h-0 opacity-0"
                }`}
              >
                <p className="text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
                  {faq.a}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center bg-indigo-50 border border-indigo-100 rounded-2xl p-8">
          <h3 className="text-xl font-bold text-indigo-900 mb-2">
            Still have questions?
          </h3>
          <p className="text-indigo-700 mb-6">
            We're here to help you build the best commerce experience.
          </p>
          <Link
            href="mailto:support@tradepilot.com"
            className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}
