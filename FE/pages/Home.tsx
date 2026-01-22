import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { ArrowRight, Star, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { Rarity } from '../types';
import { ProductCard } from '../components/ProductCard';

export const Home = () => {
  const { setView, products, siteConfig } = useStore();
  const [currentSlide, setCurrentSlide] = useState(0);

  const featuredProducts = products.slice(0, 4);

  useEffect(() => {
    const banners = Array.isArray(siteConfig.bannerImages) ? siteConfig.bannerImages : [];
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [siteConfig.bannerImages]);

  const nextSlide = () => {
    const len = Array.isArray(siteConfig.bannerImages) ? siteConfig.bannerImages.length : 0;
    if (len === 0) return;
    setCurrentSlide(prev => (prev + 1) % len);
  };
  const prevSlide = () => {
    const len = Array.isArray(siteConfig.bannerImages) ? siteConfig.bannerImages.length : 0;
    if (len === 0) return;
    setCurrentSlide(prev => (prev - 1 + len) % len);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Section */}
      <div className="relative bg-brand-50 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="relative z-10 pb-8 bg-brand-50 sm:pb-16 md:pb-20 lg:max-w-2xl lg:w-full lg:pb-28 xl:pb-32">
            <main className="mt-10 mx-auto max-w-7xl px-4 sm:mt-12 sm:px-6 md:mt-16 lg:mt-20 lg:px-8 xl:mt-28">
              <div className="sm:text-center lg:text-left">
                <h1 className="text-4xl tracking-tight font-extrabold text-slate-900 sm:text-5xl md:text-6xl animate-slide-up" style={{ animationDelay: '0ms' }}>
                  <span className="block xl:inline">{siteConfig.heroTitle}</span>
                </h1>
                <p className="mt-3 text-base text-slate-500 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0 animate-slide-up" style={{ animationDelay: '150ms' }}>
                  {siteConfig.heroSubtitle}
                </p>
                <div className="mt-5 sm:mt-8 sm:flex sm:justify-center lg:justify-start animate-slide-up" style={{ animationDelay: '300ms' }}>
                  <div className="rounded-md shadow hover-lift">
                    <button
                      onClick={() => setView('SHOP')}
                      className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-brand-600 hover:bg-brand-700 md:py-4 md:text-lg transition-all active:scale-95"
                    >
                      Mua Ngay
                    </button>
                  </div>
                  <div className="mt-3 sm:mt-0 sm:ml-3 hover-lift">
                    <button
                      onClick={() => setView('BLIND_BAG')}
                      className="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-brand-700 bg-brand-100 hover:bg-brand-200 md:py-4 md:text-lg transition-all active:scale-95"
                    >
                      Thử Túi Mù <Sparkles className="ml-2 w-5 h-5 animate-pulse" />
                    </button>
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>
        <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2 overflow-hidden relative group">
          {(Array.isArray(siteConfig.bannerImages) ? siteConfig.bannerImages : []).map((img, idx) => (
            <img
              key={idx}
              className={`h-56 w-full object-cover sm:h-72 md:h-96 lg:w-full lg:h-full absolute inset-0 transition-opacity duration-1000 ${currentSlide === idx ? 'opacity-100' : 'opacity-0'}`}
              src={img}
              alt={`Banner ${idx + 1}`}
            />
          ))}
          {Array.isArray(siteConfig.bannerImages) && siteConfig.bannerImages.length > 1 && (
            <>
              <button onClick={prevSlide} className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/30 backdrop-blur-md p-2 rounded-full hover:bg-white/50 text-white transition-all opacity-0 group-hover:opacity-100">
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button onClick={nextSlide} className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/30 backdrop-blur-md p-2 rounded-full hover:bg-white/50 text-white transition-all opacity-0 group-hover:opacity-100">
                <ChevronRight className="w-6 h-6" />
              </button>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
                {siteConfig.bannerImages.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    className={`w-2 h-2 rounded-full transition-all ${currentSlide === idx ? 'bg-white w-6' : 'bg-white/50'}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Trending Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex justify-between items-end mb-8 animate-slide-up" style={{ animationDelay: '100ms' }}>
          <h2 className="text-3xl font-bold text-slate-900">Xu Hướng Hiện Nay</h2>
          <button onClick={() => setView('SHOP')} className="text-brand-600 hover:text-brand-700 font-medium flex items-center group transition-colors">
            Xem Tất Cả <ArrowRight className="ml-1 w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {featuredProducts.map((product, idx) => (
            <ProductCard
              key={product.id}
              product={product}
              animationDelay={`${150 + (idx * 50)}ms`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};