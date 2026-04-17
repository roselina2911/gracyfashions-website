'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Plus, Edit2, Trash2, Check, X, Upload, ImageIcon } from 'lucide-react';

interface Product {
  _id: string;
  productCode: string;
  name: string;
  category: string;
  price: number;
  costPrice: number;
  quantity: number;
  stock: number;
  colors?: string[];
  imageUrl?: string;
  images?: string[];
  description?: string;
  approved: boolean;
}

export default function ManageProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [adminPassword, setAdminPassword] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    productCode: '',
    name: '',
    category: 'linen',
    price: '',
    costPrice: '',
    quantity: '',
    colors: '',
    description: ''
  });
  
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    // Check for saved password
    const saved = localStorage.getItem('adminPassword');
    if (saved === 'admin123') {
      setAdminPassword(saved);
      setAuthenticated(true);
      fetchProducts();
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = () => {
    if (adminPassword === 'admin123') {
      setAuthenticated(true);
      localStorage.setItem('adminPassword', adminPassword);
      fetchProducts();
    } else {
      alert('Invalid password');
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products');
      const data = await response.json();
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setImageFiles(prev => [...prev, ...files]);
    
    // Generate previews
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async (): Promise<string[]> => {
    if (imageFiles.length === 0) return [];

    const formData = new FormData();
    imageFiles.forEach(file => {
      formData.append('images', file);
    });

    const response = await fetch('/api/admin/upload-images', {
      method: 'POST',
      headers: {
        'x-admin-password': adminPassword
      },
      body: formData
    });

    const data = await response.json();
    if (data.success) {
      return data.urls;
    }
    throw new Error('Failed to upload images');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);

    try {
      // Upload new images if any
      let imageUrls = await uploadImages();
      
      // If editing and no new images uploaded, keep existing images
      if (editingProduct && imageUrls.length === 0) {
        imageUrls = editingProduct.images || (editingProduct.imageUrl ? [editingProduct.imageUrl] : []);
      }

      // Validation: Ensure we have at least one image
      if (!imageUrls || imageUrls.length === 0) {
        alert('Please upload at least one image for the product');
        setUploading(false);
        return;
      }

      const productData = {
        productCode: formData.productCode,
        name: formData.name,
        category: formData.category,
        price: parseFloat(formData.price),
        costPrice: parseFloat(formData.costPrice),
        quantity: parseInt(formData.quantity),
        stock: parseInt(formData.quantity),
        colors: formData.colors.split(',').map(c => c.trim()).filter(Boolean),
        description: formData.description,
        imageUrl: imageUrls[0],
        images: imageUrls,
        approved: false // Requires approval
      };

      const url = editingProduct 
        ? `/api/products/${editingProduct._id}`
        : '/api/products';
      
      const method = editingProduct ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(productData)
      });

      const data = await response.json();
      
      if (data.success) {
        alert(editingProduct ? 'Product updated! Pending approval.' : 'Product added! Pending approval.');
        resetForm();
        fetchProducts();
      } else {
        alert('Error: ' + data.error);
      }
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Failed to save product');
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      productCode: '',
      name: '',
      category: 'linen',
      price: '',
      costPrice: '',
      quantity: '',
      colors: '',
      description: ''
    });
    setImageFiles([]);
    setImagePreviews([]);
    setShowAddForm(false);
    setEditingProduct(null);
  };

  const startEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      productCode: product.productCode,
      name: product.name,
      category: product.category,
      price: product.price.toString(),
      costPrice: product.costPrice?.toString() || '',
      quantity: (product.quantity || product.stock || 0).toString(),
      colors: (product.colors || []).join(', '),
      description: product.description || ''
    });
    
    // Set existing images as previews
    if (product.images && product.images.length > 0) {
      setImagePreviews(product.images);
    } else if (product.imageUrl) {
      setImagePreviews([product.imageUrl]);
    }
    
    setShowAddForm(true);
    
    // Scroll to form
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        alert('Product deleted successfully');
        fetchProducts();
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product');
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const product = products.find(p => p._id === id);
      if (!product) return;

      const response = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ...product, approved: true })
      });

      if (response.ok) {
        alert('Product approved and now live!');
        fetchProducts();
      }
    } catch (error) {
      console.error('Error approving product:', error);
      alert('Failed to approve product');
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-beige-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
          <h2 className="font-serif text-2xl text-heading mb-6">Admin Authentication</h2>
          <input
            type="password"
            placeholder="Enter admin password"
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            className="w-full px-4 py-2 border border-beige-300 rounded-lg mb-4"
          />
          <button
            onClick={handleLogin}
            className="w-full bg-heading text-white py-2 rounded-lg hover:bg-burgundy-800"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-beige-50 flex items-center justify-center">
        <p className="text-burgundy-700">Loading products...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-beige-50 p-4">
      <div className="container mx-auto max-w-7xl pt-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-burgundy-700 hover:text-burgundy-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <div>
              <h1 className="font-serif text-3xl text-heading">Manage Products</h1>
              <p className="text-burgundy-700 text-sm">Add, edit, and approve products</p>
            </div>
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowAddForm(true);
            }}
            className="flex items-center gap-2 bg-heading text-white px-6 py-2 rounded-lg hover:bg-burgundy-800"
          >
            <Plus className="w-4 h-4" />
            Add New Product
          </button>
        </div>

        {/* Add/Edit Form */}
        {showAddForm && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <h2 className="font-serif text-2xl text-heading mb-6">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-burgundy-700 mb-2">
                    Product Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.productCode}
                    onChange={(e) => setFormData({ ...formData, productCode: e.target.value })}
                    className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                    placeholder="GF001"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-burgundy-700 mb-2">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                    placeholder="Elegant Linen Saree"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-burgundy-700 mb-2">
                    Category *
                  </label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                  >
                    <option value="linen">Linen</option>
                    <option value="cotton">Cotton</option>
                    <option value="jamdani">Jamdani</option>
                    <option value="mysore-crepe">Mysore Crepe</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-burgundy-700 mb-2">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                    placeholder="2500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-burgundy-700 mb-2">
                    Cost Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.costPrice}
                    onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                    className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                    placeholder="1800"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-burgundy-700 mb-2">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                    placeholder="10"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-burgundy-700 mb-2">
                    Colors (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.colors}
                    onChange={(e) => setFormData({ ...formData, colors: e.target.value })}
                    className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                    placeholder="Red, Blue, Green"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-burgundy-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                    placeholder="Product description..."
                  />
                </div>
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium text-burgundy-700 mb-2">
                  Product Images * (Upload multiple images)
                </label>
                
                <div className="border-2 border-dashed border-beige-300 rounded-lg p-6 text-center">
                  <input
                    type="file"
                    id="image-upload"
                    multiple
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                  <label
                    htmlFor="image-upload"
                    className="cursor-pointer flex flex-col items-center gap-2"
                  >
                    <Upload className="w-12 h-12 text-burgundy-400" />
                    <p className="text-burgundy-700">Click to upload or drag and drop</p>
                    <p className="text-sm text-burgundy-500">PNG, JPG, WEBP up to 10MB each</p>
                  </label>
                </div>

                {/* Image Previews */}
                {imagePreviews.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative group">
                        <Image
                          src={preview}
                          alt={`Preview ${index + 1}`}
                          width={200}
                          height={200}
                          className="w-full h-48 object-cover rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        {index === 0 && (
                          <span className="absolute bottom-2 left-2 bg-heading text-white text-xs px-2 py-1 rounded">
                            Primary
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={uploading || imagePreviews.length === 0}
                  className="flex-1 bg-heading text-white py-3 rounded-lg hover:bg-burgundy-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {uploading ? 'Saving...' : editingProduct ? 'Update Product' : 'Add Product'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 bg-gray-200 text-burgundy-700 py-3 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>

              <p className="text-sm text-burgundy-600">
                * Product will be pending approval after submission. Approve it to make it live.
              </p>
            </form>
          </div>
        )}

        {/* Products List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-beige-200">
            <h2 className="font-serif text-xl text-heading">All Products</h2>
            <p className="text-sm text-burgundy-700">
              Total: {products.length} | 
              Pending: {products.filter(p => !p.approved).length} | 
              Live: {products.filter(p => p.approved).length}
            </p>
          </div>

          <div className="divide-y divide-beige-100">
            {products.map((product) => (
              <div key={product._id} className="p-6 hover:bg-beige-50 transition">
                <div className="flex gap-6">
                  {/* Product Image */}
                  <div className="relative w-32 h-32 flex-shrink-0">
                    {((product.images && product.images.length > 0) || product.imageUrl) ? (
                      <Image
                        src={product.images?.[0] || product.imageUrl || ''}
                        alt={product.name}
                        fill
                        className="object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-full h-full bg-beige-200 rounded-lg flex items-center justify-center">
                        <ImageIcon className="w-8 h-8 text-burgundy-400" />
                      </div>
                    )}
                    {product.images && product.images.length > 1 && (
                      <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                        +{product.images.length - 1}
                      </span>
                    )}
                  </div>

                  {/* Product Details */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-serif text-lg text-heading">{product.name}</h3>
                        <p className="text-sm text-burgundy-700">#{product.productCode} • {product.category}</p>
                        <div className="mt-2 flex items-center gap-4 text-sm">
                          <span className="text-burgundy-900 font-medium">₹{product.price}</span>
                          <span className="text-burgundy-600">Cost: ₹{product.costPrice || 0}</span>
                          <span className={`font-medium ${
                            (product.quantity || product.stock || 0) === 0 ? 'text-red-600' :
                            (product.quantity || product.stock || 0) <= 5 ? 'text-orange-600' :
                            'text-green-600'
                          }`}>
                            Stock: {product.quantity || product.stock || 0}
                          </span>
                        </div>
                        {product.colors && product.colors.length > 0 && (
                          <p className="text-sm text-burgundy-600 mt-1">
                            Colors: {product.colors.join(', ')}
                          </p>
                        )}
                      </div>

                      {/* Status Badge */}
                      <div>
                        {product.approved ? (
                          <span className="px-3 py-1 bg-green-100 text-green-700 text-sm rounded-full">
                            ✓ Live
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-orange-100 text-orange-700 text-sm rounded-full">
                            ⏳ Pending
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-4 flex gap-2">
                      {!product.approved && (
                        <button
                          onClick={() => handleApprove(product._id)}
                          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm"
                        >
                          <Check className="w-4 h-4" />
                          Approve & Publish
                        </button>
                      )}
                      <button
                        onClick={() => startEdit(product)}
                        className="flex items-center gap-2 bg-heading text-white px-4 py-2 rounded-lg hover:bg-burgundy-800 text-sm"
                      >
                        <Edit2 className="w-4 h-4" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(product._id)}
                        className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {products.length === 0 && (
              <div className="p-12 text-center text-burgundy-600">
                <ImageIcon className="w-16 h-16 mx-auto mb-4 text-burgundy-400" />
                <p>No products yet. Click &ldquo;Add New Product&rdquo; to get started!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
