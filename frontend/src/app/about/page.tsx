"use client";

import Link from "next/link";
import { Zap, Globe, Mail, Link as LinkIcon } from "lucide-react";
import Image from "next/image";

import { motion } from "framer-motion";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 selection:bg-indigo-600 selection:text-white pb-24">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">TradePilot</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link href="/" className="text-slate-600 hover:text-indigo-600 transition-colors">
              Home
            </Link>
            <Link
              href="/pricing"
              className="text-slate-600 hover:text-indigo-600 transition-colors"
            >
              Pricing
            </Link>
            <Link
              href="/admin/signup"
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <div className="relative py-32 px-6 text-center max-w-4xl mx-auto space-y-6 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full opacity-30 pointer-events-none">
          <div className="absolute inset-0 bg-linear-to-b from-indigo-50 to-white blur-[100px] rounded-full mix-blend-multiply"></div>
        </div>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-sm font-medium mb-6">
            Our Mission
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-slate-900 leading-[1.1] mb-6">
            Democratizing commerce <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-linear-to-r from-indigo-600 to-purple-600">infrastructure.</span>
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            We believe building a custom storefront shouldn't require reinventing
            the wheel. We're building the primitives that power the next
            generation of e-commerce.
          </p>
        </motion.div>
      </div>

      {/* Stats Bar */}
      <div className="border-y border-slate-100 py-16 px-6 bg-slate-50">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: "2,400+", label: "Active Merchants" },
            { value: "99.9%", label: "API Uptime" },
            { value: "12M+", label: "API Calls / Month" },
            { value: "4 weeks", label: "From Idea to Launch" },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-4xl font-extrabold text-indigo-600 mb-1">{stat.value}</div>
              <div className="text-sm text-slate-500 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Story */}
      <div className="max-w-3xl mx-auto px-6 py-24 space-y-8 text-lg text-slate-600 leading-relaxed">
        <h2 className="text-3xl font-bold text-slate-900">Our Story</h2>
        <p>
          In 2026, the barrier to entry for building a custom e-commerce
          experience is still too high. Merchants are forced to choose between
          rigid template builders or spending months building complex backend
          infrastructure from scratch.
        </p>
        <p>
          <strong className="text-slate-900">
            TradePilot was born out of this frustration.
          </strong>
        </p>
        <p>
          We set out to build an API-first engine that gives developers complete
          freedom on the frontend, while we handle the heavy lifting on the
          backend — inventory atomicity, order workflows, AI-powered insights,
          and multi-tenant architecture ready from day one.
        </p>
      </div>

      {/* Values */}
      <div className="bg-slate-900 text-white py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">What we stand for</h2>
            <p className="text-slate-400">The principles that guide every decision we make.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: "Developer First",
                desc: "Every API endpoint, every response, every error message is designed with the developer experience as the top priority.",
                icon: "⚡",
              },
              {
                title: "Radical Transparency",
                desc: "No black boxes. Our status page is public, our roadmap is open, and our pricing has zero hidden fees.",
                icon: "🔍",
              },
              {
                title: "Built to Scale",
                desc: "Whether you're handling 100 orders or 100,000, TradePilot scales with you — no architecture rewrites needed.",
                icon: "📈",
              },
            ].map((v) => (
              <div
                key={v.title}
                className="bg-slate-800 border border-slate-700 p-8 rounded-2xl hover:border-indigo-500 hover:bg-slate-800/80 transition-all"
              >
                <div className="text-4xl mb-5">{v.icon}</div>
                <h3 className="text-xl font-bold mb-3">{v.title}</h3>
                <p className="text-slate-400 leading-relaxed text-sm">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Team */}
      <div className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-4">
              Meet the Team
            </h2>
            <p className="text-slate-600">
              The people behind TradePilot, passionate about e-commerce and developer tooling.
            </p>
          </div>

          <div className="max-w-4xl mx-auto bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-200">
            <div className="flex flex-col md:flex-row gap-10 items-center md:items-start">
              <div className="w-48 h-48 md:w-64 md:h-64 shrink-0 rounded-2xl overflow-hidden relative shadow-xl ring-4 ring-slate-50">
                <Image src="/abdulmuiz.jpg" alt="Abdulmuiz Olanrewaju" fill className="object-cover" />
              </div>
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-3xl font-bold text-slate-900 mb-2">Abdulmuiz Olanrewaju</h3>
                <p className="text-indigo-600 font-semibold text-lg mb-6">Co-Founder & Lead Developer</p>
                <div className="space-y-4 text-slate-600 text-sm leading-relaxed mb-6">
                  <p>
                    Abdulmuiz is a Nigerian Full Stack Developer and certified Data Analyst from Ibadan, Nigeria, with over 3 years of building real-world digital products from the ground up.
                  </p>
                  <p>
                    He began his programming journey in 2022 with nothing but a smartphone and determination. Today he has co-founded Schoolz-OS, a live ed-tech platform, built ecommerce systems, Python backend APIs, and holds 30+ professional certifications from DataCamp and the Python Institute — including Associate Data Scientist and Python Data Associate credentials.
                  </p>
                  <p>
                    At TradePilot, Abdulmuiz leads the technical vision — building intelligent, fast, and reliable systems that empower traders with data-driven insights and automation.
                  </p>
                  <p>
                    When he is not writing code, he is learning, building, and pushing the boundaries of what is possible with technology from Africa.
                  </p>
                </div>
                <div className="mb-6">
                  <h4 className="font-semibold text-slate-900 mb-2">Skills:</h4>
                  <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                    {["Python", "React", "TypeScript", "SQL", "Data Analysis", "FastAPI", "Machine Learning"].map(skill => (
                      <span key={skill} className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex justify-center md:justify-start gap-4">
                  <a href="mailto:olanrewajuhamilot@gmail.com" className="p-2 bg-slate-100 text-slate-600 hover:bg-indigo-100 hover:text-indigo-600 rounded-xl transition-colors">
                    <Mail className="w-5 h-5" />
                  </a>
                  <a href="https://github.com/olanrewaju08325" target="_blank" rel="noopener noreferrer" className="p-2 bg-slate-100 text-slate-600 hover:bg-indigo-100 hover:text-indigo-600 rounded-xl transition-colors">
                    <Globe className="w-5 h-5" />
                  </a>
                  <a href="https://linkedin.com/in/abdulmuiz-olamide-olanrewaju-897b33380" target="_blank" rel="noopener noreferrer" className="p-2 bg-slate-100 text-slate-600 hover:bg-indigo-100 hover:text-indigo-600 rounded-xl transition-colors">
                    <LinkIcon className="w-5 h-5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="bg-indigo-600 text-white py-24 px-6 text-center">
        <div className="max-w-2xl mx-auto space-y-6">
          <h2 className="text-4xl font-bold tracking-tight">Ready to pilot your trade?</h2>
          <p className="text-indigo-100 text-lg leading-relaxed">
            Join thousands of merchants who have already simplified their commerce stack with TradePilot.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
            <Link
              href="/admin/signup"
              className="bg-white text-indigo-600 px-8 py-4 rounded-xl font-bold hover:bg-indigo-50 transition-colors shadow-xl"
            >
              Get started — it's free
            </Link>
            <Link
              href="/pricing"
              className="border border-indigo-400 text-white px-8 py-4 rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
            >
              View Pricing
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-slate-900 py-10 px-6 text-center text-slate-500 text-sm">
        <div className="flex justify-center gap-2 items-center mb-2">
          <div className="w-6 h-6 bg-indigo-600 rounded-md flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-white">TradePilot</span>
        </div>
        <p>© 2026 TradePilot Inc. All rights reserved.</p>
      </footer>
    </div>
  );
}

