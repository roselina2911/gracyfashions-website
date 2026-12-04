'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Instagram, Mail, Phone, MapPin, Heart } from 'lucide-react';
import logo from '@/images/GracyFashions_Brand_Logo.png';
import { FadeIn, StaggerContainer, StaggerItem } from './animations';

export default function Footer() {
  return (
    <footer className="bg-gradient-to-b from-burgundy-900 to-burgundy-900/95 text-beige-100 relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-softgold-600/30 to-transparent" />

      {/* Main Footer */}
      <div className="container mx-auto px-4 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <FadeIn direction="up" delay={0.1}>
            <div className="lg:col-span-1">
              <div className="flex items-center gap-3 mb-4">
                <Image src={logo} alt="GracyFashions Logo" width={36} height={36} className="object-contain brightness-200" />
                <span className="font-serif text-2xl text-white">GracyFashions</span>
              </div>
              <p className="text-beige-300 text-sm leading-relaxed mb-6">
                Premium-feel sarees, thoughtfully crafted for everyday and festive grace.
                Quality without the markup, directly from manufacturers.
              </p>
              <div className="flex gap-3">
                {[
                  { href: 'https://www.instagram.com/gracyfashions88/', icon: <Instagram className="w-5 h-5" /> },
                  { href: 'mailto:contact@gracyfashions.com', icon: <Mail className="w-5 h-5" /> },
                ].map((social, i) => (
                  <motion.a
                    key={i}
                    href={social.href}
                    target={social.href.startsWith('http') ? '_blank' : undefined}
                    rel={social.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-softgold-600 transition-colors"
                    whileHover={{ scale: 1.1, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {social.icon}
                  </motion.a>
                ))}
              </div>
            </div>
          </FadeIn>

          {/* Quick Links */}
          <FadeIn direction="up" delay={0.2}>
            <div>
              <h3 className="font-serif text-lg text-white mb-4">Quick Links</h3>
              <ul className="space-y-3">
                {[
                  { href: '/', label: 'Home' },
                  { href: '/collections/all', label: 'All Collections' },
                  { href: '/cart', label: 'Shopping Cart' },
                  { href: '/track-order', label: 'Track Order' },
                  { href: '/about', label: 'About Us' },
                  { href: '/contact', label: 'Contact Us' },
                ].map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-beige-300 hover:text-white transition-colors text-sm inline-block hover:translate-x-1 transform duration-200">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </FadeIn>

          {/* Collections */}
          <FadeIn direction="up" delay={0.3}>
            <div>
              <h3 className="font-serif text-lg text-white mb-4">Collections</h3>
              <ul className="space-y-3">
                {[
                  { slug: 'linen', label: 'Linen Sarees' },
                  { slug: 'cotton', label: 'Cotton Sarees' },
                  { slug: 'jamdani', label: 'Jamdani Sarees' },
                  { slug: 'mysore-crepe', label: 'Mysore Crepe Sarees' },
                ].map((cat) => (
                  <li key={cat.slug}>
                    <Link href={`/collections/${cat.slug}`} className="text-beige-300 hover:text-white transition-colors text-sm inline-block hover:translate-x-1 transform duration-200">
                      {cat.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </FadeIn>

          {/* Contact */}
          <FadeIn direction="up" delay={0.4}>
            <div>
              <h3 className="font-serif text-lg text-white mb-4">Get in Touch</h3>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-softgold-400 flex-shrink-0 mt-0.5" />
                  <span className="text-beige-300 text-sm">Based in Bangalore, India<br />Shipping Pan-India</span>
                </li>
                <li className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-softgold-400 flex-shrink-0" />
                  <a href="mailto:contact@gracyfashions.com" className="text-beige-300 hover:text-white transition-colors text-sm">
                    contact@gracyfashions.com
                  </a>
                </li>
                <li>
                  <motion.a
                    href="https://chat.whatsapp.com/LYFAfcpUmMt3vgTB7ScTIZ"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-green-600 text-white px-5 py-2.5 rounded-full hover:bg-green-700 transition text-sm font-medium mt-2"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Phone className="w-4 h-4" />
                    WhatsApp Us
                  </motion.a>
                </li>
              </ul>
            </div>
          </FadeIn>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="container mx-auto px-4 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-beige-400 text-xs">
              &copy; {new Date().getFullYear()} GracyFashions. All rights reserved.
            </p>
            <nav className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
              {[
                { href: '/privacy-policy', label: 'Privacy Policy' },
                { href: '/terms', label: 'Terms & Conditions' },
                { href: '/refund-policy', label: 'Cancellation & Refunds' },
                { href: '/shipping-policy', label: 'Shipping Policy' },
              ].map((l) => (
                <Link key={l.href} href={l.href} className="text-beige-400 hover:text-white transition-colors">
                  {l.label}
                </Link>
              ))}
            </nav>
            <motion.div
              className="flex items-center gap-1 text-beige-400 text-xs"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
            >
              <span>Crafted with</span>
              <motion.span
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <Heart className="w-3 h-3 text-softgold-400 fill-softgold-400" />
              </motion.span>
              <span className="text-softgold-400">grace</span>
              <span>in Bangalore</span>
            </motion.div>
          </div>
        </div>
      </div>
    </footer>
  );
}
