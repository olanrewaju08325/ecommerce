"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import { useTranslation } from "@/components/TranslationProvider";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ShoppingBag, Star, LayoutTemplate, Box, Type, Layout, Heart } from "lucide-react";
import { useWishlist } from "@/contexts/WishlistContext";

export default function StorefrontPage() {
  const params = useParams();
  const storeSlug = params.storeSlug as string;
  const { t, setLocale } = useTranslation();
  const { items: wishlistItems } = useWishlist();
  
  const [config, setConfig] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initStore = async () => {
      try {
        const [configRes, productsRes] = await Promise.all([
          fetchApi(`/store/${storeSlug}`),
          fetchApi(`/store/${storeSlug}/products`)
        ]);
        
        setConfig(configRes);
        if (productsRes && productsRes.items) {
          setProducts(productsRes.items);
        }
        if (configRes.languages && configRes.languages.length > 0) {
          // Default to first language
          setLocale(configRes.languages[0]);
        }
      } catch (err) {
        console.error("Failed to load store", err);
      } finally {
        setLoading(false);
      }
    };
    if (storeSlug) initStore();
  }, [storeSlug]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full" /></div>;
  }

  if (!config) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">Store not found</div>;
  }

  const activeThemeClass = config.active_theme === "Midnight" ? "bg-slate-900 text-white" : "bg-white text-slate-900";
  const themeCardClass = config.active_theme === "Midnight" ? "bg-slate-800 border-slate-700" : "bg-white border-slate-200";

  return (
    <div className={`min-h-screen ${activeThemeClass}`}>
      {/* Header */}
      <header className={`border-b ${config.active_theme === "Midnight" ? "border-slate-800" : "border-slate-100"} py-4 px-8 flex justify-between items-center sticky top-0 z-50 backdrop-blur-sm ${config.active_theme === "Midnight" ? "bg-slate-900/80" : "bg-white/80"}`}>
        <div className="font-bold text-2xl tracking-tight">{config.store_name}</div>
        <div className="flex items-center gap-6">
          <select 
            onChange={(e) => setLocale(e.target.value)}
            className={`text-sm rounded-lg border-0 bg-transparent focus:ring-0 ${config.active_theme === "Midnight" ? "text-white" : "text-slate-700"}`}
          >
            {config.languages.map((l: string) => (
              <option key={l} value={l} className="text-slate-900">{l}</option>
            ))}
          </select>
          <button className="relative p-2 text-rose-500">
            <Heart className="w-5 h-5 fill-current" />
            {wishlistItems.length > 0 && (
              <span className="absolute top-0 right-0 w-4 h-4 bg-rose-600 text-white rounded-full text-[10px] flex items-center justify-center font-bold">{wishlistItems.length}</span>
            )}
          </button>
          <button className="relative p-2">
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute top-0 right-0 w-4 h-4 bg-indigo-600 text-white rounded-full text-[10px] flex items-center justify-center font-bold">0</span>
          </button>
        </div>
      </header>

      {/* Dynamic Blocks */}
      <main>
        {(!config.landing_page_blocks || config.landing_page_blocks.length === 0) ? (
          <div className="py-24 text-center">
            <h1 className="text-4xl font-bold mb-4">{t('welcome_to')} {config.store_name}</h1>
            <p className="opacity-70">This store has no landing page blocks configured.</p>
          </div>
        ) : (
          config.landing_page_blocks.map((block: any) => {
            if (block.type === "hero") {
              return (
                <section key={block.id} className="py-32 px-8 text-center bg-indigo-600 text-white">
                  <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">{block.data.headline || t('welcome_to') + ' ' + config.store_name}</h1>
                  <p className="text-xl opacity-90 max-w-2xl mx-auto mb-10">{block.data.subheadline}</p>
                  <button className="px-8 py-4 bg-white text-indigo-600 rounded-full font-bold hover:bg-slate-50 transition-colors shadow-lg">
                    {block.data.buttonText || t('shop_now')}
                  </button>
                </section>
              );
            }
            if (block.type === "features") {
              return (
                <section key={block.id} className="py-24 px-8 max-w-7xl mx-auto text-center">
                  <h2 className="text-3xl font-bold mb-12">{block.data.title || "Features"}</h2>
                  <div className="grid md:grid-cols-3 gap-8">
                    {(block.data.features || []).map((f: string, i: number) => (
                      <div key={i} className={`p-8 rounded-2xl border ${themeCardClass}`}>
                        <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-4">
                          <Star className="w-6 h-6" />
                        </div>
                        <h3 className="font-bold text-lg">{f}</h3>
                      </div>
                    ))}
                  </div>
                </section>
              );
            }
            if (block.type === "testimonials") {
              return (
                <section key={block.id} className={`py-24 px-8 ${config.active_theme === "Midnight" ? "bg-slate-800" : "bg-slate-50"}`}>
                  <div className="max-w-7xl mx-auto text-center">
                    <h2 className="text-3xl font-bold mb-12">{block.data.title || "Testimonials"}</h2>
                    <div className="grid md:grid-cols-2 gap-8">
                      {(block.data.reviews || []).map((r: any, i: number) => (
                        <div key={i} className={`p-8 rounded-2xl text-left border ${themeCardClass}`}>
                          <div className="flex text-amber-400 mb-4">
                            {[1,2,3,4,5].map(s => <Star key={s} className="w-4 h-4 fill-current" />)}
                          </div>
                          <p className="text-lg italic mb-6">"{r.text}"</p>
                          <p className="font-bold">— {r.name}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );
            }
            if (block.type === "products") {
              return (
                <section key={block.id} className="py-24 px-8 max-w-7xl mx-auto">
                  <h2 className="text-3xl font-bold mb-12 text-center">{block.data.title || "Featured Products"}</h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {products.slice(0, block.data.limit || 4).map(p => (
                      <Link href={`/store/${storeSlug}/products/${p.slug}`} key={p.id} className="group">
                        <div className={`aspect-square rounded-2xl mb-4 bg-slate-100 overflow-hidden relative`}>
                          {p.images && p.images.length > 0 ? (
                            <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          ) : (
                            <div className="w-full h-full bg-slate-200 group-hover:scale-105 transition-transform duration-500" />
                          )}
                        </div>
                        <h3 className="font-bold truncate">{p.name}</h3>
                        <p className="opacity-70">₦{Number(p.base_price).toLocaleString()}</p>
                      </Link>
                    ))}
                  </div>
                </section>
              );
            }
            return null;
          })
        )}
      </main>
      
      {/* Footer */}
      <footer className={`py-12 px-8 border-t ${config.active_theme === "Midnight" ? "border-slate-800 text-slate-400" : "border-slate-200 text-slate-500"} text-center`}>
        <p>&copy; {new Date().getFullYear()} {config.store_name}. Powered by TradePilot.</p>
      </footer>
    </div>
  );
}
