"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ShieldCheck, Mail, Sparkles } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useEffect } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // OTP State
  const [needsOtp, setNeedsOtp] = useState(false);
  const [tempToken, setTempToken] = useState("");
  const [otp, setOtp] = useState("");
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  
  useEffect(() => {
    const magicToken = searchParams?.get("magic_token");
    if (magicToken) {
      setLoading(true);
      fetchApi("/admin/auth/magic-link/verify", {
        method: "POST",
        body: JSON.stringify({ token: magicToken }),
      })
      .then(async (data) => {
        localStorage.setItem("admin_token", data.access_token);
        // Use is_superadmin directly from response — no secondary /me call needed
        if (data.is_superadmin) {
          router.push("/admin/superadmin");
        } else {
          router.push("/admin/dashboard");
        }
      })
      .catch((err) => {
        setError(err.message || "Invalid or expired magic link.");
        setLoading(false);
      });
    }
  }, [searchParams, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await fetchApi("/admin/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      
      if (data.requires_otp) {
        setNeedsOtp(true);
        setTempToken(data.temp_token);
      } else {
        localStorage.setItem("admin_token", data.access_token);
        // Use is_superadmin directly from login response — no secondary /me call needed
        if (data.is_superadmin) {
          router.push("/admin/superadmin");
        } else {
          router.push("/admin/dashboard");
        }
      }
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await fetchApi("/admin/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({ temp_token: tempToken, otp }),
      });
      
      localStorage.setItem("admin_token", data.access_token);
      // Use is_superadmin directly from OTP response — no secondary /me call needed
      if (data.is_superadmin) {
        router.push("/admin/superadmin");
      } else {
        router.push("/admin/dashboard");
      }
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-6 font-sans">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm border border-neutral-100">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Welcome Back</h1>
          <p className="text-neutral-500 mt-2 text-sm">
            Sign in to your merchant dashboard
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 border border-red-100">
            {error}
          </div>
        )}

        {!needsOtp ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-900">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black transition-shadow text-slate-900"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-slate-900">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black transition-shadow pr-10 text-slate-900"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-black text-white py-2.5 rounded-lg font-medium hover:bg-neutral-800 transition-colors disabled:opacity-50 mt-4"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
              
              <div className="relative my-6 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200"></div>
                </div>
                <div className="relative bg-white px-4 text-xs text-slate-400 uppercase tracking-wider font-semibold">Or</div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <a href="http://localhost:8000/admin/auth/google/authorize" className="flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 py-2.5 rounded-lg font-medium hover:bg-slate-50 transition-colors">
                  <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                  Google
                </a>
                <a href="http://localhost:8000/admin/auth/github/authorize" className="flex items-center justify-center gap-2 bg-[#24292F] text-white py-2.5 rounded-lg font-medium hover:bg-[#24292F]/90 transition-colors">
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.268 2.75 1.022A9.606 9.606 0 0112 6.82c.85.004 1.705.114 2.504.336 1.909-1.29 2.747-1.022 2.747-1.022.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.418 22 12c0-5.523-4.477-10-10-10z"/></svg>
                  GitHub
                </a>
              </div>

              {magicLinkSent ? (
                <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl text-center">
                  <Sparkles className="w-6 h-6 text-indigo-600 mx-auto mb-2" />
                  <h3 className="font-semibold text-indigo-900 text-sm">Check your email</h3>
                  <p className="text-xs text-indigo-700 mt-1">We sent a secure login link to <strong>{email}</strong>.</p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    if (!email) {
                      setError("Please enter your email address first.");
                      return;
                    }
                    setLoading(true);
                    try {
                      await fetchApi("/admin/auth/magic-link/request", {
                        method: "POST",
                        body: JSON.stringify({ email })
                      });
                      setMagicLinkSent(true);
                      setError("");
                    } catch (err: any) {
                      setError(err.message || "Failed to send magic link");
                    } finally {
                      setLoading(false);
                    }
                  }}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-white border-2 border-indigo-100 text-indigo-700 py-2.5 rounded-lg font-semibold hover:bg-indigo-50 transition-colors disabled:opacity-50"
                >
                  <Mail className="w-4 h-4" />
                  Email me a Magic Link
                </button>
              )}
            </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="flex flex-col items-center justify-center py-2 mb-4 text-center">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold">2-Step Verification</h2>
              <p className="text-sm text-neutral-500 mt-1">
                We sent a 6-digit code to <strong>{email}</strong>
              </p>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1 text-center">
                Enter OTP
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="w-full px-4 py-3 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black transition-shadow text-center text-2xl tracking-widest font-mono text-slate-900"
                placeholder="000000"
              />
            </div>
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full bg-black text-white py-2.5 rounded-lg font-medium hover:bg-neutral-800 transition-colors disabled:opacity-50 mt-4"
            >
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>
            <button
              type="button"
              onClick={() => setNeedsOtp(false)}
              className="w-full text-neutral-500 text-sm hover:text-black font-medium mt-2"
            >
              Back to login
            </button>
          </form>
        )}

        <div className="mt-6 text-center space-y-2">
          <p className="text-sm text-neutral-600">
            <Link href="/admin/forgot-password" className="text-black font-medium hover:underline">
              Forgot your password?
            </Link>
          </p>
          <p className="text-sm text-neutral-600">
            Don't have an account?{" "}
            <Link href="/admin/signup" className="text-black font-medium hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
