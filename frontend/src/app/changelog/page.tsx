"use client";

import Link from "next/link";
import { Zap, Tag } from "lucide-react";

const changelog = [
  {
    version: "v2.0.0",
    date: "July 22, 2026",
    title: "TradePilot 2.0 is Live",
    content:
      "We've completely rebuilt the TradePilot engine from the ground up. New multi-tenant architecture, AI integration powered by LLaMA-3.3-70b-versatile, and a stunning new dark/light admin panel interface. Say goodbye to the old 'soft delete' limitations—we now fully support hard deletes across all records.",
    type: "major",
  },
  {
    version: "v1.5.0",
    date: "June 10, 2026",
    title: "Cloudinary Integration",
    content:
      "Added native support for Cloudinary image hosting. You can now upload product images and payment receipts directly from the admin panel, and they'll be served via Cloudinary's global CDN.",
    type: "minor",
  },
  {
    version: "v1.4.2",
    date: "May 28, 2026",
    title: "Manual Payment Workflows",
    content:
      "We've enhanced the order fulfillment process for regions reliant on manual bank transfers. You can now track order states linearly: Created -> Paid -> Fulfilled -> Shipped.",
    type: "patch",
  },
];

export default function ChangelogPage() {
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
        <div className="space-y-4 mb-16">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900">
            Changelog
          </h1>
          <p className="text-xl text-slate-600">
            New updates and improvements to TradePilot.
          </p>
        </div>

        <div className="space-y-16 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-linear-to-b before:from-transparent before:via-slate-200 before:to-transparent">
          {changelog.map((entry, i) => (
            <div
              key={i}
              className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-indigo-100 text-indigo-600 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm relative z-10">
                <Tag className="w-4 h-4" />
              </div>

              <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-xs font-bold px-2 py-1 rounded uppercase tracking-wider ${
                      entry.type === "major"
                        ? "bg-indigo-100 text-indigo-700"
                        : entry.type === "minor"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {entry.version}
                  </span>
                  <span className="text-sm font-medium text-slate-400">
                    {entry.date}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">
                  {entry.title}
                </h3>
                <p className="text-slate-600 leading-relaxed">
                  {entry.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
