"use client";

import { useState, useEffect } from "react";
import {
  Key,
  Plus,
  Trash2,
  Copy,
  CheckCircle2,
  ShieldAlert,
  X,
  RefreshCw,
  Download
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { format } from "date-fns";
import { useToast } from "@/components/ToastProvider";

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const toast = useToast();

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [showSdkModal, setShowSdkModal] = useState<string | null>(null);
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [newKeyLabel, setNewKeyLabel] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await fetchApi("/admin/merchants/me/keys");
      setKeys(data);
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch API keys.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const data = await fetchApi("/admin/merchants/me/keys", {
        method: "POST",
        body: JSON.stringify({ label: newKeyLabel, scopes: ["*"] }),
      });
      setNewRawKey(data.api_key);
      await fetchData();
    } catch (err: any) {
      toast.error(err.message || "Failed to generate key.");
    } finally {
      setGenerating(false);
    }
  };

  const handleRevoke = async (keyId: string) => {
    if (!confirm("Are you sure? This will immediately break any integration using this key.")) return;
    try {
      await fetchApi(`/admin/merchants/me/keys/${keyId}`, { method: "DELETE" });
      toast.success("API key revoked.");
      await fetchData();
    } catch (err: any) {
      toast.error(err.message || "Failed to revoke key.");
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(null), 2000);
  };

  const closeAndClearModal = () => {
    setShowModal(false);
    setNewRawKey(null);
    setNewKeyLabel("");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">API Keys</h1>
          <p className="text-slate-500">Manage your secret keys for API authentication.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={fetchData}
            className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          
          <button
            onClick={() => setShowSdkModal("node")}
            className="bg-white text-slate-700 border border-slate-200 px-4 py-2 text-sm rounded-lg font-medium hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" /> Node.js SDK
          </button>
          <button
            onClick={() => setShowSdkModal("python")}
            className="bg-white text-slate-700 border border-slate-200 px-4 py-2 text-sm rounded-lg font-medium hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" /> Python SDK
          </button>
          <button
            onClick={() => setShowSdkModal("php")}
            className="bg-white text-slate-700 border border-slate-200 px-4 py-2 text-sm rounded-lg font-medium hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" /> PHP SDK
          </button>

          <button
            onClick={() => setShowModal(true)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm ml-auto"
          >
            <Plus className="w-4 h-4" /> Generate New Key
          </button>
        </div>
      </div>

      {/* Security warning */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 text-amber-800 text-sm">
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
        <p>
          Your API keys carry many privileges — keep them secure! Do not share secret keys publicly
          in GitHub, client-side code, or anywhere else.
        </p>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Key Prefix</th>
                <th className="px-6 py-4">Created</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                [...Array(3)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-6 py-4">
                      <div className="h-5 bg-slate-100 rounded animate-pulse w-full" />
                    </td>
                  </tr>
                ))
              ) : keys.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center">
                    <Key className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500 font-medium">No API keys yet</p>
                    <p className="text-slate-400 text-xs mt-1">Generate your first key to start using the API</p>
                  </td>
                </tr>
              ) : (
                keys.map((key) => (
                  <tr key={key.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">{key.label}</td>
                    <td className="px-6 py-4">
                      <code className="bg-slate-100 px-2 py-1 rounded text-slate-700 font-mono text-xs">
                        {key.key_prefix}_•••••_{key.key_suffix}
                      </code>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {key.created_at ? format(new Date(key.created_at), "MMM d, yyyy") : "—"}
                    </td>
                    <td className="px-6 py-4">
                      {key.is_active ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700">
                          Revoked
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {key.is_active && (
                        <button
                          onClick={() => handleRevoke(key.id)}
                          className="text-red-500 hover:text-red-700 font-medium inline-flex items-center gap-1 px-3 py-1.5 hover:bg-red-50 rounded-lg transition-colors text-sm"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generate Key Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Key className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-lg">Generate API Key</h3>
              </div>
              {!newRawKey && (
                <button onClick={closeAndClearModal} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="p-6 space-y-4">
              {!newRawKey ? (
                <form onSubmit={handleGenerate} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Key Name / Label</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Production Storefront"
                      value={newKeyLabel}
                      onChange={(e) => setNewKeyLabel(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    />
                    <p className="text-xs text-slate-400 mt-1.5">Choose a descriptive name so you can identify this key later.</p>
                  </div>
                  <button
                    type="submit"
                    disabled={generating || !newKeyLabel.trim()}
                    className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  >
                    {generating ? "Generating..." : "Generate Key"}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-800 text-sm flex gap-3">
                    <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Copy your key now — it won't be shown again!</p>
                      <p className="text-amber-700 text-xs mt-0.5">Store it somewhere safe like a password manager.</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-3 bg-slate-900 border border-slate-700 rounded-xl">
                    <code className="text-sm font-mono text-emerald-400 break-all select-all flex-1 leading-relaxed">
                      {newRawKey}
                    </code>
                    <button
                      onClick={() => handleCopy(newRawKey, "new")}
                      className="p-2 bg-slate-700 text-slate-300 rounded-lg shrink-0 hover:bg-slate-600 hover:text-white transition-colors"
                    >
                      {copied === "new" ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>

                  <button
                    onClick={closeAndClearModal}
                    className="w-full bg-slate-900 text-white py-2.5 rounded-lg font-medium hover:bg-slate-800 transition-colors"
                  >
                    ✓ I've copied it safely — close
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* SDK Snippet Modal */}
      {showSdkModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-bold text-lg capitalize">{showSdkModal} SDK Setup</h3>
              <button onClick={() => setShowSdkModal(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 bg-slate-50">
              <pre className="bg-slate-900 text-slate-300 p-4 rounded-xl text-sm overflow-x-auto">
                {showSdkModal === "node" && `import { TradePilot } from 'tradepilot-sdk';\n\nconst client = new TradePilot({\n  apiKey: 'YOUR_API_KEY',\n});\n\nconst products = await client.products.list();\nconsole.log(products);`}
                {showSdkModal === "python" && `from tradepilot import TradePilot\n\nclient = TradePilot(api_key="YOUR_API_KEY")\n\nproducts = client.products.list()\nprint(products)`}
                {showSdkModal === "php" && `<?php\nrequire 'vendor/autoload.php';\n\nuse TradePilot\\Client;\n\n$client = new Client('YOUR_API_KEY');\n$products = $client->products->list();\nprint_r($products);`}
              </pre>
            </div>
            <div className="p-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowSdkModal(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
