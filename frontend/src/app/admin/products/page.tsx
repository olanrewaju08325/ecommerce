"use client";

import { useState, useEffect } from "react";
import {
  Package,
  Plus,
  Search,
  Copy,
  X,
  Upload,
  UploadCloud,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";

interface PricingTier {
  id?: string;
  min_quantity: number;
  price: string | number;
}

interface Variant {
  id?: string;
  sku: string;
  size: string;
  color: string;
  price_override: string | number;
  is_subscription: boolean;
  pricing_tiers: PricingTier[];
}

interface Product {
  id: string;
  name: string;
  description: string;
  base_price: number;
  compare_at_price: number | null;
  sku: string;
  barcode: string;
  quantity: number;
  weight: number;
  category: string;
  tags: string[];
  is_active: boolean;
  status: string;
  inventory_count: number;
  created_at: string;
  image_url?: string;
  meta_title?: string;
  meta_description?: string;
  seo_keywords?: string;
  variants: Variant[];
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<{id: string; name: string; price: number; items: {variant_id: string; quantity: number}[]}[]>([]);
  const [activeTab, setActiveTab] = useState<"products" | "bundles">("products");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBundleModalOpen, setIsBundleModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  
  const [bundleData, setBundleData] = useState({
    name: "",
    description: "",
    price: "",
    compare_at_price: "",
    is_active: true,
    image_url: "",
    items: [] as {variant_id: string; quantity: number}[]
  });
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    compare_at_price: "",
    sku: "",
    barcode: "",
    quantity: 0,
    weight: 0,
    category: "",
    tags: "",
    is_active: true,
    image_url: "",
    meta_title: "",
    meta_description: "",
    seo_keywords: "",
    variants: [] as Variant[],
  });
  const [mediaList, setMediaList] = useState<{url: string, name: string}[]>([]);

  const loadProducts = async () => {
    try {
      const data = await fetchApi("/admin/products/");
      setProducts(data || []);
      const bundlesData = await fetchApi("/admin/bundles");
      setBundles(bundlesData || []);
    } catch {
      toast.error("Failed to load catalog");
    }
  };

  useEffect(() => {
    let mounted = true;
    const fetchAll = async () => {
      setLoading(true);
      await loadProducts();
      if (mounted) setLoading(false);
    };
    fetchAll();
    return () => { mounted = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenModal = (product: Product | null = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name || "",
        description: product.description || "",
        price: product.base_price ? String(product.base_price) : "",
        compare_at_price: product.compare_at_price ? String(product.compare_at_price) : "",
        sku: product.sku || "",
        barcode: product.barcode || "",
        quantity: product.quantity || 0,
        weight: product.weight || 0,
        category: product.category || "",
        tags: product.tags ? product.tags.join(", ") : "",
        is_active: product.is_active ?? true,
        image_url: product.image_url || "",
        meta_title: product.meta_title || "",
        meta_description: product.meta_description || "",
        seo_keywords: product.seo_keywords || "",
        variants: (product.variants || []).map((v: Variant) => ({
          ...v,
          sku: v.sku ?? "",
          size: v.size ?? "",
          color: v.color ?? "",
          price_override: v.price_override ?? "",
          is_subscription: v.is_subscription ?? false,
          pricing_tiers: (v.pricing_tiers || []).map((t: PricingTier) => ({
            ...t,
            min_quantity: t.min_quantity ?? 0,
            price: t.price ?? ""
          }))
        })),
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: "", description: "", price: "", compare_at_price: "", sku: "", 
        barcode: "", quantity: 0, weight: 0, category: "", tags: "", is_active: true, image_url: "", 
        meta_title: "", meta_description: "", seo_keywords: "", variants: []
      });
    }
    
    // Fetch media list
    fetchApi("/admin/upload").then(data => {
      if (Array.isArray(data)) setMediaList(data);
    }).catch(() => {});
    
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      base_price: formData.price ? parseFloat(formData.price) : 0,
      compare_at_price: formData.compare_at_price ? parseFloat(formData.compare_at_price) : null,
      tags: formData.tags ? formData.tags.split(",").map((t) => t.trim()) : [],
      slug: formData.name.toLowerCase().replace(/\s+/g, '-'),
      category_id: null,
      variants: formData.variants.map(v => ({
        ...v,
        price_override: v.price_override ? parseFloat(String(v.price_override)) : null,
        pricing_tiers: (v.pricing_tiers || []).map(t => ({
          ...t,
          min_quantity: parseInt(String(t.min_quantity)) || 0,
          price: parseFloat(String(t.price)) || 0
        }))
      }))
    };

    try {
      if (editingProduct) {
        await fetchApi(`/admin/products/${editingProduct.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await fetchApi("/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      toast.success(editingProduct ? "Product updated" : "Product created");
      handleCloseModal();
      loadProducts();
    } catch {
      toast.error("Failed to save product");
    }
  };

  const handleBundleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...bundleData,
      price: parseFloat(bundleData.price) || 0,
      compare_at_price: bundleData.compare_at_price ? parseFloat(bundleData.compare_at_price) : null,
      items: bundleData.items.map(i => ({ variant_id: i.variant_id, quantity: i.quantity }))
    };

    try {
      await fetchApi("/admin/bundles", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast.success("Bundle created");
      setIsBundleModalOpen(false);
      loadProducts();
    } catch {
      toast.error("Failed to create bundle");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete product? This cannot be undone.")) return;
    try {
      await fetchApi(`/admin/products/${id}`, {
        method: "DELETE",
      });
      toast.success("Product deleted");
      loadProducts();
    } catch {
      toast.error("Failed to delete product");
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const uploadData = new FormData();
    uploadData.append("file", file);
    
    setUploadingImage(true);
    try {
      // The 3rd arg is likely intended for multipart/form-data or something, but fetchApi only takes 2 args. Let's omit it and let browser handle FormData.
      const data = await fetchApi("/admin/products/upload-image", {
        method: "POST",
        body: uploadData,
      });
      setFormData({ ...formData, image_url: data.url });
      toast.success("Image uploaded successfully");
    } catch (error) {
      console.error(error);
      toast.error("Failed to upload image");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await fetchApi(`/admin/products/${id}/duplicate`, {
        method: "POST",
      });
      toast.success("Product duplicated successfully");
      loadProducts();
    } catch {
      toast.error("Failed to duplicate product");
    }
  };

  const handleGenerateDescription = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!formData.name) {
      alert("Please enter a product name first.");
      return;
    }
    try {
      const data = await fetchApi("/admin/products/generate-description", {
        method: "POST",
        body: JSON.stringify({
          name: formData.name,
          category: formData.category || "General",
          keywords: formData.tags || "",
          image_url: formData.image_url || undefined,
        }),
      });
      setFormData({ ...formData, description: data.description });
    } catch (error) {
      console.error("Failed to generate description", error);
      alert("Failed to generate description.");
    }
  };

  const handleAutoCategorize = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!formData.name) {
      alert("Please enter a product name first.");
      return;
    }
    try {
      const data = await fetchApi("/admin/products/auto-categorize", {
        method: "POST",
        body: JSON.stringify({
          name: formData.name,
          description: formData.description || "",
        }),
      });
      setFormData({ ...formData, category: data.category });
    } catch (error) {
      console.error("Failed to auto-categorize", error);
      alert("Failed to auto-categorize.");
    }
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/admin/products/import-csv`, {
        method: "POST",
        body: formData,
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("admin_token")}`
        }
      });
      if (!response.ok) throw new Error("Import failed");
      const data = await response.json();
      toast.success(data.message);
      loadProducts();
    } catch (err: unknown) {
      if (err instanceof Error) {
        toast.error(err.message || "Failed to import CSV");
      } else {
        toast.error("Failed to import CSV");
      }
    } finally {
      e.target.value = "";
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          (p.category && p.category.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (filterStatus === "active") return matchesSearch && p.is_active;
    if (filterStatus === "draft") return matchesSearch && !p.is_active;
    return matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Catalog
          </h1>
          <p className="text-slate-500">
            Manage your products, bundles, descriptions, and pricing.
          </p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-1.5 text-sm font-bold rounded-md transition-colors ${
              activeTab === "products" ? "bg-white text-indigo-600 shadow" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Products
          </button>
          <button
            onClick={() => setActiveTab("bundles")}
            className={`px-4 py-1.5 text-sm font-bold rounded-md transition-colors ${
              activeTab === "bundles" ? "bg-white text-indigo-600 shadow" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Bundles
          </button>
        </div>
        <div className="flex items-center gap-3">
          <label className="cursor-pointer bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm">
            <Upload className="w-4 h-4" /> Import CSV
            <input type="file" accept=".csv" className="hidden" onChange={handleImportCSV} />
          </label>
          <button 
            onClick={() => {
              if (activeTab === "products") {
                handleOpenModal();
              } else {
                setBundleData({ name: "", description: "", price: "", compare_at_price: "", is_active: true, image_url: "", items: [] });
                setIsBundleModalOpen(true);
              }
            }}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add {activeTab === "products" ? "Product" : "Bundle"}
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products by name, SKU, or category..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-shadow"
          />
        </div>
        <select 
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 font-medium outline-none"
        >
          <option value="all">All Status</option>
          <option value="active">Active Only</option>
          <option value="draft">Draft Only</option>
        </select>
      </div>

      {activeTab === "bundles" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-8 text-center">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Product Bundles</h2>
          <p className="text-slate-500 mb-6">Create grouped items for special pricing to increase average order value.</p>
          <div className="inline-flex flex-col gap-2 text-left bg-slate-50 p-4 rounded-xl border border-slate-200">
            {bundles.length === 0 ? (
               <div className="text-sm text-slate-500">No bundles created yet.</div>
            ) : (
               bundles.map(b => (
                 <div key={b.id} className="flex justify-between items-center gap-8 py-2 border-b border-slate-100 last:border-0">
                    <div>
                      <div className="font-bold">{b.name}</div>
                      <div className="text-xs text-slate-500">{b.items?.length || 0} items</div>
                    </div>
                    <div className="font-bold text-indigo-600">₦{Number(b.price).toLocaleString()}</div>
                 </div>
               ))
            )}
          </div>
        </div>
      )}

      {activeTab === "products" && (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
              <tr>
                <th className="px-6 py-4">Product</th>
                <th className="px-6 py-4">SKU</th>
                <th className="px-6 py-4">Price</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-slate-500"
                  >
                    Loading...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                      <Package className="w-8 h-8 text-slate-300" />
                    </div>
                    <h3 className="text-lg font-medium text-slate-900 mb-1">
                      No products found
                    </h3>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-slate-50 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center border border-slate-200 shrink-0 overflow-hidden relative">
                          <ImageIcon className="w-5 h-5 text-slate-400" />
                        </div>
                        <div>
                          <div className="font-medium text-slate-900 group-hover:text-indigo-600 transition-colors">
                            {product.name}
                          </div>
                          <div className="text-slate-500 truncate max-w-[200px]">
                            {product.description?.substring(0, 50) ||
                              "No description"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-mono text-xs">
                      {product.variants?.length > 0 ? `${product.variants.length} variant(s)` : (product.sku || "—")}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">
                      ₦ {parseFloat(String(product.base_price)).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          product.is_active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {product.is_active ? "Active" : "Draft"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleOpenModal(product)}
                          className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDuplicate(product.id)}
                          className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="Duplicate"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(product.id)}
                          className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-lg font-bold text-slate-900">
                {editingProduct ? "Edit Product" : "Add Product"}
              </h2>
              <button 
                onClick={handleCloseModal}
                className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Product Name *</label>
                  <input 
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  />
                </div>
                
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Product Image</label>
                  <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center text-center hover:bg-slate-50 transition-colors relative">
                    {formData.image_url ? (
                      <div className="relative w-full max-w-50 mx-auto aspect-square rounded-lg overflow-hidden border border-slate-200">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={formData.image_url} alt="Preview" className="w-full h-full object-cover" />
                        <button 
                          type="button" 
                          onClick={(e) => { e.preventDefault(); setFormData({...formData, image_url: ""}); }} 
                          className="absolute top-2 right-2 bg-white/90 p-1.5 rounded-full shadow hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-3">
                          <UploadCloud className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-medium text-slate-900 mb-1">Click to upload image</p>
                        <p className="text-xs text-slate-500 mb-4">PNG, JPG, WEBP up to 5MB</p>
                        {uploadingImage ? (
                          <div className="text-sm text-indigo-600 font-medium">Uploading...</div>
                        ) : (
                          <label className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 cursor-pointer shadow-sm">
                            Select File
                            <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} />
                          </label>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="col-span-2">
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-slate-700">Description</label>
                    <button 
                      onClick={handleGenerateDescription}
                      className="text-xs text-indigo-600 flex items-center gap-1 hover:text-indigo-700 font-medium bg-indigo-50 px-2 py-1 rounded"
                    >
                      <Sparkles className="w-3 h-3" /> AI Generate
                    </button>
                  </div>
                  <textarea 
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  ></textarea>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Price (₦) *</label>
                  <input 
                    type="number"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({...formData, price: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Compare at price (₦)</label>
                  <input 
                    type="number"
                    step="0.01"
                    value={formData.compare_at_price}
                    onChange={(e) => setFormData({...formData, compare_at_price: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">SKU</label>
                  <input 
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({...formData, sku: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-slate-700">Category</label>
                    <button 
                      onClick={handleAutoCategorize}
                      className="text-xs text-indigo-600 flex items-center gap-1 hover:text-indigo-700 font-medium bg-indigo-50 px-2 py-1 rounded"
                    >
                      <Sparkles className="w-3 h-3" /> Auto-Categorize
                    </button>
                  </div>
                  <input 
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                  <input 
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value) || 0})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                  />
                </div>

                <div className="col-span-2 border border-slate-200 rounded-xl p-4 bg-slate-50">
                  <label className="block text-sm font-bold text-slate-700 mb-2">Product Image (Media Library)</label>
                  <p className="text-xs text-slate-500 mb-3">Select an image you&apos;ve previously uploaded to the Media Library.</p>
                  
                  {mediaList.length > 0 ? (
                    <div className="grid grid-cols-4 gap-3 max-h-40 overflow-y-auto p-2 bg-white rounded-lg border border-slate-200">
                      {mediaList.map((media, idx) => (
                        <div 
                          key={idx} 
                          onClick={() => setFormData({...formData, image_url: media.url})}
                          className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-all aspect-square bg-slate-100 ${formData.image_url === media.url ? 'border-indigo-600 shadow-md ring-2 ring-indigo-600/20' : 'border-transparent hover:border-slate-300'}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={media.url} alt={media.name} className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-4 bg-white rounded-lg border border-slate-200 text-sm text-slate-500">
                      No media found. Go to the Media tab to upload images first.
                    </div>
                  )}
                  {formData.image_url && (
                    <div className="mt-2 text-xs text-indigo-600 font-medium">Image selected.</div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input 
                    type="checkbox"
                    id="isActive"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-600"
                  />
                  <label htmlFor="isActive" className="text-sm font-medium text-slate-700">Product is active</label>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-bold text-slate-900 mb-4">SEO Settings</h3>
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Meta Title</label>
                    <input 
                      type="text"
                      value={formData.meta_title}
                      onChange={(e) => setFormData({...formData, meta_title: e.target.value})}
                      placeholder="e.g. Premium Widget | Best Price"
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Meta Description</label>
                    <textarea 
                      rows={2}
                      value={formData.meta_description}
                      onChange={(e) => setFormData({...formData, meta_description: e.target.value})}
                      placeholder="Brief description for search engines..."
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                    ></textarea>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">SEO Keywords</label>
                    <input 
                      type="text"
                      value={formData.seo_keywords}
                      onChange={(e) => setFormData({...formData, seo_keywords: e.target.value})}
                      placeholder="e.g. widget, premium, tools"
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-sm font-bold text-slate-900">Variants</h3>
                  <button 
                    type="button"
                    onClick={() => setFormData({...formData, variants: [...formData.variants, { sku: "", size: "", color: "", price_override: "", is_subscription: false, pricing_tiers: [] }]})}
                    className="text-xs bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-3 py-1.5 rounded-lg font-medium flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Variant
                  </button>
                </div>
                
                {formData.variants.length > 0 ? (
                  <div className="space-y-3">
                    {formData.variants.map((variant, index) => (
                      <div key={index} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div className="flex flex-col gap-2 flex-1">
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              placeholder="SKU" 
                              value={variant.sku ?? ""}
                              onChange={(e) => {
                                const newVariants = [...formData.variants];
                                newVariants[index].sku = e.target.value;
                                setFormData({...formData, variants: newVariants});
                              }}
                              className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none"
                            />
                            <input 
                              type="text" 
                              placeholder="Size" 
                              value={variant.size ?? ""}
                              onChange={(e) => {
                                const newVariants = [...formData.variants];
                                newVariants[index].size = e.target.value;
                                setFormData({...formData, variants: newVariants});
                              }}
                              className="w-20 px-3 py-1.5 text-sm border border-slate-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none"
                            />
                            <input 
                              type="text" 
                              placeholder="Color" 
                              value={variant.color ?? ""}
                              onChange={(e) => {
                                const newVariants = [...formData.variants];
                                newVariants[index].color = e.target.value;
                                setFormData({...formData, variants: newVariants});
                              }}
                              className="w-20 px-3 py-1.5 text-sm border border-slate-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none"
                            />
                            <input 
                              type="number" 
                              placeholder="Price" 
                              value={variant.price_override ?? ""}
                              onChange={(e) => {
                                const newVariants = [...formData.variants];
                                newVariants[index].price_override = e.target.value;
                                setFormData({...formData, variants: newVariants});
                              }}
                              className="w-24 px-3 py-1.5 text-sm border border-slate-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none"
                            />
                          </div>
                          
                          <div className="flex items-center mt-1">
                             <input 
                               type="checkbox"
                               id={`sub-${index}`}
                               checked={variant.is_subscription}
                               onChange={(e) => {
                                  const newVariants = [...formData.variants];
                                  newVariants[index].is_subscription = e.target.checked;
                                  setFormData({...formData, variants: newVariants});
                               }}
                               className="w-3 h-3 text-indigo-600 rounded border-slate-300 focus:ring-indigo-600"
                             />
                             <label htmlFor={`sub-${index}`} className="ml-2 text-xs font-medium text-slate-600">Recurring Subscription Box</label>
                          </div>
                          
                          <div className="mt-2 border-t border-slate-200 pt-2">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-xs font-semibold text-slate-600">Wholesale Pricing Tiers</span>
                              <button 
                                type="button"
                                onClick={() => {
                                  const newVariants = [...formData.variants];
                                  if (!newVariants[index].pricing_tiers) newVariants[index].pricing_tiers = [];
                                  newVariants[index].pricing_tiers.push({ min_quantity: 0, price: "" });
                                  setFormData({...formData, variants: newVariants});
                                }}
                                className="text-[10px] bg-slate-200 text-slate-700 px-2 py-1 rounded font-medium hover:bg-slate-300 transition-colors"
                              >
                                + Add Tier
                              </button>
                            </div>
                            
                            {(variant.pricing_tiers || []).map((tier, tIndex) => (
                              <div key={tIndex} className="flex items-center gap-2 mb-1.5">
                                <span className="text-xs text-slate-500">Min Qty:</span>
                                <input 
                                  type="number"
                                  value={tier.min_quantity || ""}
                                  onChange={(e) => {
                                    const newVariants = [...formData.variants];
                                    newVariants[index].pricing_tiers[tIndex].min_quantity = parseInt(e.target.value) || 0;
                                    setFormData({...formData, variants: newVariants});
                                  }}
                                  className="w-16 px-2 py-1 text-xs border border-slate-300 rounded outline-none"
                                />
                                <span className="text-xs text-slate-500 ml-2">Price: ₦</span>
                                <input 
                                  type="number"
                                  value={tier.price || ""}
                                  onChange={(e) => {
                                    const newVariants = [...formData.variants];
                                    newVariants[index].pricing_tiers[tIndex].price = e.target.value;
                                    setFormData({...formData, variants: newVariants});
                                  }}
                                  className="w-24 px-2 py-1 text-xs border border-slate-300 rounded outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newVariants = [...formData.variants];
                                    newVariants[index].pricing_tiers.splice(tIndex, 1);
                                    setFormData({...formData, variants: newVariants});
                                  }}
                                  className="text-slate-400 hover:text-red-500 ml-auto"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        <button 
                          type="button" 
                          onClick={() => {
                            const newVariants = [...formData.variants];
                            newVariants.splice(index, 1);
                            setFormData({...formData, variants: newVariants});
                          }}
                          className="text-red-500 hover:bg-red-50 p-1.5 rounded self-start mt-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">No variants. A default variant will be automatically created.</p>
                )}
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 mt-6">
                <button 
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
                >
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bundle Modal */}
      {isBundleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-lg font-bold text-slate-900">Create Bundle</h2>
              <button onClick={() => setIsBundleModalOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleBundleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Bundle Name *</label>
                <input 
                  type="text" required value={bundleData.name} onChange={(e) => setBundleData({...bundleData, name: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea 
                  rows={2} value={bundleData.description} onChange={(e) => setBundleData({...bundleData, description: e.target.value})}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 outline-none"
                ></textarea>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Bundle Price (₦) *</label>
                  <input 
                    type="number" required value={bundleData.price} onChange={(e) => setBundleData({...bundleData, price: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Compare Price (₦)</label>
                  <input 
                    type="number" value={bundleData.compare_at_price} onChange={(e) => setBundleData({...bundleData, compare_at_price: e.target.value})}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-slate-700">Bundle Items</label>
                  <button type="button" onClick={() => setBundleData({...bundleData, items: [...bundleData.items, {variant_id: "", quantity: 1}]})} className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded font-bold">+ Add Item</button>
                </div>
                {bundleData.items.map((item, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <select 
                      value={item.variant_id}
                      onChange={(e) => { const n = [...bundleData.items]; n[index].variant_id = e.target.value; setBundleData({...bundleData, items: n}); }}
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    >
                      <option value="">Select a variant...</option>
                      {products.map(p => p.variants?.map(v => (
                        <option key={v.id} value={v.id}>{p.name} - {v.size} {v.color}</option>
                      )))}
                    </select>
                    <input 
                      type="number" min="1" value={item.quantity}
                      onChange={(e) => { const n = [...bundleData.items]; n[index].quantity = parseInt(e.target.value)||1; setBundleData({...bundleData, items: n}); }}
                      className="w-20 px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button type="button" onClick={() => setIsBundleModalOpen(false)} className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 shadow-sm">Create Bundle</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
