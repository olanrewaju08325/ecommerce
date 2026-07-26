"use client";

import { Code2, Terminal, BookOpen, Key, Link as LinkIcon, CheckCircle2, Copy } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";

export default function ApiDocsPage() {
  const [activeTab, setActiveTab] = useState<"js" | "python" | "curl">("curl");
  const toast = useToast();

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Code copied to clipboard!");
  };

  const getCodeSnippet = () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    switch (activeTab) {
      case "curl":
        return `curl -X GET "${apiUrl}/products" \\
  -H "X-API-Key: ecom_live_your_secret_key" \\
  -H "X-Merchant-Id: your_merchant_id" \\
  -H "Content-Type: application/json"`;
      case "js":
        return `const fetchProducts = async () => {
  const response = await fetch("${apiUrl}/products", {
    method: "GET",
    headers: {
      "X-API-Key": "ecom_live_your_secret_key",
      "X-Merchant-Id": "your_merchant_id",
      "Content-Type": "application/json"
    }
  });
  
  const data = await response.json();
  console.log(data);
};`;
      case "python":
        return `import requests

url = "${apiUrl}/products"
headers = {
    "X-API-Key": "ecom_live_your_secret_key",
    "X-Merchant-Id": "your_merchant_id",
    "Content-Type": "application/json"
}

response = requests.get(url, headers=headers)
print(response.json())`;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <BookOpen className="w-8 h-8 text-indigo-600" /> API Documentation
        </h1>
        <p className="text-slate-500 text-lg">
          Learn how to integrate your custom storefront or mobile app with TradePilot's headless e-commerce engine.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm col-span-2">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Key className="w-5 h-5 text-indigo-600" /> Authentication
          </h2>
          <p className="text-slate-600 mb-4 leading-relaxed">
            All API requests require authentication. You must include two headers in every request you make to the TradePilot API:
          </p>
          <ul className="space-y-3 mb-6">
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-slate-900 font-mono text-sm bg-slate-100 w-fit px-1.5 py-0.5 rounded">X-Merchant-Id</strong>
                <span className="text-slate-500 text-sm">Your unique merchant identifier, found in Settings.</span>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-slate-900 font-mono text-sm bg-slate-100 w-fit px-1.5 py-0.5 rounded">X-API-Key</strong>
                <span className="text-slate-500 text-sm">Your secret API key, generated in the API Keys tab.</span>
              </div>
            </li>
          </ul>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-800 text-sm">
            <strong>Security Note:</strong> Never expose your secret API keys in client-side code (like in the browser). API requests should always be made from your secure backend server.
          </div>
        </div>

        <div className="bg-indigo-900 text-white p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-lg mb-2">Base URL</h3>
            <code className="block bg-indigo-950 p-3 rounded-lg text-indigo-200 font-mono text-sm break-all">
              {process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}
            </code>
          </div>
          <div className="mt-8">
            <h3 className="font-bold text-lg mb-2">Need help?</h3>
            <p className="text-indigo-200 text-sm mb-4">
              Our support team is available 24/7 to help you with integration issues.
            </p>
            <button className="bg-white text-indigo-900 px-4 py-2 rounded-lg font-medium text-sm hover:bg-indigo-50 transition-colors w-full">
              Contact Support
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 p-4 flex items-center gap-4">
          <Terminal className="w-5 h-5 text-slate-500" />
          <h2 className="font-bold text-slate-900">Example Request</h2>
        </div>
        <div className="flex border-b border-slate-200">
          <button 
            onClick={() => setActiveTab("curl")}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === "curl" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-900"}`}
          >
            cURL
          </button>
          <button 
            onClick={() => setActiveTab("js")}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === "js" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-900"}`}
          >
            Node.js / Fetch
          </button>
          <button 
            onClick={() => setActiveTab("python")}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === "python" ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-900"}`}
          >
            Python
          </button>
        </div>
        <div className="p-4 bg-slate-900 relative group">
          <pre className="text-slate-300 font-mono text-sm p-4 overflow-x-auto">
            {getCodeSnippet()}
          </pre>
          <button 
            onClick={() => handleCopy(getCodeSnippet())}
            className="absolute top-4 right-4 p-2 bg-slate-800 text-slate-300 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-slate-700 hover:text-white"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-300 transition-colors cursor-pointer group">
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <LinkIcon className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg mb-2 text-slate-900">Webhooks API</h3>
          <p className="text-slate-500 text-sm">
            Listen for real-time events like order creation, payment success, and inventory updates.
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-300 transition-colors cursor-pointer group">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Code2 className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-lg mb-2 text-slate-900">Storefront SDKs</h3>
          <p className="text-slate-500 text-sm">
            Download our official SDKs for React, Next.js, and React Native to build faster.
          </p>
        </div>
      </div>
    </div>
  );
}
