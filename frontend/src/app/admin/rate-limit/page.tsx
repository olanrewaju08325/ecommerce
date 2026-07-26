"use client";

import Link from "next/link";
import { AlertOctagon, ArrowLeft, Clock } from "lucide-react";
import { useRouter } from "next/navigation";

export default function RateLimitPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
        <div className="p-10 text-center space-y-6">
          <div className="mx-auto w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center">
            <AlertOctagon className="w-10 h-10 text-rose-500" />
          </div>
          
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Whoa there!</h1>
            <p className="text-slate-500 mt-3 text-lg leading-relaxed">
              You're going a little too fast. We've temporarily paused your requests to keep the platform safe.
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-center gap-3 border border-slate-100">
            <Clock className="w-5 h-5 text-slate-400" />
            <span className="text-sm font-medium text-slate-600">
              Please wait a minute before trying again.
            </span>
          </div>
        </div>

        <div className="bg-slate-50 p-6 border-t border-slate-100">
          <button 
            onClick={() => router.back()}
            className="w-full bg-slate-900 text-white py-3.5 rounded-xl font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
