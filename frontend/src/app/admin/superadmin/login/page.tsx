"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { ShieldCheck, ArrowRight, Lock, Key } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export default function SuperadminLogin() {
  const [step, setStep] = useState<"login" | "totp">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [authData, setAuthData] = useState<{
    requires_2fa_setup?: boolean;
    requires_totp?: boolean;
    temp_token?: string;
    totp_uri?: string;
    totp_secret?: string;
  } | null>(null);

  const router = useRouter();
  const toast = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await fetchApi("/admin/superadmin/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setAuthData(data);
      setStep("totp");
    } catch (err: any) {
      toast.error(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authData?.temp_token || !totpCode) return;
    
    setLoading(true);
    try {
      const data = await fetchApi("/admin/superadmin/auth/verify-totp", {
        method: "POST",
        body: JSON.stringify({
          temp_token: authData.temp_token,
          totp_code: totpCode,
        }),
      });
      
      // Store the superadmin token securely in a cookie and local storage
      document.cookie = `access_token=${data.access_token}; path=/; max-age=${8 * 3600}; SameSite=Strict; Secure`;
      localStorage.setItem("admin_token", data.access_token);
      
      toast.success("Authentication successful");
      router.push("/admin/superadmin");
    } catch (err: any) {
      toast.error(err.message || "Invalid TOTP code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[600px] bg-indigo-600/20 blur-[150px] rounded-full pointer-events-none"></div>
      
      <div className="relative z-10 w-full max-w-md">
        <div className="bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-slate-800 shadow-2xl p-8">
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 mb-4 shadow-[0_0_30px_rgba(99,102,241,0.2)]">
              <ShieldCheck className="w-8 h-8 text-indigo-400" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Superadmin Portal</h1>
            <p className="text-slate-400 text-sm mt-2">Restricted Area. Authorized Personnel Only.</p>
          </div>

          {step === "login" && (
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  placeholder="admin@tradepilot.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  placeholder="••••••••••••"
                />
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl px-4 py-3 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mt-4 shadow-lg shadow-indigo-500/25"
              >
                {loading ? "Authenticating..." : "Continue to 2FA"}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          )}

          {step === "totp" && (
            <form onSubmit={handleVerifyTotp} className="space-y-6">
              
              {authData?.requires_2fa_setup ? (
                <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 text-center space-y-4">
                  <div className="flex justify-center">
                    <div className="bg-white p-3 rounded-xl">
                      {authData.totp_uri && (
                        <QRCodeSVG value={authData.totp_uri} size={150} level="M" />
                      )}
                    </div>
                  </div>
                  <h3 className="font-semibold text-white">Setup 2-Factor Authentication</h3>
                  <p className="text-sm text-slate-400">Scan this QR code with Google Authenticator, Authy, or your preferred 2FA app.</p>
                  
                  <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg flex flex-col items-center gap-1">
                    <span className="text-xs text-slate-500 font-medium">Secret Key (Manual Entry)</span>
                    <code className="text-indigo-400 font-mono text-sm tracking-widest">{authData.totp_secret}</code>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 flex flex-col items-center gap-3 text-center">
                  <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mb-2">
                    <Lock className="w-5 h-5 text-indigo-400" />
                  </div>
                  <h3 className="font-semibold text-white">2-Factor Authentication</h3>
                  <p className="text-sm text-slate-400">Open your authenticator app to view your code.</p>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5 flex items-center gap-2">
                  <Key className="w-4 h-4 text-slate-500" /> Authentication Code
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white text-center tracking-[0.5em] text-xl font-mono focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  placeholder="000000"
                />
              </div>

              <button
                type="submit"
                disabled={loading || totpCode.length !== 6}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl px-4 py-3 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mt-4 shadow-lg shadow-indigo-500/25"
              >
                {loading ? "Verifying..." : "Verify & Login"}
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
