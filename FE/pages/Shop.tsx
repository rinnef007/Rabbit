import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCategory, SkinType } from '../types';
import { Filter, Star, Eye, X, ShoppingBag, Droplet, Plus, Heart } from 'lucide-react';

// Skeleton Component for loading state
const ProductSkeleton = () => (
  <div className="bg-white rounded-lg shadow-sm border border-slate-100 overflow-hidden">
    <div className="aspect-w-1 aspect-h-1 w-full h-64 bg-slate-200 animate-shimmer bg-gradient-to-r from-slate-200 via-white/50 to-slate-200 bg-[length:1000px_100%]"></div>
    <div className="p-4 space-y-3">
      <div className="h-3 bg-slate-200 rounded w-1/3 animate-pulse"></div>
      <div className="h-5 bg-slate-200 rounded w-3/4 animate-pulse"></div>
      <div className="flex gap-1">
        <div className="h-3 bg-slate-200 rounded w-4 animate-pulse"></div>
        <div className="h-3 bg-slate-200 rounded w-4 animate-pulse"></div>
        <div className="h-3 bg-slate-200 rounded w-4 animate-pulse"></div>
      </div>
      <div className="flex justify-between items-center pt-2">
        <div className="h-6 bg-slate-200 rounded w-1/3 animate-pulse"></div>
        <div className="h-8 bg-slate-200 rounded w-1/4 animate-pulse"></div>
      </div>
    </div>
  </div>
);

