'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Upload, Trash2, Edit, Package, FileSpreadsheet, ArrowLeft } from 'lucide-react';

interface Product {
  _id: string;
  productCode: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  imageUrl: string;
  description?: string;
  approved: boolean;
}

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');

  useEffect(() => {
    if (isAuthenticated) {
      fetchProducts();
    }
  }, [isAuthenticated]);

  const handleLogin = () => {
    if (password === 'admin123') { // In production, validate against backend
      setIsAuthenticated(true);
    } else {
      alert('Invalid password');
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products?showAll=true');
      const data = await res.json();
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setUploadStatus('Uploading and processing...');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('password', password);

    try {
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (data.success) {
        const errorDetails = data.data.errors && data.data.errors.length > 0
          ? `\n\nErrors:\n${data.data.errors.slice(0, 5).map((e: any) => `Row ${e.row}: ${e.error}`).join('\n')}`
          : '';
        
        setUploadStatus(
          `✓ Success! Imported ${data.data.imported} products. ${
            data.data.failed > 0 ? `${data.data.failed} failed.${errorDetails}` : ''
          }`
        );
        
        // Log all errors to console for debugging
        if (data.data.errors && data.data.errors.length > 0) {
          console.log('Import errors:', data.data.errors);
        }
        
        fetchProducts();
      } else {
        setUploadStatus(`✗ Error: ${data.error}`);
      }
    } catch (error: any) {
      setUploadStatus(`✗ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        fetchProducts();
      }
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  const handleApproveAll = async () => {
    if (!confirm('Approve all pending products? They will be visible to customers.')) return;

    try {
      const res = await fetch('/api/admin/approve-all', {
        method: 'POST',
      });

      const data = await res.json();
      if (data.success) {
        fetchProducts();
        alert(data.data.message);
      } else {
        alert('Failed to approve products: ' + data.error);
      }
    } catch (error: any) {
      console.error('Error approving products:', error);
      alert('Failed to approve products');
    }
  };

  const downloadTemplate = () => {
    const template = `Product Code,Name,Category,Selling Price,Cost Price,Stock,Colors,Image URL,Description
GF001,Example Linen Saree,linen,2500,1800,15,"Red,Blue,Green","https://drive.google.com/file/d/FILE_ID_1/view,https://drive.google.com/file/d/FILE_ID_2/view",Beautiful linen saree with multiple images (comma-separated)
GF002,Example Cotton Saree,cotton,1800,1200,20,"Pink,Yellow",https://drive.google.com/file/d/YOUR_FILE_ID/view,Soft cotton saree with single image`;

    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'GracyFashions_Inventory_Template.csv';
    a.click();
  };

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-beige-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
          <h1 className="font-serif text-3xl text-heading mb-6 text-center">Admin Login</h1>
          <input
            type="password"
            placeholder="Enter admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            className="w-full px-4 py-3 border border-beige-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-softgold-500"
          />
          <button
            onClick={handleLogin}
            className="w-full bg-heading text-white py-3 rounded-lg hover:bg-burgundy-800 transition font-medium"
          >
            Login
          </button>
          <Link href="/" className="block text-center mt-4 text-burgundy-700 hover:text-burgundy-900">
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-beige-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-beige-200 p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-burgundy-700 hover:text-burgundy-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <h1 className="font-serif text-2xl text-heading">Admin Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/admin/manage"
              className="flex items-center gap-2 bg-heading text-white px-4 py-2 rounded-lg hover:bg-burgundy-800 transition font-medium"
            >
              <Edit className="w-5 h-5" />
              Manage Products
            </Link>
            <Link
              href="/admin/inventory"
              className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition font-medium"
            >
              <FileSpreadsheet className="w-5 h-5" />
              Inventory Report
            </Link>
            <Link
              href="/admin/orders"
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition font-medium"
            >
              <Package className="w-5 h-5" />
              View Orders
            </Link>
            <button
              onClick={() => setIsAuthenticated(false)}
              className="text-red-600 hover:text-red-700 font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto p-8">
        {/* Upload Section */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="font-serif text-2xl text-heading mb-6 flex items-center gap-2">
            <Upload className="w-6 h-6" />
            Bulk Import Products from Excel
          </h2>
          
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-900">
              <strong>💡 New!</strong> For easier product management with direct image upload, 
              use the <Link href="/admin/manage" className="text-softgold-600 hover:underline font-semibold">Manage Products</Link> page.
              This Excel import is best for bulk uploads.
            </p>
          </div>
          
          <div className="mb-6">
            <button
              onClick={downloadTemplate}
              className="flex items-center gap-2 text-softgold-600 hover:text-softgold-700 mb-4"
            >
              <FileSpreadsheet className="w-5 h-5" />
              Download Excel Template
            </button>
            
            <div className="border-2 border-dashed border-beige-300 rounded-lg p-8 text-center hover:border-softgold-400 transition">
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                disabled={loading}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer flex flex-col items-center"
              >
                <Upload className="w-12 h-12 text-beige-400 mb-4" />
                <span className="text-burgundy-700 font-medium mb-2">
                  {loading ? 'Processing...' : 'Click to upload Excel file'}
                </span>
                <span className="text-sm text-burgundy-600">
                  Supports .xlsx, .xls, .csv files
                </span>
              </label>
            </div>
          </div>

          {uploadStatus && (
            <div className={`p-4 rounded-lg ${
              uploadStatus.startsWith('✓') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {uploadStatus}
            </div>
          )}

          <div className="mt-6 p-4 bg-beige-50 rounded-lg text-sm text-burgundy-700">
            <h3 className="font-semibold mb-2">Excel File Format:</h3>
            <ul className="list-disc list-inside space-y-1">
              <li><strong>Name:</strong> Product name</li>
              <li><strong>Category:</strong> linen, cotton, jamdani, mysore-crepe, or all</li>
              <li><strong>Price:</strong> Product price (number)</li>
              <li><strong>Quantity:</strong> Available quantity (number)</li>
              <li><strong>Image URL:</strong> Google Drive link (will be auto-converted)</li>
              <li><strong>Description:</strong> Product description (optional)</li>
            </ul>
          </div>
        </div>

        {/* Products List */}
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl text-heading flex items-center gap-2">
              <Package className="w-6 h-6" />
              Current Inventory ({products.length} items)
            </h2>
            {products.some(p => !p.approved) && (
              <button
                onClick={handleApproveAll}
                className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition font-medium"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Approve All Pending Products
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-beige-100">
                <tr>
                  <th className="px-4 py-3 text-left text-burgundy-700">Image</th>
                  <th className="px-4 py-3 text-left text-burgundy-700">Code</th>
                  <th className="px-4 py-3 text-left text-burgundy-700">Name</th>
                  <th className="px-4 py-3 text-left text-burgundy-700">Category</th>
                  <th className="px-4 py-3 text-left text-burgundy-700">Price</th>
                  <th className="px-4 py-3 text-left text-burgundy-700">Quantity</th>
                  <th className="px-4 py-3 text-left text-burgundy-700">Status</th>
                  <th className="px-4 py-3 text-left text-burgundy-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product._id} className="border-b border-beige-100 hover:bg-beige-50">
                    <td className="px-4 py-3">
                      <div className="relative w-16 h-16 bg-beige-100 rounded">
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          className="object-cover rounded"
                          unoptimized
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-burgundy-700 font-mono text-sm">{product.productCode}</td>
                    <td className="px-4 py-3 text-burgundy-900">{product.name}</td>
                    <td className="px-4 py-3 text-burgundy-700 capitalize">{product.category}</td>
                    <td className="px-4 py-3 text-burgundy-900 font-medium">₹{product.price}</td>
                    <td className="px-4 py-3">
                      <span className={`px-3 py-1 rounded-full text-sm ${
                        product.quantity > 10 ? 'bg-green-100 text-green-700' :
                        product.quantity > 0 ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {product.quantity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        product.approved ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {product.approved ? '✓ Live' : '⏳ Pending'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDeleteProduct(product._id)}
                        className="text-red-600 hover:text-red-700 p-2"
                        title="Delete"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {products.length === 0 && (
              <div className="text-center py-12 text-burgundy-600">
                No products yet. Upload an Excel file to add products.
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
