'use client';

import { useEffect, useState } from 'react';
import { fetchApi } from '@/lib/api';

interface Product {
  id: string;
  name: string;
  slug: string;
  base_price: number;
  is_active: boolean;
  description: string;
  category_id: string;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Partial<Product>>({});
  const [generating, setGenerating] = useState(false);

  const loadProducts = () => {
    setLoading(true);
    fetchApi('/admin/products')
      .then(data => setProducts(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentProduct.id) {
        await fetchApi(`/admin/products/${currentProduct.id}`, {
          method: 'PATCH',
          body: JSON.stringify(currentProduct)
        });
      } else {
        // Mock category_id for new products for simplicity, in reality this should be selected
        const payload = { ...currentProduct, category_id: currentProduct.category_id || '00000000-0000-0000-0000-000000000000' };
        await fetchApi('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      setIsEditing(false);
      loadProducts();
    } catch (err) {
      alert('Failed to save product. Make sure category exists.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      await fetchApi(`/admin/products/${id}`, { method: 'DELETE' });
      loadProducts();
    } catch (err) {
      alert('Failed to delete product.');
    }
  };

  const generateDescription = async () => {
    if (!currentProduct.name) return alert('Enter a product name first.');
    setGenerating(true);
    try {
      const res = await fetchApi('/admin/products/generate-description', {
        method: 'POST',
        body: JSON.stringify({
          name: currentProduct.name,
          category: 'General',
          keywords: 'new, amazing'
        })
      });
      setCurrentProduct({ ...currentProduct, description: res.description });
    } catch (err) {
      alert('Failed to generate description');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <div>Loading products...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Products</h1>
        <button 
          onClick={() => { setCurrentProduct({ is_active: true }); setIsEditing(true); }}
          className="bg-black text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-neutral-800 transition-colors"
        >
          Add Product
        </button>
      </div>

      {isEditing ? (
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm max-w-2xl">
          <h2 className="text-lg font-semibold mb-4">{currentProduct.id ? 'Edit Product' : 'New Product'}</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <input type="text" required value={currentProduct.name || ''} onChange={e => setCurrentProduct({...currentProduct, name: e.target.value})} className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Slug</label>
              <input type="text" required value={currentProduct.slug || ''} onChange={e => setCurrentProduct({...currentProduct, slug: e.target.value})} className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Price (NGN)</label>
              <input type="number" required value={currentProduct.base_price || 0} onChange={e => setCurrentProduct({...currentProduct, base_price: parseFloat(e.target.value)})} className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black" />
            </div>
            <div>
              <label className="flex justify-between text-sm font-medium mb-1">
                Description
                <button type="button" onClick={generateDescription} disabled={generating} className="text-xs text-blue-600 hover:underline">
                  {generating ? 'Generating...' : '✨ Auto-generate with AI'}
                </button>
              </label>
              <textarea rows={4} value={currentProduct.description || ''} onChange={e => setCurrentProduct({...currentProduct, description: e.target.value})} className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black" />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setIsEditing(false)} className="px-4 py-2 border border-neutral-200 rounded-lg text-sm font-medium hover:bg-neutral-50 transition-colors">Cancel</button>
              <button type="submit" className="bg-black text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-neutral-800 transition-colors">Save Product</button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="px-6 py-3 font-medium text-neutral-500">Name</th>
                <th className="px-6 py-3 font-medium text-neutral-500">Price</th>
                <th className="px-6 py-3 font-medium text-neutral-500">Status</th>
                <th className="px-6 py-3 font-medium text-neutral-500 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {products.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-neutral-500">No products found. Add one above.</td></tr>
              ) : products.map(p => (
                <tr key={p.id} className="hover:bg-neutral-50 transition-colors">
                  <td className="px-6 py-4 font-medium">{p.name}</td>
                  <td className="px-6 py-4">NGN {p.base_price}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-neutral-100 text-neutral-700'}`}>
                      {p.is_active ? 'Active' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-3">
                    <button onClick={() => { setCurrentProduct(p); setIsEditing(true); }} className="text-blue-600 hover:underline">Edit</button>
                    <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
