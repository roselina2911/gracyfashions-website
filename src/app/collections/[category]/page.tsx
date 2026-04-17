'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingBag, ShoppingCart, ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { FadeIn, StaggerContainer, StaggerItem } from '@/components/animations';

interface Product {
  _id: string;
  productCode: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  stock: number;
  imageUrl: string;
  images?: string[];
  description?: string;
  colors?: string[];
  approved: boolean;
}

export default function CollectionsPage() {
  const params = useParams();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState<{ [key: string]: number }>({});
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalImageIndex, setModalImageIndex] = useState(0);
  const [imageZoom, setImageZoom] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const category = (params?.category as string) || 'all';

  useEffect(() => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    setCartCount(cart.length);
  }, []);

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const fetchProducts = async () => {
    try {
      const res = await fetch(`/api/products?category=${category}`);
      const data = await res.json();
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryTitle = () => {
    const titles: Record<string, string> = {
      'all': 'All Sarees',
      'linen': 'Linen Sarees',
      'cotton': 'Cotton Sarees',
      'jamdani': 'Jamdani Sarees',
      'mysore-crepe': 'Mysore Crepe Sarees',
    };
    return titles[category] || 'Our Collection';
  };

  const getCategoryDescription = () => {
    const descriptions: Record<string, string> = {
      'all': 'Explore our complete collection of graceful sarees',
      'linen': 'Breathable, comfortable linen sarees for everyday elegance',
      'cotton': 'Soft, lightweight cotton sarees for all-day comfort',
      'jamdani': 'Heritage weave with timeless elegance',
      'mysore-crepe': 'Festive sophistication with luxurious drape',
    };
    return descriptions[category] || 'Handpicked for you';
  };

  const handleWhatsAppOrder = (product: Product) => {
    const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
    const message = encodeURIComponent(
      `Hi! I'm interested in:\n\n${product.name}\nPrice: ₹${product.price}\nCategory: ${product.category}\n\nCould you provide more details?`
    );
    window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank');
  };

  const openProductModal = (product: Product) => {
    setSelectedProduct(product);
    setModalImageIndex(0);
    setImageZoom(1);
    document.body.style.overflow = 'hidden'; // Prevent background scroll
  };

  const closeProductModal = () => {
    setSelectedProduct(null);
    setImageZoom(1);
    document.body.style.overflow = 'unset';
  };

  const nextProduct = () => {
    if (!selectedProduct) return;
    const currentIndex = products.findIndex(p => p._id === selectedProduct._id);
    const nextIndex = (currentIndex + 1) % products.length;
    setSelectedProduct(products[nextIndex]);
    setModalImageIndex(0);
    setImageZoom(1);
  };

  const prevProduct = () => {
    if (!selectedProduct) return;
    const currentIndex = products.findIndex(p => p._id === selectedProduct._id);
    const prevIndex = (currentIndex - 1 + products.length) % products.length;
    setSelectedProduct(products[prevIndex]);
    setModalImageIndex(0);
    setImageZoom(1);
  };

  const zoomIn = () => {
    setImageZoom(prev => Math.min(prev + 0.5, 3));
  };

  const zoomOut = () => {
    setImageZoom(prev => Math.max(prev - 0.5, 1));
  };

  const resetZoom = () => {
    setImageZoom(1);
  };

  const addToCart = (product: Product) => {
    const availableStock = product.quantity || product.stock || 0;
    
    if (availableStock === 0) {
      alert('This product is out of stock');
      return;
    }

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existingItem = cart.find((item: Product) => item._id === product._id);
    
    if (existingItem) {
      // Check if adding one more exceeds stock
      if (existingItem.quantity >= availableStock) {
        alert(`Only ${availableStock} items available in stock`);
        return;
      }
      existingItem.quantity += 1;
    } else {
      cart.push({ 
        _id: product._id,
        productCode: product.productCode,
        name: product.name,
        category: product.category,
        price: product.price,
        imageUrl: product.imageUrl,
        quantity: 1,
        stock: availableStock
      });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    setCartCount(cart.length);

    // Show confirmation and navigate to cart
    if (confirm(`${product.name} added to cart!\n\nView cart now?`)) {
      router.push('/cart');
    }
  };

  const nextImage = (productId: string, totalImages: number) => {
    setCurrentImageIndex(prev => ({
      ...prev,
      [productId]: ((prev[productId] || 0) + 1) % totalImages
    }));
  };

  const prevImage = (productId: string, totalImages: number) => {
    setCurrentImageIndex(prev => ({
      ...prev,
      [productId]: ((prev[productId] || 0) - 1 + totalImages) % totalImages
    }));
  };

  return (
    <main className="min-h-screen bg-beige-50">
      <Navbar cartCount={cartCount} />

      {/* Header */}
      <section className="pt-28 lg:pt-32 pb-12 bg-gradient-to-br from-beige-50 via-beige-100 to-ivory-50 overflow-hidden">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <FadeIn>
            <p className="text-sm uppercase tracking-[0.3em] text-softgold-600 font-medium mb-3">Our Collection</p>
          </FadeIn>
          <FadeIn delay={0.1}>
            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-heading mb-4">
              {getCategoryTitle()}
            </h1>
          </FadeIn>
          <FadeIn delay={0.2}>
            <p className="text-lg text-burgundy-600 max-w-2xl mx-auto">
              {getCategoryDescription()}
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Category Filter */}
      <section className="py-8 bg-white border-b border-beige-200">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap gap-4 justify-center">
            {[
              { slug: 'all', label: 'All' },
              { slug: 'linen', label: 'Linen' },
              { slug: 'cotton', label: 'Cotton' },
              { slug: 'jamdani', label: 'Jamdani' },
              { slug: 'mysore-crepe', label: 'Mysore Crepe' },
            ].map((cat) => (
              <Link
                key={cat.slug}
                href={`/collections/${cat.slug}`}
                className={`px-6 py-2 rounded-full transition ${
                  category === cat.slug
                    ? 'bg-heading text-white'
                    : 'bg-beige-100 text-beige-700 hover:bg-beige-200'
                }`}
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Products Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="text-center py-20">
              <div className="inline-block w-12 h-12 border-4 border-heading border-t-transparent rounded-full animate-spin"></div>
              <p className="mt-4 text-beige-600">Loading beautiful sarees...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-xl text-beige-600 mb-4">No products available in this category yet.</p>
              <Link href="/" className="text-softgold-600 hover:text-softgold-700 underline">
                Explore other collections
              </Link>
            </div>
          ) : (
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8" staggerDelay={0.08}>
              {products.map((product) => {
                const availableStock = product.quantity || product.stock || 0;
                const isOutOfStock = availableStock === 0;
                const productImages = product.images && product.images.length > 0 ? product.images : [product.imageUrl];
                const currentIndex = currentImageIndex[product._id] || 0;
                const hasMultipleImages = productImages.length > 1;
                
                return (
                <StaggerItem key={product._id}>
                <motion.div
                  className={`bg-white rounded-2xl overflow-hidden shadow-sm group ${isOutOfStock ? 'opacity-60' : ''}`}
                  whileHover={{ y: -6, boxShadow: '0 20px 40px rgba(0,0,0,0.08)' }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <div 
                    className="relative h-80 bg-beige-100 overflow-hidden cursor-pointer"
                    onClick={() => openProductModal(product)}
                  >
                    <Image
                      src={productImages[currentIndex]}
                      alt={product.name}
                      fill
                      className={`object-cover transition-transform duration-300 ${!isOutOfStock ? 'group-hover:scale-105' : 'blur-sm'}`}
                      unoptimized
                    />
                    
                    {/* Image Navigation for Multiple Images */}
                    {hasMultipleImages && !isOutOfStock && (
                      <>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            prevImage(product._id, productImages.length);
                          }}
                          className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-lg transition opacity-0 group-hover:opacity-100"
                        >
                          <ChevronLeft className="w-4 h-4 text-burgundy-900" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            nextImage(product._id, productImages.length);
                          }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full shadow-lg transition opacity-0 group-hover:opacity-100"
                        >
                          <ChevronRight className="w-4 h-4 text-burgundy-900" />
                        </button>
                        
                        {/* Image Indicators */}
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                          {productImages.map((_, idx) => (
                            <button
                              key={idx}
                              onClick={(e) => {
                                e.preventDefault();
                                setCurrentImageIndex(prev => ({ ...prev, [product._id]: idx }));
                              }}
                              className={`w-2 h-2 rounded-full transition ${
                                idx === currentIndex ? 'bg-white' : 'bg-white/50'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                    
                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
                        <span className="bg-red-600 text-white px-6 py-3 rounded-full font-bold text-lg shadow-lg">
                          SOLD OUT
                        </span>
                      </div>
                    )}
                    {!isOutOfStock && availableStock > 0 && availableStock <= 5 && (
                      <div className="absolute top-4 right-4">
                        <span className="bg-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                          Only {availableStock} left!
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-6">
                    <div 
                      className="flex items-start justify-between mb-2 cursor-pointer"
                      onClick={() => openProductModal(product)}
                    >
                      <h3 className="font-serif text-xl text-heading flex-grow hover:text-softgold-600 transition">{product.name}</h3>
                      <span className="text-xs font-mono text-burgundy-600 bg-beige-100 px-2 py-1 rounded ml-2">
                        #{product.productCode}
                      </span>
                    </div>
                    {product.description && (
                      <p className="text-sm text-burgundy-700 mb-3 line-clamp-2">{product.description}</p>
                    )}
                    {product.colors && product.colors.length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs text-burgundy-600 mb-1">Available Colors:</p>
                        <div className="flex gap-2 flex-wrap">
                          {product.colors.map((color, idx) => (
                            <span key={idx} className="text-xs bg-beige-100 text-burgundy-700 px-2 py-1 rounded">
                              {color}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-2xl font-semibold text-softgold-700">₹{product.price}</span>
                      {!isOutOfStock && availableStock > 5 && (
                        <span className="text-sm font-medium text-green-600">
                          {availableStock} in stock
                        </span>
                      )}
                      {isOutOfStock && (
                        <span className="text-sm font-medium text-red-600">
                          Out of Stock
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => addToCart(product)}
                      disabled={isOutOfStock}
                      className={`w-full py-3 rounded-full font-medium transition flex items-center justify-center gap-2 ${
                        !isOutOfStock
                          ? 'bg-heading text-white hover:bg-burgundy-800'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      <ShoppingCart className="w-5 h-5" />
                      {!isOutOfStock ? 'Add to Cart' : 'Sold Out'}
                    </button>
                  </div>
                </motion.div>
                </StaggerItem>
              )})}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* Product Detail Modal */}
      <AnimatePresence>
      {selectedProduct && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-white rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto relative"
          >
            {/* Close Button */}
            <button
              onClick={closeProductModal}
              className="absolute top-4 right-4 z-10 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition"
            >
              <X className="w-6 h-6 text-burgundy-900" />
            </button>

            {/* Navigation Buttons */}
            <button
              onClick={prevProduct}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-white rounded-full p-3 shadow-lg hover:bg-gray-100 transition"
            >
              <ChevronLeft className="w-6 h-6 text-burgundy-900" />
            </button>
            <button
              onClick={nextProduct}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-white rounded-full p-3 shadow-lg hover:bg-gray-100 transition"
            >
              <ChevronRight className="w-6 h-6 text-burgundy-900" />
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-8">
              {/* Image Section */}
              <div className="space-y-4">
                {/* Main Image with Zoom */}
                <div className="relative bg-beige-100 rounded-lg overflow-hidden" style={{ height: '500px' }}>
                  <div 
                    className="w-full h-full overflow-auto"
                    style={{ cursor: imageZoom > 1 ? 'move' : 'default' }}
                  >
                    <Image
                      src={(selectedProduct.images && selectedProduct.images.length > 0 
                        ? selectedProduct.images 
                        : [selectedProduct.imageUrl])[modalImageIndex]}
                      alt={selectedProduct.name}
                      width={800}
                      height={800}
                      className="w-full h-full object-contain transition-transform duration-300"
                      style={{ transform: `scale(${imageZoom})` }}
                      unoptimized
                    />
                  </div>

                  {/* Zoom Controls */}
                  <div className="absolute bottom-4 right-4 flex gap-2">
                    <button
                      onClick={zoomOut}
                      disabled={imageZoom === 1}
                      className="bg-white/90 p-2 rounded-full shadow-lg hover:bg-white transition disabled:opacity-50"
                    >
                      <ZoomOut className="w-5 h-5 text-burgundy-900" />
                    </button>
                    <button
                      onClick={resetZoom}
                      className="bg-white/90 p-2 rounded-full shadow-lg hover:bg-white transition"
                    >
                      <RotateCw className="w-5 h-5 text-burgundy-900" />
                    </button>
                    <button
                      onClick={zoomIn}
                      disabled={imageZoom === 3}
                      className="bg-white/90 p-2 rounded-full shadow-lg hover:bg-white transition disabled:opacity-50"
                    >
                      <ZoomIn className="w-5 h-5 text-burgundy-900" />
                    </button>
                  </div>

                  {/* Stock Badge */}
                  {(selectedProduct.quantity || selectedProduct.stock || 0) === 0 && (
                    <div className="absolute top-4 left-4">
                      <span className="bg-red-600 text-white px-4 py-2 rounded-full font-bold shadow-lg">
                        SOLD OUT
                      </span>
                    </div>
                  )}
                  {(selectedProduct.quantity || selectedProduct.stock || 0) > 0 && 
                   (selectedProduct.quantity || selectedProduct.stock || 0) <= 5 && (
                    <div className="absolute top-4 left-4">
                      <span className="bg-orange-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                        Only {selectedProduct.quantity || selectedProduct.stock} left!
                      </span>
                    </div>
                  )}
                </div>

                {/* Thumbnail Images */}
                {((selectedProduct.images && selectedProduct.images.length > 1) || 
                  (selectedProduct.imageUrl && selectedProduct.images)) && (
                  <div className="grid grid-cols-4 gap-2">
                    {(selectedProduct.images && selectedProduct.images.length > 0 
                      ? selectedProduct.images 
                      : [selectedProduct.imageUrl]
                    ).map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setModalImageIndex(idx);
                          setImageZoom(1);
                        }}
                        className={`relative h-20 bg-beige-100 rounded-lg overflow-hidden border-2 transition ${
                          idx === modalImageIndex ? 'border-softgold-600' : 'border-transparent hover:border-beige-300'
                        }`}
                      >
                        <Image
                          src={img}
                          alt={`${selectedProduct.name} ${idx + 1}`}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Details Section */}
              <div className="space-y-6">
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <h2 className="font-serif text-3xl text-heading">{selectedProduct.name}</h2>
                    <span className="text-sm font-mono text-burgundy-600 bg-beige-100 px-3 py-1 rounded">
                      #{selectedProduct.productCode}
                    </span>
                  </div>
                  <p className="text-sm text-burgundy-600 capitalize">{selectedProduct.category} Saree</p>
                </div>

                <div className="text-4xl font-bold text-softgold-700">
                  ₹{selectedProduct.price.toLocaleString()}
                </div>

                {selectedProduct.description && (
                  <div>
                    <h3 className="font-semibold text-burgundy-900 mb-2">Description</h3>
                    <p className="text-burgundy-700 leading-relaxed">{selectedProduct.description}</p>
                  </div>
                )}

                {selectedProduct.colors && selectedProduct.colors.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-burgundy-900 mb-2">Available Colors</h3>
                    <div className="flex gap-2 flex-wrap">
                      {selectedProduct.colors.map((color, idx) => (
                        <span 
                          key={idx} 
                          className="px-4 py-2 bg-beige-100 text-burgundy-700 rounded-lg font-medium"
                        >
                          {color}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold text-burgundy-900 mb-2">Availability</h3>
                  {(selectedProduct.quantity || selectedProduct.stock || 0) === 0 ? (
                    <p className="text-red-600 font-medium">Out of Stock</p>
                  ) : (selectedProduct.quantity || selectedProduct.stock || 0) <= 5 ? (
                    <p className="text-orange-600 font-medium">
                      Only {selectedProduct.quantity || selectedProduct.stock} left in stock
                    </p>
                  ) : (
                    <p className="text-green-600 font-medium">
                      {selectedProduct.quantity || selectedProduct.stock} in stock
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="space-y-3 pt-4">
                  <button
                    onClick={() => {
                      addToCart(selectedProduct);
                      closeProductModal();
                    }}
                    disabled={(selectedProduct.quantity || selectedProduct.stock || 0) === 0}
                    className={`w-full py-4 rounded-full font-semibold text-lg transition flex items-center justify-center gap-3 ${
                      (selectedProduct.quantity || selectedProduct.stock || 0) > 0
                        ? 'bg-heading text-white hover:bg-burgundy-800 shadow-lg'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <ShoppingCart className="w-6 h-6" />
                    {(selectedProduct.quantity || selectedProduct.stock || 0) > 0 ? 'Add to Cart' : 'Sold Out'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      <Footer />
    </main>
  );
}
