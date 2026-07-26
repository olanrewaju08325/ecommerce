"use client";

import { useState, useEffect, useCallback } from "react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { 
  Save, 
  Box, 
  Layout,
  LayoutTemplate,
  MoveUp,
  MoveDown,
  Trash2
} from "lucide-react";

type Block = {
  id: string;
  type: "hero" | "features" | "testimonials" | "products";
  data: Record<string, string | number | boolean>;
};

export default function ThemeSettingsPage() {
  const [config, setConfig] = useState<{
    hero_headline: string;
    hero_subheadline: string;
    primary_color: string;
    background_color: string;
    text_color: string;
    font_family: string;
    active_theme: string;
    layout_blocks: Block[];
  } | null>(null);
  
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const loadSettings = useCallback(async () => {
    try {
      const data = await fetchApi("/admin/settings/advanced");
      setConfig(data?.storefront_config || {
        hero_headline: "Welcome to our store",
        hero_subheadline: "Discover our latest products",
        primary_color: "#4f46e5",
        background_color: "#ffffff",
        text_color: "#0f172a",
        font_family: "Inter",
        active_theme: "light",
        layout_blocks: [
          { id: "hero-1", type: "hero", data: { headline: "Summer Collection", subheadline: "Up to 50% off" } }
        ]
      });
    } catch {
      toast.error("Failed to load layout settings");
    }
  }, [toast]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveLayout = async () => {
    setSaving(true);
    try {
      await fetchApi("/admin/settings/advanced", {
        method: "POST",
        body: JSON.stringify({ storefront_config: config }),
      });
      toast.success("Storefront layout saved");
    } catch {
      toast.error("Failed to save layout");
    } finally {
      setSaving(false);
    }
  };

  const addBlock = (type: Block["type"]) => {
    if (!config) return;
    const newBlock: Block = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      data: {}
    };
    if (type === "hero") {
      newBlock.data = { headline: "Welcome", subheadline: "Description", buttonText: "Shop" };
    } else if (type === "products") {
      newBlock.data = { title: "Featured Products", limit: 4 };
    }
    setConfig({ ...config, layout_blocks: [...config.layout_blocks, newBlock] });
  };

  const removeBlock = (id: string) => {
    if (!config) return;
    setConfig({ ...config, layout_blocks: config.layout_blocks.filter(b => b.id !== id) });
  };

  const updateBlockData = (id: string, key: string, value: string | number | boolean) => {
    if (!config) return;
    setConfig({
      ...config,
      layout_blocks: config.layout_blocks.map(b => 
        b.id === id ? { ...b, data: { ...b.data, [key]: value } } : b
      )
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Storefront Builder</h1>
          <p className="text-slate-500">Design your landing page layout.</p>
        </div>
        <button 
          onClick={saveLayout}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save Layout"}
        </button>
      </div>

      <div className="flex gap-6">
        <div className="w-64 shrink-0 space-y-4">
          <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-2">Add Section</h3>
            <button onClick={() => addBlock("hero")} className="w-full flex items-center gap-2 p-3 text-left border border-slate-200 rounded-lg hover:border-indigo-500">
              <LayoutTemplate className="w-5 h-5 text-slate-400" />
              <span className="text-sm font-semibold">Hero Banner</span>
            </button>
            <button onClick={() => addBlock("products")} className="w-full flex items-center gap-2 p-3 text-left border border-slate-200 rounded-lg hover:border-indigo-500">
              <Box className="w-5 h-5 text-slate-400" />
              <span className="text-sm font-semibold">Featured Products</span>
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4">
          {config?.layout_blocks.length === 0 ? (
            <div className="p-12 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50">
              <LayoutTemplate className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">Your page is empty.</p>
            </div>
          ) : (
            config?.layout_blocks.map((block) => (
              <div key={block.id} className="relative bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="flex items-center justify-between p-3 bg-slate-50 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <MoveUp className="w-4 h-4 text-slate-400" />
                    <MoveDown className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-bold text-slate-700 capitalize">{block.type}</span>
                  </div>
                  <button onClick={() => removeBlock(block.id)} className="text-slate-400 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 space-y-4">
                  {block.type === "hero" && (
                    <>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Headline</label>
                        <input 
                          type="text" 
                          value={String(block.data.headline || "")} 
                          onChange={(e) => updateBlockData(block.id, "headline", e.target.value)}
                          className="w-full mt-1 p-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Subheadline</label>
                        <input 
                          type="text" 
                          value={String(block.data.subheadline || "")} 
                          onChange={(e) => updateBlockData(block.id, "subheadline", e.target.value)}
                          className="w-full mt-1 p-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Button Text</label>
                        <input 
                          type="text" 
                          value={String(block.data.buttonText || "")} 
                          onChange={(e) => updateBlockData(block.id, "buttonText", e.target.value)}
                          className="w-full mt-1 p-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-indigo-500"
                        />
                      </div>
                    </>
                  )}
                  {block.type === "products" && (
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase">Section Title</label>
                      <input 
                        type="text" 
                        value={String(block.data.title || "")} 
                        onChange={(e) => updateBlockData(block.id, "title", e.target.value)}
                        className="w-full mt-1 p-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-indigo-500"
                      />
                    </div>
                  )}
                  {block.type === "features" && (
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase">Section Title</label>
                      <input 
                        type="text" 
                        value={String(block.data.title || "")} 
                        onChange={(e) => updateBlockData(block.id, "title", e.target.value)}
                        className="w-full mt-1 p-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-indigo-500"
                      />
                    </div>
                  )}
                  {block.type === "testimonials" && (
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase">Section Title</label>
                      <input 
                        type="text" 
                        value={String(block.data.title || "")} 
                        onChange={(e) => updateBlockData(block.id, "title", e.target.value)}
                        className="w-full mt-1 p-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-indigo-500"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
