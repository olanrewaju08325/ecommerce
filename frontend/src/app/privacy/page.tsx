import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-6">
      <div className="max-w-3xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-slate-200">
        <Link href="/" className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-medium mb-8">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Privacy Policy</h1>
        <div className="space-y-6 text-slate-600 leading-relaxed">
          <p>Last updated: July 22, 2026</p>
          <section>
            <h2 className="text-xl font-bold text-slate-900 mt-8 mb-4">1. Information We Collect</h2>
            <p>We collect information you provide directly to us, such as when you create or modify your account, request customer support, or otherwise communicate with us.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-slate-900 mt-8 mb-4">2. How We Use Information</h2>
            <p>We use the information we collect to provide, maintain, and improve our services, to process transactions, and to send you related information, including confirmations and invoices.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-slate-900 mt-8 mb-4">3. Data Security</h2>
            <p>We take reasonable measures to help protect information about you from loss, theft, misuse and unauthorized access, disclosure, alteration and destruction.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-slate-900 mt-8 mb-4">4. Contact Us</h2>
            <p>If you have any questions about this Privacy Policy, please contact us at privacy@tradepilot.com.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
