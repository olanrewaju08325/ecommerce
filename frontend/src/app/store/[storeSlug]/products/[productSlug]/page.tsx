"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { Heart, Star, ArrowLeft, ShoppingBag } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { useWishlist } from "@/contexts/WishlistContext";
import { useTranslation } from "@/components/TranslationProvider";

export default function StorefrontProductPage() {
  const params = useParams();
  const storeSlug = params.storeSlug as string;
  const productSlug = params.productSlug as string;
  const toast = useToast();
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [config, setConfig] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [product, setProduct] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const { t } = useTranslation();

  const toggleWishlist = () => {
    if (product) {
      if (isInWishlist(product.id)) {
        removeFromWishlist(product.id);
        toast.success(t("removed_from_wishlist") || "Removed from wishlist");
      } else {
        addToWishlist(product.id);
        toast.success(t("added_to_wishlist") || "Added to wishlist");
      }
    }
  };

  useEffect(() => {
    const initData = async () => {
      try {
        const [configRes, productRes] = await Promise.all([
          fetchApi(`/store/${storeSlug}`),
          fetchApi(`/store/${storeSlug}/products/${productSlug}`)
        ]);
        
        setConfig(configRes);
        setProduct(productRes);
        if (productRes && productRes.variants && productRes.variants.length > 0) {
          setSelectedVariant(productRes.variants[0]);
        }
        
        if (productRes) {
          const recsRes = await fetchApi(`/store/${storeSlug}/products/${productRes.id}/recommendations`);
          setRecommendations(recsRes || []);
        }
      } catch (err) {
        console.error("Failed to load product", err);
      } finally {
        setLoading(false);
      }
    };
    if (storeSlug && productSlug) initData();
  }, [storeSlug, productSlug]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full" /></div>;
  }

  if (!product || !config) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">Product not found</div>;
  }

  const activeThemeClass = config.active_theme === "Midnight" ? "bg-slate-900 text-white" : "bg-white text-slate-900";
  
  // Calculate price taking B2B overrides and variant overrides into account
  // In a real implementation we would know the user's logged-in B2B tier.
  // We mock this by just showing base price or variant override.
  const displayPrice = selectedVariant?.price_override || product.base_price;
  const displayCompareAt = selectedVariant?.compare_at_price || product.compare_at_price;

  return (
    <div className={`min-h-screen ${activeThemeClass}`}>
      <header className={`border-b ${config.active_theme === "Midnight" ? "border-slate-800" : "border-slate-100"} py-4 px-8 flex justify-between items-center sticky top-0 z-50 backdrop-blur-sm ${config.active_theme === "Midnight" ? "bg-slate-900/80" : "bg-white/80"}`}>
        <Link href={`/store/${storeSlug}`} className="flex items-center gap-2 font-bold text-lg hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-5 h-5" /> {config.store_name}
        </Link>
        <button className="relative p-2">
          <ShoppingBag className="w-5 h-5" />
        </button>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Images */}
          <div className="space-y-4">
            <div className="aspect-square rounded-3xl bg-slate-100 overflow-hidden relative">
              {product.images && product.images.length > 0 ? (
                <Image src={product.images[0].url} alt={product.name} fill className="object-cover" />
              ) : (
                <div className="w-full h-full bg-slate-200" />
              )}
            </div>
            {product.images && product.images.length > 1 && (
              <div className="flex gap-4 overflow-x-auto pb-2">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {product.images?.map((img: any, idx: number) => (
                <button key={img.id || idx} className="aspect-square w-24 rounded-xl bg-slate-100 border-2 border-transparent hover:border-indigo-600 overflow-hidden relative">
                  <Image src={img.url} alt={`${product.name} ${idx+1}`} fill className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            <div className="mb-8">
              <h1 className="text-4xl font-bold tracking-tight mb-2">{product.name}</h1>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex text-amber-400">
                  {[1,2,3,4,5].map(s => <Star key={s} className="w-4 h-4 fill-current" />)}
                </div>
                <span className="text-sm opacity-70">(128 reviews)</span>
              </div>
              <div className="flex items-end gap-3">
                <span className="text-3xl font-bold">₦{Number(displayPrice).toLocaleString()}</span>
                {displayCompareAt && (
                  <span className="text-lg opacity-50 line-through mb-1">₦{Number(displayCompareAt).toLocaleString()}</span>
                )}
              </div>
            </div>

            <p className="text-lg opacity-80 mb-8 leading-relaxed">
              {product.description}
            </p>

            {/* Variants */}
            {product.variants && product.variants.length > 1 && (
            <div className="mb-8">
              <h3 className="font-bold text-sm mb-3">Available Options</h3>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v: any) => (
                    <button 
                      key={v.id}
                      onClick={() => setSelectedVariant(v)}
                      className={`px-4 py-2 rounded-xl border text-sm font-medium transition-colors ${
                        selectedVariant?.id === v.id 
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700" 
                          : `border-slate-200 hover:border-slate-300 ${config.active_theme === "Midnight" ? "text-slate-300" : "text-slate-700"}`
                      }`}
                    >
                      {v.size && v.color ? `${v.size} / ${v.color}` : v.size || v.color || "Default"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* B2B Wholesale Pricing Tiers */}
            {selectedVariant?.b2b_pricing && Object.keys(selectedVariant.b2b_pricing).length > 0 && (
              <div className="mb-8 p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
                <h3 className="font-bold text-indigo-900 text-sm mb-3 uppercase tracking-wider">{t("wholesale_pricing") || "Wholesale Pricing"}</h3>
                <div className="space-y-2">
                  {Object.entries(selectedVariant.b2b_pricing).map(([tier, price]) => (
                    <div key={tier} className="flex justify-between items-center text-sm">
                      <span className="text-indigo-700 capitalize font-medium">{tier} Tier</span>
                      <span className="font-bold text-indigo-900">₦{Number(price).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-4">
              <button className="flex-1 bg-indigo-600 text-white rounded-2xl py-4 font-bold text-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200">
                {t("add_to_cart") || "Add to Cart"}
              </button>
              <button 
                onClick={toggleWishlist}
                className={`w-14 shrink-0 flex items-center justify-center rounded-2xl border transition-colors ${
                  isInWishlist(product.id) 
                    ? "bg-red-50 border-red-200 text-red-500" 
                    : "border-slate-200 hover:bg-slate-50 hover:text-red-500"
                }`}
              >
                <Heart className={`w-6 h-6 ${isInWishlist(product.id) ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>
        </div>

        {/* AI Recommendations */}
        {recommendations.length > 0 && (
          <div className="mt-32">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                <Star className="w-5 h-5" />
              </div>
              <h2 className="text-2xl font-bold">{t("ai_recommendations") || "AI Recommended for You"}</h2>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {recommendations.map((rec) => (
                <Link key={rec.id} href={`/store/${storeSlug}/products/${rec.slug}`} className="group block">
                  <div className="aspect-square rounded-2xl bg-slate-100 mb-4 overflow-hidden relative">
                    {rec.image_url ? (
                      <Image src={rec.image_url} alt={rec.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full bg-slate-200 group-hover:scale-105 transition-transform duration-500" />
                    )}
                  </div>
                  <h3 className="font-bold truncate">{rec.name}</h3>
                  <p className="opacity-70">₦{Number(rec.base_price).toLocaleString()}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
      
      <footer className={`py-12 px-8 border-t ${config.active_theme === "Midnight" ? "border-slate-800 text-slate-400" : "border-slate-200 text-slate-500"} text-center`}>
        <p>&copy; {new Date().getFullYear()} {config.store_name}. Powered by TradePilot.</p>
      </footer>
    </div>
  );
}
