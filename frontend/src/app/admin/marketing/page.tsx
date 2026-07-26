"use client";

import { useState, useEffect } from "react";
import { Mail, Send, Save, Clock, Users } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";

interface Newsletter {
  id: string;
  subject: string;
  html_content: string;
  status: string;
  created_at: string;
  sent_at: string | null;
}

interface AbandonedCart {
  id: string;
  cart_id: string;
  status: string;
  discount_code: string;
  email_sent_at: string;
  created_at: string;
}

export default function MarketingPage() {
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDrafting, setIsDrafting] = useState(false);
  const [subject, setSubject] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const loadNewsletters = async () => {
    try {
      const data = await fetchApi("/admin/marketing/newsletters");
      setNewsletters(data || []);
    } catch {
      toast.error("Failed to load newsletters");
    }
  };
  
  const [abandonedCarts, setAbandonedCarts] = useState<AbandonedCart[]>([]);
  const [activeTab, setActiveTab] = useState("newsletters");
  
  const loadAbandonedCarts = async () => {
    try {
      const data = await fetchApi("/admin/marketing/abandoned-carts");
      setAbandonedCarts(data || []);
    } catch {
      toast.error("Failed to load abandoned carts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadNewsletters();
    loadAbandonedCarts();
  }, []);

  const handleSave = async (sendNow: boolean) => {
    if (!subject || !htmlContent) {
      toast.warning("Subject and content are required");
      return;
    }
    
    setSaving(true);
    try {
      await fetchApi("/admin/marketing/newsletters", {
        method: "POST",
        body: JSON.stringify({
          subject,
          html_content: htmlContent,
          send_now: sendNow,
        }),
      });
      toast.success(sendNow ? "Newsletter sent!" : "Draft saved");
      setIsDrafting(false);
      setSubject("");
      setHtmlContent("");
      loadNewsletters();
    } catch {
      toast.error("Failed to save newsletter");
    } finally {
      setSaving(false);
    }
  };

  const handleScanCarts = async () => {
    setLoading(true);
    try {
      const res = await fetchApi("/admin/marketing/abandoned-carts/scan", { method: "POST" });
      toast.success(res.message || "Scan complete");
      loadAbandonedCarts();
    } catch {
      toast.error("Failed to scan carts");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Email Marketing
          </h1>
          <p className="text-slate-500">
            Draft and send newsletters to your customers.
          </p>
        </div>
        <button
          onClick={() => setIsDrafting(!isDrafting)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm"
        >
          {isDrafting ? "Cancel Draft" : "New Campaign"}
        </button>
      </div>

      <div className="flex gap-4 border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab("newsletters")}
          className={`pb-4 px-2 font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "newsletters" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Mail className="w-4 h-4" /> Newsletters
        </button>
        <button
          onClick={() => setActiveTab("abandoned_carts")}
          className={`pb-4 px-2 font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "abandoned_carts" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Clock className="w-4 h-4" /> Abandoned Carts
        </button>
      </div>

      {activeTab === "newsletters" ? (
        <>
      {isDrafting && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <h2 className="text-lg font-bold text-slate-900">Draft Newsletter</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Subject Line
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Big Summer Sale!"
              className="w-full border border-slate-200 rounded-lg px-4 py-2 outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              HTML Content
            </label>
            <textarea
              value={htmlContent}
              onChange={(e) => setHtmlContent(e.target.value)}
              rows={10}
              placeholder="<h1>Your email content here...</h1>"
              className="w-full border border-slate-200 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 font-mono text-sm"
            />
          </div>
          <div className="flex gap-4 pt-4 border-t border-slate-100">
            <button
              disabled={saving}
              onClick={() => handleSave(false)}
              className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Save Draft
            </button>
            <button
              disabled={saving}
              onClick={() => handleSave(true)}
              className="px-4 py-2 text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Send Now
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
          <Mail className="w-5 h-5 text-slate-400" />
          <h3 className="font-bold text-slate-700">Campaign History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
              <tr>
                <th className="px-6 py-4">Subject</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Created At</th>
                <th className="px-6 py-4">Sent At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                    Loading campaigns...
                  </td>
                </tr>
              ) : newsletters.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                    No marketing campaigns yet.
                  </td>
                </tr>
              ) : (
                newsletters.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {n.subject}
                    </td>
                    <td className="px-6 py-4">
                      {n.status === "sent" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                          <Send className="w-3 h-3" /> Sent
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">
                          <Clock className="w-3 h-3" /> Draft
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(n.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {n.sent_at ? new Date(n.sent_at).toLocaleDateString() : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-slate-400" />
              <h3 className="font-bold text-slate-700">Abandoned Cart Recovery</h3>
            </div>
            <button onClick={handleScanCarts} className="text-xs bg-white border border-slate-200 shadow-sm px-3 py-1.5 rounded-lg font-medium text-slate-700 hover:bg-slate-50 transition-colors">
              Force Scan Now
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                <tr>
                  <th className="px-6 py-4">Cart ID</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Discount Sent</th>
                  <th className="px-6 py-4">Sent At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                      Loading...
                    </td>
                  </tr>
                ) : abandonedCarts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                      No abandoned carts detected.
                    </td>
                  </tr>
                ) : (
                  abandonedCarts.map((cart) => (
                    <tr key={cart.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-mono text-xs text-slate-500">
                        {cart.cart_id}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${cart.status === 'recovered' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                           {cart.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {cart.discount_code || "-"}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {cart.email_sent_at ? new Date(cart.email_sent_at).toLocaleString() : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