export const Shop = () => {
  const { products, setView, setSelectedProductId, searchQuery, setSearchQuery, addToCart, wishlist, toggleWishlist, currentUser, showToast } = useStore();
  const [filters, setFilters] = useState({
    category: 'ALL',
    skinType: 'ALL',
    minPrice: 0,
    maxPrice: 5000000,
  });
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<typeof products[0] | null>(null);

  // Loading State
  const [isLoading, setIsLoading] = useState(false);

  // Simulate network request when filters change
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 600); // 600ms fake loading delay
    return () => clearTimeout(timer);
  }, [filters, searchQuery]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.brand.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = filters.category === 'ALL' || p.category === filters.category;
      const matchSkin = filters.skinType === 'ALL' || p.skinType.includes(filters.skinType as SkinType) || p.skinType.includes(SkinType.ALL);
      const matchPrice = p.price >= filters.minPrice && p.price <= filters.maxPrice;

      return matchSearch && matchCategory && matchSkin && matchPrice;
    });
  }, [products, filters, searchQuery]);

  const handleQuickView = (e: React.MouseEvent, product: typeof products[0]) => {
    e.stopPropagation();
    setQuickViewProduct(product);
  };

  const handleAddToCart = (e: React.MouseEvent, product: typeof products[0]) => {
    e.stopPropagation();
    if (!currentUser) {
      showToast('Vui lòng đăng nhập để thêm vào giỏ hàng', 'INFO');
      setView('LOGIN');
      return;
    }
    addToCart(product);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row gap-8">

        {/* Filters Sidebar */}
        <div className={`md:w-64 flex-shrink-0 ${showFiltersMobile ? 'block' : 'hidden md:block'}`}>
          <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-100 sticky top-24">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
              <Filter className="w-5 h-5 mr-2" /> Bộ Lọc
            </h3>

            {/* Search */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Tìm kiếm</label>
              <input
                type="text"
                placeholder="Thương hiệu hoặc sản phẩm..."
                className="w-full border-gray-300 rounded-md shadow-sm focus:ring-brand-500 focus:border-brand-500 sm:text-sm p-2 border transition-shadow focus:shadow-md"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Category */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Danh Muc</label>
              <select
                className="w-full border-gray-300 rounded-md shadow-sm p-2 border transition-shadow focus:shadow-md cursor-pointer"
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value as any })}
              >
                <option value="ALL">Tất cả danh mục</option>
                {Object.values(ProductCategory).map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Skin Type */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Loại Da</label>
              <div className="space-y-2">
                <label className="flex items-center cursor-pointer group">
                  <input type="radio" name="skinType" checked={filters.skinType === 'ALL'} onChange={() => setFilters({ ...filters, skinType: 'ALL' })} className="text-brand-600 focus:ring-brand-500 cursor-pointer" />
                  <span className="ml-2 text-sm text-slate-600 group-hover:text-brand-600 transition-colors">All</span>
                </label>
                {Object.values(SkinType).filter(t => t !== SkinType.ALL).map(t => (
                  <label key={t} className="flex items-center cursor-pointer group">
                    <input type="radio" name="skinType" checked={filters.skinType === t} onChange={() => setFilters({ ...filters, skinType: t })} className="text-brand-600 focus:ring-brand-500 cursor-pointer" />
                    <span className="ml-2 text-sm text-slate-600 group-hover:text-brand-600 transition-colors">{t}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Giá Tối Đa</label>
              <input
                type="range"
                min="0"
                max="5000000"
                step="100000"
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
                value={filters.maxPrice}
                onChange={(e) => setFilters({ ...filters, maxPrice: Number(e.target.value) })}
              />
              <div className="text-sm text-slate-500 mt-2 text-right">
                {filters.maxPrice.toLocaleString()} đ
              </div>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1">
          <div className="md:hidden mb-4">
            <button
              onClick={() => setShowFiltersMobile(!showFiltersMobile)}
              className="w-full bg-white border border-gray-300 text-slate-700 py-2 px-4 rounded-md font-medium"
            >
              {showFiltersMobile ? 'Ẩn Bộ Lọc' : 'Hiện Bộ Lọc'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {isLoading ? (
              // Render Skeletons during loading
              [...Array(6)].map((_, i) => <ProductSkeleton key={i} />)
            ) : filteredProducts.length > 0 ? (
              filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-lg shadow-sm cursor-pointer border border-transparent hover:border-brand-100 group flex flex-col hover-lift animate-slide-up"
                  onClick={() => {
                    setSelectedProductId(product.id);
                    setView('PRODUCT_DETAIL');
                  }}
                >
                  <div className="aspect-w-1 aspect-h-1 w-full overflow-hidden rounded-t-lg bg-gray-100 h-64 relative">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover object-center group-hover:scale-110 transition-transform duration-700"
                    />
                    {product.stock < 10 && (
                      <div className="absolute bottom-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded shadow-sm animate-pulse">
                        Sắp Cháy Hàng
                      </div>
                    )}

                    {/* Wishlist Button */}
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
                      className="absolute top-2 left-2 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-md hover:bg-red-50 transition-all z-10 hover:scale-110 active:scale-95"
                      title={wishlist.includes(product.id) ? "Xóa khỏi Yêu Thích" : "Thêm vào Yêu Thích"}
                    >
                      <Heart className={`w-5 h-5 transition-colors ${wishlist.includes(product.id) ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
                    </button>

                    {/* Quick View Button Overlay */}
                    <button
                      onClick={(e) => handleQuickView(e, product)}
                      className="absolute top-2 right-2 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-brand-50 hover:text-brand-600 transform translate-y-2 group-hover:translate-y-0 hover:scale-110"
                      title="Xem Nhanh"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <p className="text-sm text-brand-500 font-medium mb-1">{product.brand}</p>
                    <h3 className="text-lg font-semibold text-slate-900 mb-1 truncate group-hover:text-brand-600 transition-colors" title={product.name}>{product.name}</h3>
                    <div className="flex items-center mb-4">
                      <div className="flex text-yellow-400 text-sm">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`w-3 h-3 ${i < Math.round(product.rating) ? 'fill-current' : 'text-gray-300'}`} />
                        ))}
                      </div>
                      <span className="text-xs text-slate-400 ml-2">({product.reviews})</span>
                    </div>

                    <div className="mt-auto flex items-center justify-between">
                      <span className="text-lg font-bold text-slate-900">{product.price.toLocaleString()} đ</span>
                      <button
                        className="bg-brand-600 text-white hover:bg-brand-700 text-sm font-bold py-2 px-3 rounded-lg shadow-sm flex items-center transition-colors hover:shadow-brand-200 hover:shadow-lg active:scale-95"
                        onClick={(e) => handleAddToCart(e, product)}
                      >
                        <Plus className="w-4 h-4 mr-1" /> Thêm
                      </button>
                    </div>
                  </div>
                </div>
              ))) : (
              <div className="col-span-full text-center py-12 text-slate-500 animate-fade-in">
                <div className="bg-slate-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                  <Filter className="w-10 h-10 text-slate-300" />
                </div>
                <p>Không tìm thấy sản phẩm nào phù hợp với tiêu chí của bạn.</p>
                <button onClick={() => { setSearchQuery(''); setFilters({ ...filters, category: 'ALL', skinType: 'ALL', minPrice: 0 }); }} className="mt-4 text-brand-600 hover:underline">Xóa tất cả bộ lọc</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-pop"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setQuickViewProduct(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 z-10 p-1 bg-white rounded-full transition-transform hover:scale-110"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2">
              {/* Product Image */}
              <div className="bg-slate-100 h-64 md:h-full min-h-[400px]">
                <img
                  src={quickViewProduct.image}
                  alt={quickViewProduct.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Product Details */}
              <div className="p-8 flex flex-col justify-center">
                <p className="text-brand-600 font-bold text-sm uppercase tracking-wider mb-2">{quickViewProduct.brand}</p>
                <h2 className="text-3xl font-bold text-slate-900 mb-2">{quickViewProduct.name}</h2>

                <div className="flex items-center mb-4">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-4 h-4 ${i < Math.round(quickViewProduct.rating) ? 'fill-current' : 'text-gray-300'}`} />
                    ))}
                  </div>
                  <span className="text-sm text-slate-500 ml-2">({quickViewProduct.reviews} đánh giá)</span>
                </div>

                <div className="text-2xl font-bold text-slate-900 mb-6">
                  {quickViewProduct.price.toLocaleString()} đ
                </div>

                <p className="text-slate-600 mb-6 line-clamp-4">
                  {quickViewProduct.description}
                </p>

                <div className="flex flex-wrap gap-2 mb-8">
                  {quickViewProduct.skinType.map((type) => (
                    <span key={type} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                      <Droplet className="w-3 h-3 mr-1" /> {type}
                    </span>
                  ))}
                </div>

                <div className="flex space-x-4 mt-auto">
                  <button
                    onClick={() => toggleWishlist(quickViewProduct.id)}
                    className={`p-3 rounded-xl border flex items-center justify-center transition-all shadow-sm active:scale-95 ${wishlist.includes(quickViewProduct.id)
                      ? 'border-red-200 bg-red-50 text-red-500'
                      : 'border-slate-300 text-slate-400 hover:bg-slate-50 hover:border-slate-400'
                      }`}
                    title="Thêm vào Yêu Thích"
                  >
                    <Heart className={`w-6 h-6 ${wishlist.includes(quickViewProduct.id) ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    onClick={(e) => handleAddToCart(e, quickViewProduct)}
                    className="flex-1 bg-brand-600 text-white font-bold py-3 rounded-xl hover:bg-brand-700 transition-all shadow-lg shadow-brand-100 flex items-center justify-center hover:shadow-xl active:scale-95"
                  >
                    <ShoppingBag className="w-5 h-5 mr-2" /> Thêm vào Giỏ
                  </button>
                  <button
                    onClick={() => {
                      setSelectedProductId(quickViewProduct.id);
                      setView('PRODUCT_DETAIL');
                      setQuickViewProduct(null);
                    }}
                    className="px-6 py-3 border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Chi tiết đầy đủ
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};