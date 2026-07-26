import Link from "next/link";
import { ArrowRight, ShoppingCart, TrendingUp, ShieldCheck, Zap } from "lucide-react";

export default function HowItWorks() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <nav className="border-b border-slate-200 bg-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="font-bold text-xl tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">T</div>
            TradePilot
          </Link>
          <div className="flex items-center gap-6">
            <Link href="/pricing" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Pricing</Link>
            <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Sign In</Link>
            <Link href="/signup" className="text-sm font-medium bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">
              Start Free
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-20">
        <div className="text-center mb-20">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
            Everything you need to sell online, <span className="text-indigo-600">simplified.</span>
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            TradePilot is the modern command center for your business. Whether you are selling physical goods or digital downloads, we handle the heavy lifting so you can focus on growing.
          </p>
        </div>

        <div className="space-y-24">
          {/* Step 1 */}
          <div className="flex flex-col md:flex-row gap-12 items-center">
            <div className="flex-1 order-2 md:order-1">
              <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-6 text-xl font-bold">1</div>
              <h2 className="text-2xl font-bold mb-4">Set up your store in minutes</h2>
              <p className="text-slate-600 leading-relaxed mb-6">
                No coding required. Just enter your business details, upload your products, and set your prices. You can easily manage variants like size and color, and we'll automatically keep track of your inventory.
              </p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-slate-700"><CheckIcon /> Unlimited products & categories</li>
                <li className="flex items-center gap-3 text-slate-700"><CheckIcon /> AI-powered product descriptions</li>
                <li className="flex items-center gap-3 text-slate-700"><CheckIcon /> Automated inventory tracking</li>
              </ul>
            </div>
            <div className="flex-1 order-1 md:order-2 bg-white p-6 rounded-2xl shadow-xl border border-slate-100">
              <div className="aspect-[4/3] rounded-lg bg-slate-100 flex items-center justify-center relative overflow-hidden">
                <ShoppingCart className="w-16 h-16 text-slate-300" />
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-200/50 to-transparent"></div>
              </div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col md:flex-row gap-12 items-center">
            <div className="flex-1 bg-white p-6 rounded-2xl shadow-xl border border-slate-100">
              <div className="aspect-[4/3] rounded-lg bg-slate-100 flex items-center justify-center relative overflow-hidden">
                <Zap className="w-16 h-16 text-slate-300" />
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-200/50 to-transparent"></div>
              </div>
            </div>
            <div className="flex-1">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-6 text-xl font-bold">2</div>
              <h2 className="text-2xl font-bold mb-4">Connect anywhere with API & Webhooks</h2>
              <p className="text-slate-600 leading-relaxed mb-6">
                Want to sell on your own custom website or mobile app? Our lightning-fast API makes it incredibly easy. Use our headless checkout while keeping full control of your brand's look and feel.
              </p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-slate-700"><CheckIcon /> Headless commerce API</li>
                <li className="flex items-center gap-3 text-slate-700"><CheckIcon /> Real-time webhook notifications</li>
                <li className="flex items-center gap-3 text-slate-700"><CheckIcon /> Safe testing with Sandbox Mode</li>
              </ul>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col md:flex-row gap-12 items-center">
            <div className="flex-1 order-2 md:order-1">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mb-6 text-xl font-bold">3</div>
              <h2 className="text-2xl font-bold mb-4">Grow with smart AI insights</h2>
              <p className="text-slate-600 leading-relaxed mb-6">
                Stop guessing and start growing. Our built-in TradePilot AI acts as your personal data analyst, spotting trends, summarizing customer behavior, and suggesting exactly which products to restock.
              </p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-slate-700"><CheckIcon /> Daily personalized insights</li>
                <li className="flex items-center gap-3 text-slate-700"><CheckIcon /> Conversational AI assistant</li>
                <li className="flex items-center gap-3 text-slate-700"><CheckIcon /> Advanced sales reporting</li>
              </ul>
            </div>
            <div className="flex-1 order-1 md:order-2 bg-white p-6 rounded-2xl shadow-xl border border-slate-100">
              <div className="aspect-[4/3] rounded-lg bg-slate-100 flex items-center justify-center relative overflow-hidden">
                <TrendingUp className="w-16 h-16 text-slate-300" />
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-200/50 to-transparent"></div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-32 text-center bg-indigo-900 rounded-3xl p-12 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/30 blur-[80px] rounded-full"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/30 blur-[80px] rounded-full"></div>
          
          <h2 className="text-3xl font-bold mb-6 relative z-10">Ready to take off?</h2>
          <p className="text-indigo-200 mb-8 max-w-xl mx-auto relative z-10">
            Join thousands of modern merchants who use TradePilot to power their next-generation online stores.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10">
            <Link href="/signup" className="w-full sm:w-auto bg-white text-indigo-900 px-8 py-3.5 rounded-xl font-bold hover:bg-indigo-50 transition-colors shadow-lg">
              Start your free trial
            </Link>
            <Link href="/pricing" className="w-full sm:w-auto text-white hover:text-indigo-200 font-medium px-4 py-3 transition-colors">
              View Pricing →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

function CheckIcon() {
  return (
    <div className="w-5 h-5 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
      <ShieldCheck className="w-3 h-3 text-indigo-600" />
    </div>
  );
}
