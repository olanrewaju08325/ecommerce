"use client";

import { useState } from "react";

import Link from "next/link";
import Image from "next/image";
import WaitlistForm from "@/components/WaitlistForm";
import {
  ArrowRight,
  Box,
  CreditCard,
  LayoutDashboard,
  Settings,
  ShoppingCart,
  Zap,
  CheckCircle2,
  Server,
  Globe2,
  Shield,
  Menu,
  X,
} from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-indigo-600 selection:text-white">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200/50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900">
              TradePilot
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <Link
              href="#features"
              className="text-slate-600 hover:text-indigo-600 transition-colors"
            >
              Features
            </Link>
            <Link
              href="#how-it-works"
              className="text-slate-600 hover:text-indigo-600 transition-colors"
            >
              How it works
            </Link>
            <Link
              href="/pricing"
              className="text-slate-600 hover:text-indigo-600 transition-colors"
            >
              Pricing
            </Link>
            <Link
              href="/docs"
              className="text-slate-600 hover:text-indigo-600 transition-colors"
            >
              Docs
            </Link>
            <Link
              href="/about"
              className="text-slate-600 hover:text-indigo-600 transition-colors"
            >
              About
            </Link>
            <Link
              href="/admin/login"
              className="text-slate-600 hover:text-indigo-600 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/admin/signup"
              className="bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 transition-all shadow-sm hover:shadow"
            >
              Get Started
            </Link>
          </nav>
          
          <button 
            className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-16 left-0 w-full bg-white border-b border-slate-200 py-4 px-6 shadow-lg flex flex-col gap-4">
            <Link href="#features" onClick={() => setIsMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium py-2">Features</Link>
            <Link href="#how-it-works" onClick={() => setIsMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium py-2">How it works</Link>
            <Link href="/pricing" onClick={() => setIsMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium py-2">Pricing</Link>
            <Link href="/docs" onClick={() => setIsMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium py-2">Docs</Link>
            <Link href="/about" onClick={() => setIsMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium py-2">About</Link>
            <hr className="border-slate-100 my-2" />
            <Link href="/admin/login" onClick={() => setIsMobileMenuOpen(false)} className="text-slate-600 hover:text-indigo-600 font-medium py-2">Sign in</Link>
            <Link href="/admin/signup" onClick={() => setIsMobileMenuOpen(false)} className="bg-slate-900 text-white text-center px-4 py-3 rounded-lg hover:bg-indigo-600 font-medium">Get Started</Link>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-32 pb-24 px-6">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] opacity-20 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-400 to-purple-400 blur-[100px] rounded-full mix-blend-multiply"></div>
        </div>

        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-8"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-sm font-medium">
              <span className="flex h-2 w-2 rounded-full bg-indigo-600"></span>
              TradePilot 2.0 is now live
            </div>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-slate-900 leading-[1.1]">
              Pilot your trade. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
                Power your store.
              </span>
            </h1>
            <p className="text-lg md:text-xl text-slate-600 max-w-lg leading-relaxed">
              The API-first, headless e-commerce engine designed for scale.
              Manage inventory, process manual payments, and leverage AI
              insights instantly.
            </p>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Link
                href="/admin/signup"
                className="bg-indigo-600 text-white px-8 py-4 rounded-xl font-medium hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center gap-2 w-full sm:w-auto justify-center"
              >
                Get your API key <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/docs"
                className="bg-white border border-slate-200 text-slate-700 px-8 py-4 rounded-xl font-medium hover:bg-slate-50 transition-all w-full sm:w-auto text-center hover:border-slate-300"
              >
                Read the Docs
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative"
          >
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-200/50 bg-white aspect-[4/3]">
              <Image
                src="/hero-preview.png"
                alt="TradePilot Dashboard Preview"
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="object-cover object-top"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
            </div>

            {/* Floating UI Elements */}
            <div
              className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-xl border border-slate-100 flex items-center gap-4 animate-bounce"
              style={{ animationDuration: "3s" }}
            >
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <div className="text-sm text-slate-500 font-medium">
                  Payment Received
                </div>
                <div className="font-bold text-slate-900">NGN 145,000</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Brands */}
      <section className="py-10 border-y border-slate-100 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-sm font-medium text-slate-500 mb-6 uppercase tracking-wider">
            Trusted by modern commerce teams
          </p>
          <div className="flex flex-wrap justify-center items-center gap-12 opacity-50 grayscale">
            <span className="text-xl font-bold font-serif">Aura</span>
            <span className="text-xl font-bold">Lumina</span>
            <span className="text-xl font-bold italic">Vanguard</span>
            <span className="text-xl font-bold tracking-widest">NEXUS</span>
            <span className="text-xl font-bold">Zenith</span>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
              Everything you need to scale
            </h2>
            <p className="text-lg text-slate-600">
              Powerful primitives for modern commerce. We handle the complex
              backend infrastructure so you can focus on the customer
              experience.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Server className="w-6 h-6 text-indigo-600" />}
              title="Multi-tenant Architecture"
              desc="Built from day one to support multiple merchants securely. Perfect for SaaS platforms or marketplaces."
            />
            <FeatureCard
              icon={<Shield className="w-6 h-6 text-indigo-600" />}
              title="API Key Management"
              desc="Secure, scoped API keys for seamless integration with any frontend framework."
            />
            <FeatureCard
              icon={<Globe2 className="w-6 h-6 text-indigo-600" />}
              title="Headless Flexibility"
              desc="Bring your own frontend. Our robust API lets you build custom experiences on web, mobile, or anywhere."
            />
            <FeatureCard
              icon={<CreditCard className="w-6 h-6 text-indigo-600" />}
              title="Manual Payment Workflow"
              desc="Optimized for regions where manual bank transfers are preferred, with admin fulfillment controls."
            />
            <FeatureCard
              icon={<Box className="w-6 h-6 text-indigo-600" />}
              title="Inventory Management"
              desc="Atomic stock locking across multiple warehouses. Never oversell again."
            />
            <FeatureCard
              icon={<Zap className="w-6 h-6 text-indigo-600" />}
              title="AI-Powered Insights"
              desc="Generate product descriptions instantly and get conversational summaries of your orders and revenue."
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-24 px-6 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              From signup to live in minutes
            </h2>
            <p className="text-slate-400 text-lg">
              Four simple steps to power your commerce.
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-8 relative">
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-slate-800 -translate-y-1/2 z-0"></div>

            <Step
              number="1"
              title="Sign up"
              desc="Create your merchant account instantly."
            />
            <Step
              number="2"
              title="Get API Key"
              desc="Generate your secure scoped API keys."
            />
            <Step
              number="3"
              title="Integrate"
              desc="Add our API endpoints to your frontend."
            />
            <Step
              number="4"
              title="Go Live"
              desc="Start processing orders and payments."
            />
          </div>
        </div>
      </section>

      {/* Visual Showcase Gallery */}
      <section className="py-24 px-6 bg-slate-50 overflow-hidden">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-4">
              Premium Shopping Experiences
            </h2>
            <p className="text-slate-600">
              Give your customers the high-end experience they deserve.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <GalleryImage src="https://images.openai.com/static-rsc-4/EqDjby6zMD40bv_IrJKM4PfcTp7hvVxDa5Z-1dQqWlQUisDG4YsS6ftlafNpZIE2ZFOL3219FC7o4MgstaLM-mNcfuyp855z8JHnSYQWsGZ_lXQcL8oOMqlFAB8PFFFAmY6TqCCAwKY5qvRMdsQcfV34KMW3D6jGSaPwKqGubM6RFElNDvvB58rW4dM34HHF?purpose=fullsize" />
            <GalleryImage src="https://images.openai.com/static-rsc-4/TyRtziC8Wg1I3vVHGEvXkNJwJAUbQjz0hn9_UPzqPCVoUE1UunlgJnfa9eHP7KuOXLcteh5HgKAfIzZOv56pA25Nh0RBL4T4nouCYIZ8_d2hdTGbNNWjIG6_i1KiD9FdehY8PJ2jagRw9zRu-pnckXoekUHsCzPo81CtVoddlwoCXArRhJeaJO8YbPQihX87?purpose=fullsize" />
            <GalleryImage src="https://images.openai.com/static-rsc-4/3mvWH9QMHOt3nHKjpy7o-5EQTC6YVu45-8v3kI_T49wqecDiCdBc2DOt4AnC-5Hbvphk3ixnuIegIA_kJpO08N5sHZa0eNKwmhGpUpDrTJg_uwvX9IH1ygeU5L0doFcue2Id10kPnGfSC42pgSiUMyz3jZIkgy2P-YbyROtvM5XMCrmtBgbgoFrazDzr0zgS?purpose=fullsize" />
            <GalleryImage src="https://images.openai.com/static-rsc-4/p-vXWnjDR5YH6hgefGjAbagLLtd69e2DLmJdfpczPOlvDqRLgXifawRtueYtyHrap6TZXK_CiJL4RHKRqrVTL_eOkU_s2Q29pA_GpkYQqdvtrYgGfv3RJOTWMx5LagrvDJoy2CHOZeTsk31-X2rm5NZi0z_bS-xEl01ivpgtj9Cp57YG5HP2U8F2XfaRpyQK?purpose=fullsize" />
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight text-center mb-16">
            Loved by founders
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Testimonial
              quote="TradePilot completely transformed how we handle our backend. The API is beautifully designed and the admin panel is a joy to use."
              author="Sarah Jenkins"
              role="CTO, Lumina"
              img="https://images.openai.com/static-rsc-4/42uDmrVHuB89yc2tnQ0cUvoIacjvSp9rtT9syQgGEys_e7qXLYzad_QN4qHiLAx5i-4QA3VGRHBnhZEVYUul_5x9-1nqtSiO7EDhLGVar1kCodgsZohzew4fKVP870Ggz5MvsH3ndjA5v0Ec9OVHoU3bdtWH1FCAcYQmkrNc655bG6INlShSdK9a_TdtXIPJ?purpose=fullsize"
            />
            <Testimonial
              quote="The AI features alone save us hours every week. Writing product descriptions used to be a chore, now it takes one click."
              author="David Chen"
              role="Founder, Nexus"
              img="https://images.openai.com/static-rsc-4/p8vLVsOaI6Hoj1EIrk70cEqWOoxs48ziEm0Mb8VM2G-EmzGdHu3nsKmhUGRzD0Tc-Ph9-fdkp3Fj6SZxJQLzoo_UIkGzNKjmncfwDCEFiKo-51arCsM0YMF0bICJh7HoDIbEbCxlTGGAaWNa0ay-ZBM05OF6CLSI-hZ-0ncwiqKYZwhb5f5P4lnm3hiItP0H?purpose=fullsize"
            />
            <Testimonial
              quote="Moving to a headless setup with TradePilot was the best technical decision we made this year. Supremely reliable."
              author="Aisha Balogun"
              role="Lead Developer, Vanguard"
              img="https://images.openai.com/static-rsc-4/u40NBP0EeGF9Yg01eYV3Yc2kpHmRnPkLRB4vmwir3BRtWAY5cvbBr0PcBUalB4Eey-KtKt87YcO9DpgsxZfwPfNe7f_TNvAypsWpK2QiXz4NdLJ882wmfGH-sasMkp5UMKIiEQheMrOXIIL1kE4r91QZYjJ6AWa4QfxUlOG5D2vihkxhQ0Hqn6y5Dayz2wY1?purpose=fullsize"
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6 bg-indigo-600 text-white text-center">
        <div className="max-w-3xl mx-auto space-y-8">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight">
            Ready to launch?
          </h2>
          <p className="text-indigo-100 text-lg">
            Join thousands of businesses building on TradePilot.
          </p>
          <div className="flex justify-center gap-4 pt-4">
            <Link
              href="/admin/signup"
              className="bg-white text-indigo-600 px-8 py-4 rounded-xl font-bold hover:bg-slate-50 transition-colors shadow-xl"
            >
              Start Building Now
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 py-16 px-6 text-sm text-slate-400">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-8 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-white">
              <Zap className="w-5 h-5 text-indigo-500" />
              <span className="font-bold text-xl tracking-tight text-white">
                TradePilot
              </span>
            </div>
            <p className="text-slate-400 mb-6">
              The premium commerce infrastructure for modern African merchants. Secure, fast, and scalable.
            </p>
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-white mb-3 tracking-wider uppercase">Join the Waitlist</h4>
              <WaitlistForm />
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4">Product</h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="#features"
                  className="hover:text-white transition-colors"
                >
                  Features
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="hover:text-white transition-colors"
                >
                  Pricing
                </Link>
              </li>
              <li>
                <Link
                  href="/changelog"
                  className="hover:text-white transition-colors"
                >
                  Changelog
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4">Developers</h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/docs"
                  className="hover:text-white transition-colors"
                >
                  Documentation
                </Link>
              </li>
              <li>
                <Link href="/docs" className="hover:text-white transition-colors">
                  API Reference
                </Link>
              </li>
              <li>
                <Link href="https://github.com" className="hover:text-white transition-colors">
                  GitHub
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4">Company</h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/about"
                  className="hover:text-white transition-colors"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="hover:text-white transition-colors"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>© 2026 TradePilot Inc. All rights reserved.</div>
          <div className="flex gap-6">
            <Link href="/about" className="hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/about" className="hover:text-white">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  title,
  desc,
  icon,
}: {
  title: string;
  desc: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all group">
      <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <h3 className="font-bold text-xl mb-3 text-slate-900">{title}</h3>
      <p className="text-slate-600 leading-relaxed">{desc}</p>
    </div>
  );
}

function Step({
  number,
  title,
  desc,
}: {
  number: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="relative z-10 flex flex-col items-center text-center">
      <div className="w-16 h-16 bg-slate-900 border-4 border-slate-800 rounded-full flex items-center justify-center text-xl font-bold text-indigo-400 mb-6 shadow-xl">
        {number}
      </div>
      <h3 className="text-xl font-bold mb-2 text-white">{title}</h3>
      <p className="text-slate-400">{desc}</p>
    </div>
  );
}

function GalleryImage({ src }: { src: string }) {
  return (
    <div className="relative aspect-[4/5] rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all cursor-pointer group">
      <Image
        src={src}
        alt="Gallery"
        fill
        sizes="(max-width: 768px) 50vw, 25vw"
        className="object-cover group-hover:scale-105 transition-transform duration-500"
      />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors"></div>
    </div>
  );
}

function Testimonial({
  quote,
  author,
  role,
  img,
}: {
  quote: string;
  author: string;
  role: string;
  img: string;
}) {
  return (
    <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100 flex flex-col h-full">
      <div className="flex-1">
        <div className="flex gap-1 mb-4 text-amber-400">
          {[...Array(5)].map((_, i) => (
            <svg key={i} className="w-5 h-5 fill-current" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          ))}
        </div>
        <p className="text-slate-700 italic text-lg leading-relaxed mb-8">
          &ldquo;{quote}&rdquo;
        </p>
      </div>
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full overflow-hidden relative">
          <Image src={img} alt={author} fill sizes="48px" className="object-cover" />
        </div>
        <div>
          <div className="font-bold text-slate-900">{author}</div>
          <div className="text-sm text-slate-500">{role}</div>
        </div>
      </div>
    </div>
  );
}
