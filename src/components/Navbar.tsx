'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Menu, X, ChevronDown, Search, Heart, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import OfferBar from '@/components/OfferBar';
import { getWishlist, isLoggedIn } from '@/lib/cartClient';
import logo from '@/images/GracyFashions_Brand_Logo.png';

interface NavbarProps {
  cartCount?: number;
}

export default function Navbar({ cartCount }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [wishCount, setWishCount] = useState(0);
  const [loggedIn, setLoggedInState] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const sync = () => {
      setWishCount(getWishlist().length);
      setLoggedInState(isLoggedIn());
    };
    sync();
    window.addEventListener('gf:wishlist', sync);
    window.addEventListener('gf:auth', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('gf:wishlist', sync);
      window.removeEventListener('gf:auth', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    setSearchOpen(false);
    setIsOpen(false);
    router.push(q ? `/collections/all?q=${encodeURIComponent(q)}` : '/collections/all');
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
  }, [isOpen]);

  const categories = [
    { slug: 'all', label: 'All Sarees' },
    { slug: 'linen', label: 'Linen Sarees' },
    { slug: 'cotton', label: 'Cotton Sarees' },
    { slug: 'jamdani', label: 'Jamdani Sarees' },
    { slug: 'mysore-crepe', label: 'Mysore Crepe Sarees' },
  ];

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
        className={`fixed top-0 w-full z-50 transition-all duration-500 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-beige-200/80'
            : 'bg-white/70 backdrop-blur-sm'
        }`}
      >
        <OfferBar />
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <motion.div whileHover={{ rotate: [0, -5, 5, 0] }} transition={{ duration: 0.5 }}>
                <Image src={logo} alt="GracyFashions Logo" width={42} height={42} className="object-contain" />
              </motion.div>
              <span className="font-serif text-xl lg:text-2xl text-heading tracking-wide">
                GracyFashions
              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-8">
              {[
                { href: '/', label: 'Home' },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="relative text-burgundy-700 hover:text-heading transition-colors text-sm uppercase tracking-widest font-medium group"
                >
                  {link.label}
                  <motion.span
                    className="absolute -bottom-1 left-0 right-0 h-0.5 bg-softgold-500 origin-left"
                    initial={{ scaleX: 0 }}
                    whileHover={{ scaleX: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                </Link>
              ))}

              {/* Collections dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setCollectionsOpen(true)}
                onMouseLeave={() => setCollectionsOpen(false)}
              >
                <Link
                  href="/collections/all"
                  className="flex items-center gap-1 text-burgundy-700 hover:text-heading transition-colors text-sm uppercase tracking-widest font-medium"
                >
                  Collections
                  <motion.div animate={{ rotate: collectionsOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown className="w-4 h-4" />
                  </motion.div>
                </Link>

                <AnimatePresence>
                  {collectionsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      className="absolute top-full left-1/2 -translate-x-1/2 pt-2"
                    >
                      <div className="bg-white rounded-xl shadow-xl border border-beige-200 py-2 min-w-[220px]">
                        {categories.map((cat, i) => (
                          <motion.div
                            key={cat.slug}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                          >
                            <Link
                              href={`/collections/${cat.slug}`}
                              className="block px-5 py-2.5 text-burgundy-700 hover:bg-beige-50 hover:text-heading transition-colors text-sm"
                              onClick={() => setCollectionsOpen(false)}
                            >
                              {cat.label}
                            </Link>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <a href="/about" className="relative text-burgundy-700 hover:text-heading transition-colors text-sm uppercase tracking-widest font-medium group">
                About
                <motion.span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-softgold-500 origin-left" initial={{ scaleX: 0 }} whileHover={{ scaleX: 1 }} transition={{ duration: 0.3 }} />
              </a>

              <a href="/contact" className="relative text-burgundy-700 hover:text-heading transition-colors text-sm uppercase tracking-widest font-medium group">
                Contact
                <motion.span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-softgold-500 origin-left" initial={{ scaleX: 0 }} whileHover={{ scaleX: 1 }} transition={{ duration: 0.3 }} />
              </a>
            </div>

            {/* Right side */}
            <div className="flex items-center gap-1 sm:gap-3">
              <button
                onClick={() => setSearchOpen((v) => !v)}
                className="text-burgundy-700 hover:text-heading transition-colors p-2"
                aria-label="Search sarees"
              >
                <Search className="w-5 h-5" />
              </button>
              <Link
                href={loggedIn ? '/account' : '/login'}
                className="text-burgundy-700 hover:text-heading transition-colors p-2"
                aria-label={loggedIn ? 'My account' : 'Login'}
                title={loggedIn ? 'My account & orders' : 'Login with WhatsApp'}
              >
                <User className={`w-5 h-5 ${loggedIn ? 'fill-burgundy-100' : ''}`} />
              </Link>
              <Link href="/wishlist" className="relative text-burgundy-700 hover:text-heading transition-colors p-2" aria-label="Wishlist">
                <Heart className="w-5 h-5" />
                {wishCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-burgundy-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                    {wishCount}
                  </span>
                )}
              </Link>
              <Link href="/cart" className="relative text-burgundy-700 hover:text-heading transition-colors p-2">
                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                  <ShoppingCart className="w-5 h-5" />
                </motion.div>
                <AnimatePresence>
                  {cartCount !== undefined && cartCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-softgold-600 text-white text-xs rounded-full flex items-center justify-center font-medium"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>

              {/* Mobile menu button */}
              <motion.button
                onClick={() => setIsOpen(!isOpen)}
                className="lg:hidden text-burgundy-700 p-2"
                whileTap={{ scale: 0.9 }}
              >
                <AnimatePresence mode="wait">
                  {isOpen ? (
                    <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                      <X className="w-6 h-6" />
                    </motion.div>
                  ) : (
                    <motion.div key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                      <Menu className="w-6 h-6" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {searchOpen && (
            <motion.form
              onSubmit={submitSearch}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-beige-200 bg-white overflow-hidden"
            >
              <div className="container mx-auto px-4 lg:px-8 py-3 flex gap-2">
                <input
                  autoFocus
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search by name, colour, fabric or code…"
                  className="flex-1 border border-beige-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-heading"
                />
                <button type="submit" className="bg-heading text-white rounded-full px-5 py-2 text-sm">
                  Search
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-80 max-w-[85vw] bg-white shadow-2xl z-40 lg:hidden"
            >
              <div className="p-6 pt-20">
                <div className="space-y-1">
                  {[
                    { href: '/', label: 'Home' },
                    { href: loggedIn ? '/account' : '/login', label: loggedIn ? 'My Account & Orders' : 'Login' },
                    { href: '/wishlist', label: 'Wishlist' },
                    { href: '/track-order', label: 'Track Order' },
                    { href: '/about', label: 'About Us' },
                    { href: '/contact', label: 'Contact Us' },
                  ].map((link, i) => (
                    <motion.div
                      key={link.href}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.05 }}
                    >
                      <Link
                        href={link.href}
                        className="block py-3 px-4 text-burgundy-900 hover:bg-beige-50 rounded-lg font-medium text-lg transition-colors"
                        onClick={() => setIsOpen(false)}
                      >
                        {link.label}
                      </Link>
                    </motion.div>
                  ))}

                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 }}
                    className="py-3 px-4"
                  >
                    <p className="text-xs uppercase tracking-widest text-burgundy-600 font-medium mb-2">Collections</p>
                    <div className="space-y-1 pl-2">
                      {categories.map((cat, i) => (
                        <motion.div
                          key={cat.slug}
                          initial={{ opacity: 0, x: 15 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2 + i * 0.05 }}
                        >
                          <Link
                            href={`/collections/${cat.slug}`}
                            className="block py-2 px-3 text-burgundy-700 hover:bg-beige-50 rounded-lg transition-colors"
                            onClick={() => setIsOpen(false)}
                          >
                            {cat.label}
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.45 }}
                  >
                    <Link
                      href="/cart"
                      className="block py-3 px-4 text-burgundy-900 hover:bg-beige-50 rounded-lg font-medium text-lg transition-colors"
                      onClick={() => setIsOpen(false)}
                    >
                      Cart {cartCount !== undefined && cartCount > 0 && `(${cartCount})`}
                    </Link>
                  </motion.div>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-8 pt-6 border-t border-beige-200"
                >
                  <Link
                    href="/collections/all"
                    className="block w-full text-center bg-heading text-white py-3 rounded-full hover:bg-burgundy-800 transition font-medium"
                    onClick={() => setIsOpen(false)}
                  >
                    Shop Now
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
