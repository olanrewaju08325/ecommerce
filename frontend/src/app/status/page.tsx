"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { Activity, CheckCircle, XCircle, AlertTriangle, RefreshCw } from "lucide-react";

export default function StatusPage() {
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:8000/status");
      const data = await res.json();
      setStatus(data);
    } catch {
      setStatus({ status: "degraded", services: {}, error: "Cannot reach backend" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const StatusIcon = ({ s }: { s: string }) => {
    if (s === "operational") return <CheckCircle className="w-5 h-5 text-emerald-500" />;
    if (s === "not_configured") return <AlertTriangle className="w-5 h-5 text-amber-500" />;
    return <XCircle className="w-5 h-5 text-red-500" />;
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <div className="max-w-3xl mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <div className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold mb-6 ${
            status?.status === "operational" 
              ? "bg-emerald-100 text-emerald-800" 
              : "bg-red-100 text-red-800"
          }`}>
            <div className={`w-2 h-2 rounded-full animate-pulse ${status?.status === "operational" ? "bg-emerald-500" : "bg-red-500"}`} />
            {loading ? "Checking..." : status?.status === "operational" ? "All Systems Operational" : "Degraded Performance"}
          </div>
          <h1 className="text-4xl font-bold text-slate-900">TradePilot Status</h1>
          <p className="text-slate-500 mt-2">Real-time platform health information</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-8">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Platform Services</h2>
            <button onClick={load} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>
          {loading ? (
            <div className="p-8 text-center text-slate-400 text-sm animate-pulse">Checking services...</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {status?.services && Object.entries(status.services).map(([name, info]: [string, any]) => (
                <div key={name} className="px-6 py-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900 capitalize">{name.replace(/_/g, " ")}</p>
                    {info.error && <p className="text-xs text-red-500 mt-0.5">{info.error}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusIcon s={info.status} />
                    <span className={`text-sm font-medium capitalize ${
                      info.status === "operational" ? "text-emerald-600" :
                      info.status === "not_configured" ? "text-amber-600" : "text-red-600"
                    }`}>
                      {info.status?.replace("_", " ")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-400">
          Last updated: {status?.timestamp ? new Date(status.timestamp).toLocaleString() : "—"}
        </p>
      </div>
    </div>
  );
}
