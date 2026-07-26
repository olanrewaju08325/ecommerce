"use client";

import { useState, useEffect } from "react";
import { CreditCard, Check, Zap, AlertCircle } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { fetchApi } from "@/lib/api";

export default function BillingSettings() {
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState<any>(null);
  const [upgrading, setUpgrading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    loadSubscription();
  }, []);

  const loadSubscription = async () => {
    try {
      setLoading(true);
      const data = await fetchApi("/admin/billing/subscription");
      setSubscription(data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load subscription details");
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    try {
      setUpgrading(true);
      const data = await fetchApi("/admin/billing/subscribe/pro", { method: "POST" });
      setSubscription(data.subscription);
      toast.success("Upgrade request submitted for approval");
    } catch (err) {
      console.error(err);
      toast.error("Failed to process upgrade");
    } finally {
      setUpgrading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500 animate-pulse">Loading billing details...</div>;
  }

  const isPro = subscription?.plan_name === "Pro" && subscription?.status === "active";
  const isPending = subscription?.plan_name === "Pro" && subscription?.status === "pending_approval";

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
          <CreditCard className="w-8 h-8 text-indigo-600" />
          Subscription & Billing
        </h1>
        <p className="text-slate-500 mt-2">Manage your TradePilot plan and billing history.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          <div>
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Current Plan</p>
            <div className="flex items-center gap-3">
              <h2 className="text-4xl font-black text-slate-900">{subscription?.plan_name || 'Basic'}</h2>
              {subscription?.status === 'active' && (
                <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200">ACTIVE</span>
              )}
              {isPending && (
                <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full border border-amber-200">PENDING APPROVAL</span>
              )}
            </div>
            <p className="text-slate-500 mt-2">
              Next billing date: {subscription?.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString() : 'N/A'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-slate-900">
              ₦{Number(subscription?.price_naira || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-lg text-slate-500 font-medium">/month</span>
            </p>
          </div>
        </div>

        {!isPro && !isPending && (
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-6">
              <div>
                <h3 className="font-bold text-indigo-900 text-lg flex items-center gap-2">
                  <Zap className="w-5 h-5 text-indigo-600" />
                  Upgrade to Pro
                </h3>
                <p className="text-indigo-700 mt-1">Unlock 50,000 API requests, AI generations, and advanced analytics for just ₦19,900/month.</p>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-5 border border-indigo-200 mb-6">
              <h4 className="font-bold text-slate-800 mb-3 text-sm uppercase tracking-wider">Manual Bank Transfer Details</h4>
              <p className="text-slate-600 text-sm mb-4">Please make a transfer of <strong>₦19,900</strong> to the account below, then click "I have made payment" to submit your request for approval.</p>
              <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-md">
                <div>
                  <span className="block text-slate-500 mb-1">Bank Name</span>
                  <span className="font-bold text-slate-900">Zenith Bank</span>
                </div>
                <div>
                  <span className="block text-slate-500 mb-1">Account Number</span>
                  <span className="font-bold text-slate-900 tracking-wider">1234567890</span>
                </div>
                <div className="col-span-2 mt-2">
                  <span className="block text-slate-500 mb-1">Account Name</span>
                  <span className="font-bold text-slate-900">TradePilot Technologies Ltd</span>
                </div>
              </div>
            </div>

            <button 
              onClick={handleUpgrade}
              disabled={upgrading}
              className="w-full sm:w-auto whitespace-nowrap px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              {upgrading ? "Processing..." : "I have made payment"}
            </button>
          </div>
        )}

        {isPending && (
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-6 flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-amber-900">Your upgrade request is pending approval</h3>
              <p className="text-amber-700 mt-1">We are verifying your manual bank transfer. Your account will be upgraded to Pro once a Super Admin confirms the payment.</p>
            </div>
          </div>
        )}

        {isPro && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-6 flex items-start gap-4">
            <Check className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-emerald-900">You are on the Pro Plan!</h3>
              <p className="text-emerald-700 mt-1">You have access to all advanced platform features. Your subscription will auto-renew.</p>
            </div>
          </div>
        )}
      </div>
      
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-900">Billing History</h3>
        </div>
        <div className="p-8 text-center text-slate-500">
          No invoices generated yet.
        </div>
      </div>
    </div>
  );
}
