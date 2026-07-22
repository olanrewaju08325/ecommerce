import Link from "next/link";
import Chatbot from "@/components/Chatbot";

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-neutral-900 font-sans selection:bg-neutral-900 selection:text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-neutral-100">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="font-bold text-xl tracking-tight">Antigravity Commerce</div>
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link href="#features" className="text-neutral-500 hover:text-black transition-colors">Features</Link>
            <Link href="#pricing" className="text-neutral-500 hover:text-black transition-colors">Pricing</Link>
            <Link href="/admin/login" className="bg-black text-white px-4 py-2 rounded-md hover:bg-neutral-800 transition-colors">
              Merchant Login
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-32 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter leading-tight">
            Sell Anything.<br/>Anywhere. <span className="text-neutral-400">Instantly.</span>
          </h1>
          <p className="text-lg md:text-xl text-neutral-500 max-w-2xl mx-auto leading-relaxed">
            The API-first, headless e-commerce engine designed for scale. Manage inventory, process payments, and leverage AI insights—all from one clean dashboard.
          </p>
          <div className="pt-4 flex items-center justify-center gap-4">
            <button className="bg-black text-white px-8 py-4 rounded-lg font-medium hover:bg-neutral-800 transition-all shadow-sm">
              Start Building Free
            </button>
            <button className="bg-white border border-neutral-200 text-neutral-700 px-8 py-4 rounded-lg font-medium hover:bg-neutral-50 transition-all">
              Read the Docs
            </button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-neutral-50 px-6 border-t border-neutral-100">
        <div className="max-w-6xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-bold tracking-tight">Everything you need to scale</h2>
            <p className="text-neutral-500">Powerful primitives for modern commerce.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard 
              title="Multi-tenant Architecture" 
              desc="Built from day one to support multiple merchants securely. Perfect for SaaS platforms or marketplaces." 
            />
            <FeatureCard 
              title="AI-Powered Insights" 
              desc="Generate product descriptions instantly and get conversational summaries of your orders and revenue." 
            />
            <FeatureCard 
              title="Headless Flexibility" 
              desc="Bring your own frontend. Our robust API lets you build custom experiences on web, mobile, or anywhere." 
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white py-12 px-6 border-t border-neutral-100 text-sm text-neutral-500">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>© 2026 Antigravity Commerce. All rights reserved.</div>
          <div className="flex gap-6">
            <Link href="#" className="hover:text-black">Twitter</Link>
            <Link href="#" className="hover:text-black">GitHub</Link>
            <Link href="#" className="hover:text-black">Terms</Link>
          </div>
        </div>
      </footer>

      <Chatbot />
    </div>
  );
}

function FeatureCard({ title, desc }: { title: string, desc: string }) {
  return (
    <div className="bg-white p-8 rounded-2xl border border-neutral-100 shadow-sm hover:shadow-md transition-shadow">
      <h3 className="font-semibold text-lg mb-3">{title}</h3>
      <p className="text-neutral-500 leading-relaxed">{desc}</p>
    </div>
  );
}
