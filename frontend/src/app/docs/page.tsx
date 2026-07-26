"use client";

import Link from "next/link";
import { Zap, Terminal, Code, BookOpen, Key, ArrowRight } from "lucide-react";

export default function DocsPage() {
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
            <Link
              href="/admin/login"
              className="bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 shadow-sm"
            >
              Sign In
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <div className="bg-slate-900 text-white py-24 px-6 border-b border-slate-800">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-sm font-medium mb-4">
            <BookOpen className="w-4 h-4" /> Documentation
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Build faster with the TradePilot API
          </h1>
          <p className="text-xl text-slate-400">
            Everything you need to integrate powerful headless commerce into
            your frontend.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-4 gap-12">
        {/* Sidebar */}
        <div className="md:col-span-1 space-y-8">
          <div>
            <h4 className="font-bold text-slate-900 mb-4 uppercase tracking-wider text-xs">
              Getting Started
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="#authentication" className="text-indigo-600 font-medium">
                  Authentication
                </Link>
              </li>
              <li>
                <Link href="#rate-limits" className="text-slate-600 hover:text-indigo-600">
                  Rate Limits
                </Link>
              </li>
              <li>
                <Link href="#errors" className="text-slate-600 hover:text-indigo-600">
                  Errors
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 mb-4 uppercase tracking-wider text-xs">
              Core Resources
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="#products" className="text-slate-600 hover:text-indigo-600">
                  Products
                </Link>
              </li>
              <li>
                <Link href="#orders" className="text-slate-600 hover:text-indigo-600">
                  Orders
                </Link>
              </li>
              <li>
                <Link href="#inventory" className="text-slate-600 hover:text-indigo-600">
                  Inventory
                </Link>
              </li>
              <li>
                <Link href="#webhooks" className="text-slate-600 hover:text-indigo-600">
                  Webhooks
                </Link>
              </li>
            </ul>
          </div>
          <div className="pt-8 border-t border-slate-200">
            <Link
              href="http://localhost:8000/admin/docs"
              target="_blank"
              className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-700"
            >
              Open Swagger UI <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Content */}
        <div className="md:col-span-3 space-y-12">
          <section id="authentication" className="space-y-6 pt-12 -mt-12">
            <h2 className="text-3xl font-bold text-slate-900">
              Authentication
            </h2>
            <p className="text-slate-600 leading-relaxed">
              The TradePilot API uses API keys to authenticate requests. You can
              view and manage your API keys in the{" "}
              <Link
                href="/admin/api-keys"
                className="text-indigo-600 underline underline-offset-2"
              >
                Admin Dashboard
              </Link>
              .
            </p>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 text-amber-800 text-sm">
              <Key className="w-5 h-5 shrink-0" />
              <p>
                Your API keys carry many privileges, so be sure to keep them
                secure! Do not share your secret API keys in publicly accessible
                areas such as GitHub, client-side code, and so forth.
              </p>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Authentication to the API is performed via HTTP Headers. Provide
              your API key as the{" "}
              <code className="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded border border-slate-200">
                X-API-Key
              </code>{" "}
              header value.
            </p>

            <div className="rounded-xl overflow-hidden shadow-lg border border-slate-700">
              <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-medium text-slate-300">
                  cURL Example
                </span>
              </div>
              <pre className="bg-slate-950 p-6 text-sm text-slate-300 overflow-x-auto">
                {`curl -X GET "https://api.tradepilot.com/v1/products" \\
  -H "X-API-Key: ecom_live_a1b2c3d4e5f6g7h8i9j0" \\
  -H "Accept: application/json"`}
              </pre>
            </div>
          </section>

          <section id="rate-limits" className="space-y-6 pt-12 border-t border-slate-200">
            <h2 className="text-3xl font-bold text-slate-900">Rate Limits</h2>
            <p className="text-slate-600 leading-relaxed">
              API requests are limited to 1,000 requests per minute per API key.
            </p>
          </section>

          <section id="errors" className="space-y-6 pt-12 border-t border-slate-200">
            <h2 className="text-3xl font-bold text-slate-900">Errors</h2>
            <p className="text-slate-600 leading-relaxed">
              We use standard HTTP response codes to indicate the success or failure of an API request.
            </p>
          </section>

          <section id="products" className="space-y-6 pt-12 border-t border-slate-200">
            <h2 className="text-3xl font-bold text-slate-900">
              Fetching Products
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Retrieve a paginated list of your active products. You can
              optionally filter by category or search query.
            </p>

            <div className="rounded-xl overflow-hidden shadow-lg border border-slate-700">
              <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4 text-slate-400" />
                  <span className="text-sm font-medium text-slate-300">
                    JavaScript (Fetch)
                  </span>
                </div>
                <span className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 text-xs font-bold font-mono">
                  GET /v1/products
                </span>
              </div>
              <pre className="bg-slate-950 p-6 text-sm text-slate-300 overflow-x-auto">
                {`const response = await fetch('https://api.tradepilot.com/v1/products?limit=10', {
  headers: {
    'X-API-Key': process.env.TRADEPILOT_API_KEY,
    'Accept': 'application/json'
  }
});

const data = await response.json();
console.log(data.items); // Array of product objects`}
              </pre>
            </div>
          </section>

          <section id="orders" className="space-y-6 pt-12 border-t border-slate-200">
            <h2 className="text-3xl font-bold text-slate-900">Orders</h2>
            <p className="text-slate-600 leading-relaxed">Manage and retrieve order information.</p>
          </section>

          <section id="inventory" className="space-y-6 pt-12 border-t border-slate-200">
            <h2 className="text-3xl font-bold text-slate-900">Inventory</h2>
            <p className="text-slate-600 leading-relaxed">Keep your stock levels in sync.</p>
          </section>

          <section id="webhooks" className="space-y-6 pt-12 border-t border-slate-200">
            <h2 className="text-3xl font-bold text-slate-900">Webhooks</h2>
            <p className="text-slate-600 leading-relaxed">Listen for events like order creation or inventory updates.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
