'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { ArrowRight, Sparkles, Shield, Truck, Heart, Star, X, Flame } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import OfferSpotlight from '@/components/OfferSpotlight';
import ProductCard from '@/components/ProductCard';
import type { ShopProduct } from '@/lib/cartClient';
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  ScaleIn,
  TextReveal,
  FloatingElement,
  GradientOrb,
  MagneticButton,
  AnimatedDivider,
  HoverCard,
  Parallax,
} from '@/components/animations';

interface TrendingProduct {
  _id: string;
  name: string;
  category: string;
  price: number;
  mrp?: number;
  imageUrl: string;
  images?: string[];
}

export default function Home() {
  const [cartCount, setCartCount] = useState(0);
  const [trending, setTrending] = useState<TrendingProduct[]>([]);

  useEffect(() => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    setCartCount(cart.length);
  }, []);

  useEffect(() => {
    fetch('/api/products/recommendations?limit=8')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setTrending(data.data);
      })
      .catch(() => setTrending([]));
  }, []);

  return (
    <main className="min-h-screen overflow-hidden">
      <Navbar cartCount={cartCount} />

      {/* ═══════════════ HERO SECTION ═══════════════ */}
      <section className="relative pt-16 lg:pt-20 min-h-screen flex items-center overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0 bg-gradient-to-br from-beige-50 via-ivory-50 to-pastel-peach" />
        <GradientOrb className="w-[500px] h-[500px] top-10 right-0" color="softgold" />
        <GradientOrb className="w-[400px] h-[400px] bottom-10 left-0" color="purple" />
        <GradientOrb className="w-[300px] h-[300px] top-1/2 left-1/3" color="peach" />

        {/* Floating decorative elements */}
        <FloatingElement className="absolute top-32 right-20 hidden lg:block" duration={4} distance={15}>
          <div className="w-16 h-16 rounded-full bg-softgold-200/40 backdrop-blur-sm" />
        </FloatingElement>
        <FloatingElement className="absolute bottom-40 left-16 hidden lg:block" duration={5} distance={12}>
          <div className="w-10 h-10 rounded-full bg-pastel-lavender/40 backdrop-blur-sm" />
        </FloatingElement>
        <FloatingElement className="absolute top-1/3 left-10 hidden lg:block" duration={3.5} distance={8}>
          <Star className="w-6 h-6 text-softgold-400/40" />
        </FloatingElement>

        <div className="container mx-auto px-4 lg:px-8 py-20 relative">
          <div className="max-w-4xl mx-auto text-center">
            {/* Badge */}
            <FadeIn delay={0.2}>
              <motion.div
                className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm border border-softgold-300 rounded-full px-5 py-2 mb-8"
                whileHover={{ scale: 1.05, boxShadow: '0 4px 20px rgba(196,152,86,0.2)' }}
              >
                <motion.div
                  animate={{ rotate: [0, 15, -15, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  <Sparkles className="w-4 h-4 text-softgold-600" />
                </motion.div>
                <span className="text-sm text-burgundy-700 font-medium">Premium Sarees, Honest Prices</span>
              </motion.div>
            </FadeIn>

            {/* Main heading with text reveal */}
            <div className="mb-6">
              <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl xl:text-8xl text-heading leading-[1.1]">
                <TextReveal text="Grace you" delay={0.4} />
                <br />
                <motion.span
                  className="text-shimmer inline-block"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.8, delay: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
                >
                  can feel.
                </motion.span>
              </h1>
            </div>

            <FadeIn delay={1}>
              <p className="text-lg md:text-xl text-burgundy-700 mb-10 max-w-2xl mx-auto leading-relaxed">
                Premium-feel sarees, thoughtfully crafted for everyday elegance
                and festive grace. Directly from manufacturers to your wardrobe.
              </p>
            </FadeIn>

            {/* CTA Buttons */}
            <FadeIn delay={1.2}>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <MagneticButton>
                  <Link
                    href="/collections/all"
                    className="group inline-flex items-center justify-center gap-2 bg-heading text-white px-8 py-4 rounded-full hover:bg-burgundy-800 transition-all text-lg font-medium shadow-lg hover:shadow-xl"
                  >
                    Explore Collection
                    <motion.span
                      className="inline-block"
                      animate={{ x: [0, 4, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <ArrowRight className="w-5 h-5" />
                    </motion.span>
                  </Link>
                </MagneticButton>
                <MagneticButton>
                  <a
                    href="https://chat.whatsapp.com/LYFAfcpUmMt3vgTB7ScTIZ"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 border-2 border-heading text-heading px-8 py-4 rounded-full hover:bg-heading hover:text-white transition-all text-lg font-medium"
                  >
                    Shop on WhatsApp
                  </a>
                </MagneticButton>
              </div>
            </FadeIn>

            {/* Trust indicators */}
            <StaggerContainer className="mt-16 flex flex-wrap items-center justify-center gap-8" staggerDelay={0.15}>
              {[
                { icon: <Truck className="w-4 h-4 text-softgold-600" />, text: 'Free Shipping Pan-India' },
                { icon: <Shield className="w-4 h-4 text-softgold-600" />, text: 'Quality Guaranteed' },
                { icon: <Heart className="w-4 h-4 text-softgold-600" />, text: 'Handpicked with Care' },
              ].map((item, i) => (
                <StaggerItem key={i}>
                  <div className="flex items-center gap-2 text-sm text-burgundy-600">
                    {item.icon}
                    <span>{item.text}</span>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-6 h-10 rounded-full border-2 border-burgundy-400/40 flex items-start justify-center p-1.5">
            <motion.div
              className="w-1.5 h-1.5 rounded-full bg-burgundy-400/60"
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
        </motion.div>
      </section>

      {/* ═══════════════ BRAND STORY ═══════════════ */}
      <section id="about" className="py-24 bg-white relative overflow-hidden">
        <Parallax speed={-0.15} className="absolute top-0 left-0 w-64 h-64 bg-beige-100 rounded-full -translate-x-1/2 -translate-y-1/2" />
        <Parallax speed={0.1} className="absolute bottom-0 right-0 w-48 h-48 bg-softgold-50 rounded-full translate-x-1/2 translate-y-1/2" />

        <div className="container mx-auto px-4 lg:px-8 max-w-5xl relative">
          <FadeIn className="text-center mb-12">
            <p className="text-sm uppercase tracking-[0.3em] text-softgold-600 font-medium mb-4">Our Story</p>
            <h2 className="font-serif text-4xl md:text-5xl text-heading mb-4">
              Crafted with Purpose
            </h2>
            <AnimatedDivider className="w-20 mx-auto" />
          </FadeIn>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <FadeIn direction="left" delay={0.1}>
                <p className="text-lg text-burgundy-700 leading-relaxed">
                  GracyFashions was founded with the belief that sarees should feel as graceful as they look.
                  We focus on comfort, durability, and honest pricing — bringing you premium-quality sarees
                  directly from manufacturers.
                </p>
              </FadeIn>
              <FadeIn direction="left" delay={0.2}>
                <p className="text-lg text-burgundy-700 leading-relaxed">
                  Every piece is chosen with care, ensuring you feel confident and comfortable,
                  whether it&apos;s a busy workday or a special celebration.
                </p>
              </FadeIn>
              <FadeIn direction="left" delay={0.3}>
                <MagneticButton>
                  <Link
                    href="/collections/all"
                    className="inline-flex items-center gap-2 text-heading font-medium hover:gap-3 transition-all"
                  >
                    Discover our collection
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </MagneticButton>
              </FadeIn>
            </div>

            <StaggerContainer className="grid grid-cols-2 gap-4" staggerDelay={0.12}>
              {[
                { value: '100%', label: 'Quality Assured', bg: 'bg-beige-50' },
                { value: 'Direct', label: 'From Manufacturers', bg: 'bg-softgold-50' },
                { value: 'Pan', label: 'India Shipping', bg: 'bg-softgold-50' },
                { value: 'Honest', label: 'Fair Pricing', bg: 'bg-beige-50' },
              ].map((stat, i) => (
                <StaggerItem key={i}>
                  <HoverCard>
                    <div className={`${stat.bg} rounded-2xl p-6 text-center`}>
                      <p className="font-serif text-4xl text-heading mb-1">{stat.value}</p>
                      <p className="text-sm text-burgundy-600">{stat.label}</p>
                    </div>
                  </HoverCard>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </div>
      </section>

      {/* ═══════════════ COLLECTIONS ═══════════════ */}
      <section className="py-24 bg-beige-50 relative">
        <div className="container mx-auto px-4 lg:px-8">
          <FadeIn className="text-center mb-16">
            <p className="text-sm uppercase tracking-[0.3em] text-softgold-600 font-medium mb-4">Shop by Category</p>
            <h2 className="font-serif text-4xl md:text-5xl text-heading">
              Our Collections
            </h2>
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8" staggerDelay={0.1}>
            {[
              { name: 'Linen Sarees', desc: 'Breathable everyday grace with natural texture', slug: 'linen', gradient: 'from-amber-50 to-orange-50', accent: 'text-amber-800' },
              { name: 'Cotton Sarees', desc: 'Soft, light, all-day comfort for every occasion', slug: 'cotton', gradient: 'from-emerald-50 to-teal-50', accent: 'text-emerald-800' },
              { name: 'Jamdani', desc: 'Heritage elegance with intricate weave patterns', slug: 'jamdani', gradient: 'from-violet-50 to-purple-50', accent: 'text-violet-800' },
              { name: 'Mysore Crepe', desc: 'Festive sophistication with luxurious drape', slug: 'mysore-crepe', gradient: 'from-rose-50 to-pink-50', accent: 'text-rose-800' },
              { name: 'View All Sarees', desc: 'Explore our complete curated collection', slug: 'all', gradient: 'from-softgold-50 to-beige-100', accent: 'text-heading' },
            ].map((category) => (
              <StaggerItem key={category.slug}>
                <Link href={`/collections/${category.slug}`}>
                  <motion.div
                    className={`relative bg-gradient-to-br ${category.gradient} rounded-2xl overflow-hidden cursor-pointer ${
                      category.slug === 'all' ? 'md:col-span-2 lg:col-span-1' : ''
                    }`}
                    whileHover={{ y: -6, boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  >
                    <div className="p-8 lg:p-10 min-h-[240px] flex flex-col justify-between">
                      <div>
                        <h3 className={`font-serif text-2xl lg:text-3xl ${category.accent} mb-3`}>
                          {category.name}
                        </h3>
                        <p className="text-burgundy-600 text-sm leading-relaxed max-w-xs">
                          {category.desc}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 mt-6 text-heading font-medium text-sm">
                        <span>Explore</span>
                        <motion.span
                          initial={{ x: 0 }}
                          whileHover={{ x: 4 }}
                        >
                          <ArrowRight className="w-4 h-4" />
                        </motion.span>
                      </div>
                    </div>

                    {/* Animated decorative circle */}
                    <motion.div
                      className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full bg-white/30"
                      whileHover={{ scale: 1.3 }}
                      transition={{ duration: 0.5 }}
                    />
                  </motion.div>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <OfferSpotlight />

      {/* ═══════════════ TRENDING NOW ═══════════════ */}
      {trending.length > 0 && (
        <section className="py-24 bg-white">
          <div className="container mx-auto px-4 lg:px-8">
            <FadeIn className="text-center mb-16">
              <p className="text-sm uppercase tracking-[0.3em] text-softgold-600 font-medium mb-4 flex items-center justify-center gap-2">
                <Flame className="w-4 h-4" /> Trending Now
              </p>
              <h2 className="font-serif text-4xl md:text-5xl text-heading">
                Loved by Our Customers
              </h2>
            </FadeIn>

            <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6" staggerDelay={0.08}>
              {trending.slice(0, 8).map((product) => (
                <StaggerItem key={product._id}>
                  <ProductCard
                    product={product as unknown as ShopProduct}
                    onAdded={() => setCartCount(JSON.parse(localStorage.getItem('cart') || '[]').length)}
                  />
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      )}

      {/* ═══════════════ WHY GRACY FASHIONS ═══════════════ */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4 lg:px-8">
          <FadeIn className="text-center mb-16">
            <p className="text-sm uppercase tracking-[0.3em] text-softgold-600 font-medium mb-4">Why Choose Us</p>
            <h2 className="font-serif text-4xl md:text-5xl text-heading">
              The GracyFashions Promise
            </h2>
          </FadeIn>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8" staggerDelay={0.12}>
            {[
              { icon: <Heart className="w-6 h-6" />, title: 'Graceful Comfort', desc: 'Fabrics that feel as good as they look, handpicked for softness and drape' },
              { icon: <Shield className="w-6 h-6" />, title: 'Premium Quality', desc: 'Quality without the markup — honest pricing on every piece' },
              { icon: <Sparkles className="w-6 h-6" />, title: 'Direct Sourcing', desc: 'No middlemen, just great sarees straight from trusted manufacturers' },
              { icon: <Truck className="w-6 h-6" />, title: 'Free Shipping', desc: 'Complimentary delivery across India with careful packaging' },
            ].map((feature, idx) => (
              <StaggerItem key={idx}>
                <HoverCard>
                  <div className="text-center p-8 rounded-2xl bg-beige-50/50 hover:bg-beige-50 transition-colors group h-full">
                    <motion.div
                      className="w-14 h-14 bg-softgold-100 rounded-xl mx-auto mb-5 flex items-center justify-center text-softgold-600 group-hover:bg-softgold-200 transition-colors"
                      whileHover={{ rotate: [0, -10, 10, 0] }}
                      transition={{ duration: 0.5 }}
                    >
                      {feature.icon}
                    </motion.div>
                    <h3 className="font-serif text-xl text-heading mb-3">{feature.title}</h3>
                    <p className="text-burgundy-600 text-sm leading-relaxed">{feature.desc}</p>
                  </div>
                </HoverCard>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══════════════ CTA BANNER ═══════════════ */}
      <section className="py-20 bg-heading relative overflow-hidden">
        <GradientOrb className="w-[400px] h-[400px] top-0 left-1/4" color="softgold" />
        <GradientOrb className="w-[300px] h-[300px] bottom-0 right-1/4" color="softgold" />

        <div className="container mx-auto px-4 lg:px-8 text-center relative">
          <FadeIn>
            <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl text-white mb-6">
              Find Your Perfect Saree
            </h2>
          </FadeIn>
          <FadeIn delay={0.2}>
            <p className="text-beige-200 text-lg mb-10 max-w-2xl mx-auto">
              Browse our curated collection of premium sarees. Each piece tells a story of
              craftsmanship, comfort, and timeless elegance.
            </p>
          </FadeIn>
          <ScaleIn delay={0.4}>
            <MagneticButton>
              <Link
                href="/collections/all"
                className="group inline-flex items-center gap-2 bg-heading text-white px-10 py-4 rounded-full hover:bg-burgundy-800 transition-all text-lg font-medium shadow-lg"
              >
                Shop Now
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <ArrowRight className="w-5 h-5" />
                </motion.span>
              </Link>
            </MagneticButton>
          </ScaleIn>
        </div>
      </section>

      {/* ═══════════════ CONTACT ═══════════════ */}
      <section id="contact" className="py-24 bg-gradient-to-br from-beige-50 to-ivory-50 relative overflow-hidden">
        <Parallax speed={0.1} className="absolute top-10 right-10 w-40 h-40 bg-softgold-100/50 rounded-full blur-2xl" />

        <div className="container mx-auto px-4 lg:px-8 text-center max-w-3xl relative">
          <FadeIn>
            <p className="text-sm uppercase tracking-[0.3em] text-softgold-600 font-medium mb-4">Reach Out</p>
            <h2 className="font-serif text-4xl md:text-5xl text-heading mb-6">
              Get in Touch
            </h2>
            <p className="text-lg text-burgundy-700 mb-10">
              Have questions? Want to feel the fabric before you buy? We&apos;re just a message away.
            </p>
          </FadeIn>

          <StaggerContainer className="flex gap-4 justify-center flex-wrap" staggerDelay={0.1}>
            {[
              { href: 'https://chat.whatsapp.com/LYFAfcpUmMt3vgTB7ScTIZ', text: 'WhatsApp Us', bg: 'bg-green-600 hover:bg-green-700', external: true },
              { href: 'https://www.instagram.com/gracyfashions88/', text: 'Instagram', bg: 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600', external: true },
              { href: 'mailto:contact@gracyfashions.com', text: 'Email Us', bg: 'border-2 border-heading text-heading hover:bg-heading hover:text-white bg-transparent', external: false },
            ].map((btn, i) => (
              <StaggerItem key={i}>
                <MagneticButton>
                  <a
                    href={btn.href}
                    target={btn.external ? '_blank' : undefined}
                    rel={btn.external ? 'noopener noreferrer' : undefined}
                    className={`inline-flex items-center gap-2 ${btn.bg} ${btn.bg.includes('border') ? '' : 'text-white'} px-8 py-4 rounded-full transition text-lg font-medium`}
                  >
                    {btn.text}
                  </a>
                </MagneticButton>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <Footer />
    </main>
  );
}
