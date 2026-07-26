import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-6">
      <div className="max-w-3xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-slate-200">
        <Link href="/" className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-medium mb-8">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Terms of Service</h1>
        <div className="space-y-6 text-slate-600 leading-relaxed">
          <p>Last updated: July 22, 2026</p>
          <section>
            <h2 className="text-xl font-bold text-slate-900 mt-8 mb-4">1. Acceptance of Terms</h2>
            <p>By accessing and using TradePilot, you accept and agree to be bound by the terms and provision of this agreement.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-slate-900 mt-8 mb-4">2. Description of Service</h2>
            <p>TradePilot provides a headless commerce API and admin dashboard. We reserve the right to modify or discontinue, temporarily or permanently, the service with or without notice.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-slate-900 mt-8 mb-4">3. User Conduct</h2>
            <p>You agree to use the service only for lawful purposes. You are responsible for all activity that occurs under your account.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-slate-900 mt-8 mb-4">4. APIs and Rate Limiting</h2>
            <p>We provide APIs to access your data. We may limit the number of requests you can make to our APIs in accordance with your subscription tier.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
