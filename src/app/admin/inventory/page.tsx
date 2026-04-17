'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Package, Download, AlertCircle, TrendingUp, DollarSign } from 'lucide-react';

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
  approved: boolean;
}

interface InventoryStats {
  totalProducts: number;
  totalStock: number;
  totalValue: number;
  totalCost: number;
  profit: number;
  lowStockItems: number;
}

export default function InventoryReportPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<InventoryStats>({
    totalProducts: 0,
    totalStock: 0,
    totalValue: 0,
    totalCost: 0,
    profit: 0,
    lowStockItems: 0
  });
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');

  useEffect(() => {
    fetchInventory();
  }, []);

  useEffect(() => {
    calculateStats();
  }, [products]);

  const fetchInventory = async () => {
    try {
      const response = await fetch('/api/products');
      const data = await response.json();
      
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error fetching inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const totalProducts = products.length;
    const totalStock = products.reduce((sum, p) => sum + (p.quantity || p.stock || 0), 0);
    const totalValue = products.reduce((sum, p) => sum + (p.price * (p.quantity || p.stock || 0)), 0);
    const totalCost = products.reduce((sum, p) => sum + ((p.costPrice || 0) * (p.quantity || p.stock || 0)), 0);
    const profit = totalValue - totalCost;
    const lowStockItems = products.filter(p => (p.quantity || p.stock || 0) <= 5 && (p.quantity || p.stock || 0) > 0).length;

    setStats({
      totalProducts,
      totalStock,
      totalValue,
      totalCost,
      profit,
      lowStockItems
    });
  };

  const getFilteredProducts = () => {
    return products.filter(product => {
      const categoryMatch = categoryFilter === 'all' || product.category === categoryFilter;
      const stock = product.quantity || product.stock || 0;
      const stockMatch = 
        stockFilter === 'all' ||
        (stockFilter === 'in-stock' && stock > 5) ||
        (stockFilter === 'low-stock' && stock > 0 && stock <= 5) ||
        (stockFilter === 'out-of-stock' && stock === 0);
      
      return categoryMatch && stockMatch;
    });
  };

  const exportToCSV = () => {
    const headers = ['Product Code', 'Name', 'Category', 'Cost Price', 'Selling Price', 'Profit per Unit', 'Stock', 'Total Value', 'Colors', 'Status'];
    const rows = getFilteredProducts().map(p => {
      const stock = p.quantity || p.stock || 0;
      const costPrice = p.costPrice || 0;
      const profitPerUnit = p.price - costPrice;
      const totalValue = p.price * stock;
      const colors = (p.colors || []).join(', ');
      const status = stock === 0 ? 'Out of Stock' : stock <= 5 ? 'Low Stock' : 'In Stock';
      
      return [
        p.productCode,
        p.name,
        p.category,
        `₹${costPrice}`,
        `₹${p.price}`,
        `₹${profitPerUnit}`,
        stock,
        `₹${totalValue}`,
        colors,
        status
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const filteredProducts = getFilteredProducts();

  if (loading) {
    return (
      <div className="min-h-screen bg-beige-50 flex items-center justify-center">
        <p className="text-burgundy-700">Loading inventory...</p>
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
              <h1 className="font-serif text-3xl text-heading">Inventory Report</h1>
              <p className="text-burgundy-700 text-sm">Stock levels, pricing & profitability</p>
            </div>
          </div>
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 bg-heading text-white px-6 py-2 rounded-lg hover:bg-burgundy-800 transition"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-burgundy-700">Total Products</p>
                <p className="text-xl font-bold text-burgundy-900">{stats.totalProducts}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-burgundy-700">Total Stock</p>
                <p className="text-xl font-bold text-burgundy-900">{stats.totalStock}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-burgundy-700">Stock Value</p>
                <p className="text-xl font-bold text-burgundy-900">₹{stats.totalValue.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-xs text-burgundy-700">Total Cost</p>
                <p className="text-xl font-bold text-burgundy-900">₹{stats.totalCost.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-burgundy-700">Profit Margin</p>
                <p className="text-xl font-bold text-green-600">₹{stats.profit.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-xs text-burgundy-700">Low Stock</p>
                <p className="text-xl font-bold text-red-600">{stats.lowStockItems}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="flex flex-wrap gap-4">
            <div>
              <label className="block text-sm text-burgundy-700 mb-2">Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
              >
                <option value="all">All Categories</option>
                <option value="linen">Linen</option>
                <option value="cotton">Cotton</option>
                <option value="jamdani">Jamdani</option>
                <option value="mysore-crepe">Mysore Crepe</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-burgundy-700 mb-2">Stock Status</label>
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                className="px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
              >
                <option value="all">All Stock Levels</option>
                <option value="in-stock">In Stock (&gt; 5)</option>
                <option value="low-stock">Low Stock (1-5)</option>
                <option value="out-of-stock">Out of Stock (0)</option>
              </select>
            </div>

            <div className="flex items-end">
              <p className="text-sm text-burgundy-700">
                Showing <strong>{filteredProducts.length}</strong> of <strong>{products.length}</strong> products
              </p>
            </div>
          </div>
        </div>

        {/* Inventory Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-beige-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-burgundy-700">Product Code</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-burgundy-700">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-burgundy-700">Category</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-burgundy-700">Cost Price</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-burgundy-700">Selling Price</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-burgundy-700">Profit/Unit</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-burgundy-700">Stock</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-burgundy-700">Total Value</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-burgundy-700">Colors</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-burgundy-700">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const stock = product.quantity || product.stock || 0;
                  const costPrice = product.costPrice || 0;
                  const profitPerUnit = product.price - costPrice;
                  const totalValue = product.price * stock;
                  const status = stock === 0 ? 'out' : stock <= 5 ? 'low' : 'in';

                  return (
                    <tr key={product._id} className="border-b border-beige-100 hover:bg-beige-50">
                      <td className="px-4 py-3 font-mono text-sm text-burgundy-900">#{product.productCode}</td>
                      <td className="px-4 py-3 text-burgundy-900">{product.name}</td>
                      <td className="px-4 py-3 text-burgundy-700 capitalize">{product.category}</td>
                      <td className="px-4 py-3 text-right text-burgundy-700">₹{costPrice.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-burgundy-900 font-medium">₹{product.price.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={profitPerUnit >= 0 ? 'text-green-600' : 'text-red-600'}>
                          ₹{profitPerUnit.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-bold ${status === 'out' ? 'text-red-600' : status === 'low' ? 'text-orange-600' : 'text-green-600'}`}>
                          {stock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-burgundy-900 font-medium">₹{totalValue.toLocaleString()}</td>
                      <td className="px-4 py-3 text-burgundy-700 text-sm">
                        {(product.colors || []).join(', ') || '-'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {status === 'out' && (
                          <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">Out of Stock</span>
                        )}
                        {status === 'low' && (
                          <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded-full">Low Stock</span>
                        )}
                        {status === 'in' && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">In Stock</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
