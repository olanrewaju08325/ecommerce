"use client";

import { useState } from "react";
import { fetchApi } from "@/lib/api";
import { BookOpen, Send, CheckCircle2, XCircle, Activity, ChevronRight } from "lucide-react";
import Link from "next/link";

interface SimulationResult {
  success: boolean;
  status_code?: number;
  response_body?: string;
  time_ms: number;
  error?: string;
  payload_sent: any;
}

export default function WebhookSimulator() {
  const [url, setUrl] = useState("");
  const [eventType, setEventType] = useState("order.created");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    setLoading(true);
    setResult(null);
    try {
      const res = await fetchApi("/admin/webhooks/simulate", {
        method: "POST",
        body: JSON.stringify({ url, event_type: eventType })
      }) as SimulationResult;
      setResult(res);
    } catch (err: any) {
      setResult({
        success: false,
        error: err.message || "Network Error",
        time_ms: 0,
        payload_sent: {}
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex items-center gap-2 text-sm text-slate-500 mb-6">
        <Link href="/admin/settings" className="hover:text-slate-900">Settings</Link>
        <ChevronRight className="w-4 h-4" />
        <span className="text-slate-900 font-medium">Webhook Simulator</span>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
          <BookOpen className="w-7 h-7 text-indigo-600" />
          Webhook Simulator
        </h1>
        <p className="text-slate-500 mt-2">
          Send mock payloads to your external endpoints to test your integration without creating real orders.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <form onSubmit={handleSimulate} className="p-6 border-b border-slate-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Target URL</label>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-api.com/webhooks"
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Event Type</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
              >
                <option value="order.created">order.created</option>
                <option value="order.paid">order.paid</option>
                <option value="product.created">product.created</option>
              </select>
            </div>
          </div>
          
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading || !url}
              className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Send Test Payload
            </button>
          </div>
        </form>

        {result && (
          <div className="p-6 bg-slate-50">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Simulation Result</h3>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 flex items-center gap-1 font-mono">
                  <Activity className="w-3.5 h-3.5" /> {result.time_ms}ms
                </span>
                {result.success ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" /> HTTP {result.status_code}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
                    <XCircle className="w-3.5 h-3.5" /> Failed
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-2">Payload Sent</h4>
                <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
                  <pre className="text-xs text-emerald-400 font-mono">
                    {JSON.stringify(result.payload_sent, null, 2)}
                  </pre>
                </div>
              </div>
              
              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-2">Response Received</h4>
                <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto h-full max-h-[300px]">
                  {result.error ? (
                    <div className="text-red-400 text-xs font-mono">{result.error}</div>
                  ) : (
                    <pre className="text-xs text-slate-300 font-mono whitespace-pre-wrap">
                      {result.response_body || "(Empty Response)"}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
