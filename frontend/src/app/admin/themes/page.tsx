"use client";

import { useState, useEffect } from "react";
import { Plus, LayoutTemplate, MousePointer2, Save, Trash2, Edit2, Sparkles } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";

interface Page {
  id: string;
  title: string;
  layout: Record<string, any>[];
  is_published: boolean;
}

export default function ThemesAndPages() {
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  
  // Builder state
  const [blocks, setBlocks] = useState<Record<string, any>[]>([]);
  
  const loadPages = useCallback(async () => {
    try {
      const data = await fetchApi("/admin/storefront/pages");
      setPages(data || []);
    } catch {
      toast.error("Failed to load pages");
    } finally {
      if (mounted) setLoading(false);
    }
  }, [toast]);

  let mounted = true;
  useEffect(() => {
    loadPages();
    return () => { mounted = false; };
  }, [loadPages]);

  const handleSavePage = async () => {
    if (!editingPage) return;
    
    try {
      const payload = {
        title: editingPage.title,
        slug: editingPage.slug,
        layout: blocks,
        is_published: editingPage.is_published
      };
      
      if (editingPage.id === "new") {
        await fetchApi("/admin/storefront/pages", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        toast.success("Page created!");
      } else {
        await fetchApi(`/admin/storefront/pages/${editingPage.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
        toast.success("Page saved!");
      }
      setEditingPage(null);
      loadPages();
    } catch {
      toast.error("Failed to save page");
    }
  };

  const handleAddBlock = (type: string) => {
    setBlocks([...blocks, { id: Date.now().toString(), type, content: {} }]);
  };

  if (editingPage) {
    return (
      <div className="max-w-6xl mx-auto space-y-8 pb-12">
        <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-4">
            <input 
              type="text" 
              value={editingPage.title}
              onChange={(e) => setEditingPage({...editingPage, title: e.target.value})}
              className="text-xl font-bold bg-transparent border-none outline-none"
              placeholder="Page Title"
            />
            <span className="text-slate-400">/</span>
            <input 
              type="text" 
              value={editingPage.slug}
              onChange={(e) => setEditingPage({...editingPage, slug: e.target.value})}
              className="text-sm bg-slate-100 px-3 py-1 rounded-lg outline-none font-mono"
              placeholder="page-slug"
            />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setEditingPage(null)} className="px-4 py-2 text-slate-600 font-medium">Cancel</button>
            <button onClick={handleSavePage} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium flex items-center gap-2">
              <Save className="w-4 h-4" /> Save Page
            </button>
          </div>
        </div>

        <div className="flex gap-6 h-150">
          {/* Builder Sidebar */}
          <div className="w-64 bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-4">
            <h3 className="font-bold text-slate-800">Add Block</h3>
            <button onClick={() => handleAddBlock('hero')} className="w-full text-left px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg hover:bg-indigo-50 hover:border-indigo-200 transition-colors">
              <div className="font-medium text-slate-800">Hero Section</div>
              <div className="text-xs text-slate-500 mt-1">Large image with headline</div>
            </button>
            <button onClick={() => handleAddBlock('text')} className="w-full text-left px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg hover:bg-indigo-50 hover:border-indigo-200 transition-colors">
              <div className="font-medium text-slate-800">Rich Text</div>
              <div className="text-xs text-slate-500 mt-1">Paragraphs and headings</div>
            </button>
            <button onClick={() => handleAddBlock('featured_products')} className="w-full text-left px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg hover:bg-indigo-50 hover:border-indigo-200 transition-colors">
              <div className="font-medium text-slate-800">Product Grid</div>
              <div className="text-xs text-slate-500 mt-1">Showcase selected items</div>
            </button>
          </div>

          {/* Builder Canvas */}
          <div className="flex-1 bg-slate-100 rounded-xl border-2 border-dashed border-slate-300 p-6 overflow-y-auto">
            {blocks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <MousePointer2 className="w-12 h-12 mb-4 opacity-50" />
                <p>Click blocks on the left to add them to your page</p>
              </div>
            ) : (
              <div className="space-y-4">
                {blocks.map((block, i) => (
                  <div key={block.id} className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 relative group">
                    <button 
                      onClick={() => setBlocks(blocks.filter((_, idx) => idx !== i))}
                      className="absolute top-2 right-2 p-2 bg-red-50 text-red-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {block.type === 'hero' && (
                      <div className="text-center space-y-4 py-8 bg-slate-50 rounded">
                        <input className="text-3xl font-bold bg-transparent text-center w-full outline-none" placeholder="Hero Headline" />
                        <input className="text-slate-500 bg-transparent text-center w-full outline-none" placeholder="Subheadline text goes here" />
                        <button className="bg-indigo-600 text-white px-6 py-2 rounded-full font-medium">Shop Now</button>
                      </div>
                    )}
                    {block.type === 'text' && (
                      <textarea className="w-full h-32 p-4 bg-slate-50 outline-none rounded resize-none" placeholder="Type your content here..." />
                    )}
                    {block.type === 'featured_products' && (
                      <div className="text-center py-8">
                        <h3 className="font-bold mb-6">Featured Products</h3>
                        <div className="grid grid-cols-3 gap-4">
                          {[1,2,3].map(n => (
                            <div key={n} className="aspect-square bg-slate-100 rounded-lg flex items-center justify-center border border-dashed border-slate-300 text-slate-400">Product {n}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Themes & Pages</h1>
        <p className="text-slate-500">Build custom landing pages and customize your storefront appearance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2"><LayoutTemplate className="w-5 h-5" /> Landing Pages</h2>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <span className="font-medium text-slate-700">Custom Pages</span>
              <button 
                onClick={() => {
                  setEditingPage({ id: "new", title: "New Page", slug: "new-page", layout: [], is_published: false });
                  setBlocks([]);
                }}
                className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 hover:bg-indigo-700"
              >
                <Plus className="w-4 h-4" /> Create Page
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {loading ? <div className="p-4 text-slate-500">Loading...</div> : 
               pages.length === 0 ? <div className="p-8 text-center text-slate-500">No pages found. Create one!</div> :
               pages.map(page => (
                <div key={page.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                  <div>
                    <div className="font-bold text-slate-800">{page.title}</div>
                    <div className="text-sm text-slate-500">/{page.slug}</div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        setEditingPage(page);
                        setBlocks(page.layout || []);
                      }}
                      className="p-2 text-slate-400 hover:text-indigo-600"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
               ))
              }
            </div>
          </div>
        </div>
        
        <div>
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2"><Sparkles className="w-5 h-5" /> Store Themes</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border-2 border-indigo-600 overflow-hidden relative shadow-sm">
              <div className="absolute top-2 right-2 bg-indigo-600 text-white text-[10px] font-bold px-2 py-1 rounded-full z-10">ACTIVE</div>
              <div className="aspect-4/3 bg-slate-100 flex items-center justify-center p-4">
                <div className="w-full h-full bg-white rounded shadow-sm border border-slate-200 flex flex-col">
                  <div className="h-4 border-b border-slate-100 flex items-center px-2"><div className="w-8 h-1 bg-slate-200 rounded"></div></div>
                  <div className="flex-1 p-2"><div className="w-full h-12 bg-slate-100 rounded mb-2"></div></div>
                </div>
              </div>
              <div className="p-3 bg-white border-t border-slate-100">
                <div className="font-bold text-sm text-slate-800">TradePilot Default</div>
                <button className="text-xs text-indigo-600 font-medium mt-1">Customize Theme</button>
              </div>
            </div>
            
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden relative shadow-sm group">
              <div className="aspect-4/3 bg-slate-900 flex items-center justify-center p-4">
                <div className="w-full h-full bg-slate-800 rounded shadow-sm border border-slate-700 flex flex-col">
                  <div className="h-4 border-b border-slate-700 flex items-center px-2"><div className="w-8 h-1 bg-slate-600 rounded"></div></div>
                  <div className="flex-1 p-2"><div className="w-full h-12 bg-slate-700 rounded mb-2"></div></div>
                </div>
              </div>
              <div className="p-3 bg-white border-t border-slate-100">
                <div className="font-bold text-sm text-slate-800">Midnight Elegance</div>
                <button className="text-xs text-slate-500 font-medium mt-1 group-hover:text-indigo-600">Activate Theme</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
