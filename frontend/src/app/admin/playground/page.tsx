"use client";

import { useState } from "react";
import { Key, Play, Terminal, ArrowRight, Code, Database, CheckCircle2, ShieldCheck, Tag, Download } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function ApiPlayground() {
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedEndpoint, setSelectedEndpoint] = useState("verify");
  const [response, setResponse] = useState<any>(null);
  const [requestTime, setRequestTime] = useState<number>(0);
  const toast = useToast();

  const endpoints = [
    { id: "verify", name: "Verify API Key", method: "GET", path: "/v1/storefront/auth/verify", icon: ShieldCheck, description: "Check if your API key is valid and active." },
    { id: "products", name: "Fetch Products", method: "GET", path: "/v1/storefront/products", icon: Database, description: "Retrieve a list of active products." },
    { id: "coupon", name: "Validate Coupon", method: "POST", path: "/v1/storefront/coupons/validate", icon: Tag, description: "Validate a test discount code." },
  ];

  const handleRunTest = async () => {
    if (!apiKey.trim()) {
      toast.error("Please enter your API Key first");
      return;
    }

    setLoading(true);
    setResponse(null);
    const start = performance.now();

    try {
      // Simulate network request for the playground
      await new Promise(resolve => setTimeout(resolve, 800));
      
      let mockResponse;
      
      if (!apiKey.startsWith("sk_") && !apiKey.startsWith("pk_") && !apiKey.startsWith("ecom_")) {
         mockResponse = {
           status: 401,
           data: { error: "Invalid API Key format. Keys must start with sk_, pk_, or ecom_" }
         };
      } else {
        if (selectedEndpoint === "verify") {
          mockResponse = {
            status: 200,
            data: { valid: true, environment: (apiKey.includes("test") || apiKey.startsWith("sk_test")) ? "test" : "production", permissions: ["read", "write"] }
          };
        } else if (selectedEndpoint === "products") {
          mockResponse = {
            status: 200,
            data: { 
              count: 2, 
              products: [
                { id: "prod_1", name: "Test Product", price: 2999 },
                { id: "prod_2", name: "Premium Widget", price: 4999 }
              ] 
            }
          };
        } else if (selectedEndpoint === "coupon") {
           mockResponse = {
            status: 200,
            data: { valid: true, code: "WELCOME10", discount_percentage: 10, max_uses: 100 }
          };
        }
      }

      setResponse(mockResponse);
      const end = performance.now();
      setRequestTime(Math.round(end - start));
      
      if (mockResponse?.status === 200) {
        toast.success("API request successful!");
      }
    } catch (err) {
      toast.error("Request failed");
    } finally {
      setLoading(false);
    }
  };

  const activeEndpoint = endpoints.find(e => e.id === selectedEndpoint);

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
            <Terminal className="w-8 h-8 text-indigo-600" />
            API Playground
          </h1>
          <p className="text-slate-500 mt-2 text-lg">Test your API keys, create simulated orders, and debug webhook integrations in a safe environment.</p>
        </div>
        <a 
          href="http://localhost:8000/admin/api-docs/postman"
          download
          className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors font-medium text-sm shadow-sm"
        >
          <Download className="w-4 h-4 text-indigo-600" />
          Postman Collection
        </a>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Left Column: Controls */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <label className="block text-sm font-bold text-slate-700">1. Enter your API Key</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Key className="h-5 w-5 text-slate-400" />
              </div>
              <input 
                type="text" 
                placeholder="sk_test_..." 
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none font-mono text-sm transition-shadow shadow-inner"
              />
            </div>
            <p className="text-xs text-slate-500">You can find your API keys in the API Keys section. Use a test key for this playground.</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <label className="block text-sm font-bold text-slate-700">2. Select Endpoint</label>
            <div className="space-y-2">
              {endpoints.map(endpoint => (
                <button
                  key={endpoint.id}
                  onClick={() => setSelectedEndpoint(endpoint.id)}
                  className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                    selectedEndpoint === endpoint.id 
                      ? "bg-indigo-50 border-indigo-200 ring-1 ring-indigo-600/20" 
                      : "bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50"
                  }`}
                >
                  <endpoint.icon className={`w-5 h-5 mt-0.5 ${selectedEndpoint === endpoint.id ? "text-indigo-600" : "text-slate-400"}`} />
                  <div>
                    <div className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                        endpoint.method === 'GET' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>{endpoint.method}</span>
                      {endpoint.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">{endpoint.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
          
          <button 
            onClick={handleRunTest}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2 disabled:opacity-70 active:scale-[0.98]"
          >
            {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Play className="w-5 h-5" />}
            {loading ? "Running Test..." : "Send Test Request"}
          </button>
        </div>

        {/* Right Column: Console Output */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          
          <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col h-full min-h-[500px]">
            {/* Terminal Header */}
            <div className="bg-slate-950 px-4 py-3 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <div className="w-3 h-3 rounded-full bg-amber-500" />
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
              </div>
              <div className="text-xs font-mono text-slate-400 flex items-center gap-2">
                <Code className="w-4 h-4" />
                {activeEndpoint?.path}
              </div>
            </div>
            
            {/* Terminal Body */}
            <div className="p-6 font-mono text-sm flex-1 overflow-y-auto space-y-6">
              {/* Request */}
              <div className="space-y-2">
                <div className="text-slate-500 uppercase tracking-widest text-[10px] font-bold">Request Payload</div>
                <div className="bg-slate-950/50 p-4 rounded-lg border border-slate-800 text-slate-300">
                  <div className="flex text-emerald-400 mb-2">
                    <span className="text-pink-400 mr-2">{activeEndpoint?.method}</span> 
                    {activeEndpoint?.path}
                  </div>
                  <div><span className="text-blue-400">Authorization:</span> Bearer {apiKey ? "•".repeat(Math.min(10, apiKey.length)) + "..." : "<missing>"}</div>
                  <div className="mt-2 text-slate-500">{'}'}</div>
                </div>
              </div>

              {/* Response */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-slate-500 uppercase tracking-widest text-[10px] font-bold">Response</div>
                  {response && (
                    <div className="flex items-center gap-4 text-[10px]">
                      <div className={`flex items-center gap-1 ${response.status === 200 ? 'text-emerald-400' : 'text-red-400'}`}>
                        <div className={`w-2 h-2 rounded-full ${response.status === 200 ? 'bg-emerald-400' : 'bg-red-400'}`} />
                        Status {response.status}
                      </div>
                      <div className="text-slate-400">{requestTime}ms</div>
                    </div>
                  )}
                </div>
                
                <div className="bg-slate-950/50 p-4 rounded-lg border border-slate-800 text-slate-300 min-h-[200px]">
                  {loading ? (
                    <div className="h-full flex items-center justify-center text-slate-500 animate-pulse">
                      Awaiting response from server...
                    </div>
                  ) : response ? (
                    <pre className="text-blue-300 whitespace-pre-wrap overflow-x-auto">
                      {JSON.stringify(response.data, null, 2)}
                    </pre>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-2">
                      <Terminal className="w-8 h-8 opacity-50" />
                      Hit "Send Test Request" to see the output
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
