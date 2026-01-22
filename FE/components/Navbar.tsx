import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ShoppingBag, Search, User as UserIcon, Package, Box, Menu, X, LogOut, LayoutDashboard } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { PageLoader } from './PageLoader';

export const Navbar = () => {
  const { cart, warehouse, setView, searchQuery, setSearchQuery, products, setSelectedProductId, currentUser, logout, isAdmin, setIsCartDrawerOpen, navigateToProduct } = useStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const handleLogout = () => {
    setShowLogoutConfirm(false);
    setIsLoggingOut(true);
    setTimeout(() => {
      logout();
      setIsLoggingOut(false);
    }, 1500);
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const warehouseCount = warehouse.length;

  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchOpen]);

  // Handle keyboard shortcuts for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSearchOpen) {
        handleCloseSearch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen]);

  // Click outside to close user menu
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [userMenuRef]);

  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      const results = products.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.brand.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5);
      setSuggestions(results);
    } else {
      setSuggestions([]);
    }
  }, [searchQuery, products]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setView('SHOP');
      setSuggestions([]);
      setIsSearchOpen(false);
    }
  };

  const handleSuggestionClick = (product: Product) => {
    navigateToProduct(product.id);
    setIsSearchOpen(false);
    setSearchQuery('');
    setSuggestions([]);
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
    setSuggestions([]);
    // Restore focus to the trigger button for accessibility
    setTimeout(() => {
      searchTriggerRef.current?.focus();
    }, 0);
  };

  const handleClearOrClose = () => {
    if (searchQuery.length > 0) {
      setSearchQuery('');
      setSuggestions([]);
      searchInputRef.current?.focus();
    } else {
      handleCloseSearch();
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-brand-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">

          {/* Logo */}
          <div className="flex-shrink-0 flex items-center cursor-pointer" onClick={() => setView('HOME')}>
            <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand-600 to-brand-400">
              Dừa
            </span>
          </div>

          {/* Desktop Menu */}
          <div className={`hidden md:flex space-x-8 ${isSearchOpen ? 'lg:flex' : ''}`}>
            {!isSearchOpen && (
              <>
                <button onClick={() => setView('HOME')} className="text-slate-600 hover:text-brand-600 font-medium transition-colors">Trang Chủ</button>
                <button onClick={() => setView('SHOP')} className="text-slate-600 hover:text-brand-600 font-medium transition-colors">Cửa Hàng</button>
                <button onClick={() => setView('BLIND_BAG')} className="flex items-center text-slate-600 hover:text-brand-600 font-medium transition-colors">
                  <Box className="w-4 h-4 mr-1" /> Túi Mù
                </button>
                <button onClick={() => setView('COLLECTION')} className="flex items-center text-slate-600 hover:text-brand-600 font-medium transition-colors">
                  <Box className="w-4 h-4 mr-1" /> Bộ Sưu Tập
                </button>
              </>
            )}
          </div>

          {/* Icons & Search */}
          <div className="flex items-center space-x-4">

            {/* Search Bar */}
            <div className="flex items-center">
              {isSearchOpen ? (
                <form onSubmit={handleSearchSubmit} className="relative flex items-center animate-pop origin-right">
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Tìm kiếm sản phẩm..."
                    className="pl-3 pr-8 py-1.5 border border-brand-300 rounded-full focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 text-sm w-48 sm:w-72 transition-all shadow-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') handleClearOrClose();
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleClearOrClose}
                    className="absolute right-2 text-slate-400 hover:text-brand-600 p-1 rounded-full hover:bg-slate-100 transition-all"
                    aria-label={searchQuery ? "Xóa tìm kiếm" : "Đóng tìm kiếm"}
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* Search Suggestions Dropdown */}
                  {suggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border border-brand-100 overflow-hidden z-50 animate-pop origin-top">
                      {suggestions.map((product) => (
                        <div
                          key={product.id}
                          onClick={() => handleSuggestionClick(product)}
                          className="flex items-center px-4 py-3 hover:bg-brand-50 cursor-pointer transition-colors border-b border-slate-50 last:border-0 group"
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-10 h-10 rounded-lg object-cover mr-3 border border-slate-100 shadow-sm"
                          />
                          <div className="flex-1 min-w-0 text-left">
                            <p className="text-sm font-bold text-slate-800 truncate group-hover:text-brand-700">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {product.brand}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </form>
              ) : (
                <button
                  ref={searchTriggerRef}
                  onClick={() => setIsSearchOpen(true)}
                  className="p-2 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-all active:scale-90"
                  aria-label="Mở tìm kiếm"
                >
                  <Search className="w-5 h-5" />
                </button>
              )}
            </div>

            <button
              onClick={() => setView('WAREHOUSE')}
              className="p-2 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-all relative active:scale-90"
              title="Kho Hàng Ảo"
            >
              <Package className="w-5 h-5" />
              {warehouseCount > 0 && (
                <span className="absolute top-1 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-blue-500 rounded-full shadow-sm ring-2 ring-white">
                  {warehouseCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsCartDrawerOpen(true)}
              className="p-2 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-all relative group active:scale-90"
            >
              <ShoppingBag className="w-5 h-5 group-hover:scale-110 transition-transform" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-brand-600 rounded-full shadow-sm ring-2 ring-white">
                  {cartCount}
                </span>
              )}
            </button>

            {/* User Dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => {
                  if (!currentUser) {
                    setView('LOGIN');
                  } else {
                    setIsUserMenuOpen(!isUserMenuOpen);
                  }
                }}
                className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-all hidden sm:flex items-center active:scale-90"
              >
                {currentUser ? (
                  <img src={currentUser.avatar} alt={currentUser.name} className="w-7 h-7 rounded-full border border-brand-200 shadow-sm" />
                ) : (
                  <div className="p-1"><UserIcon className="w-5 h-5" /></div>
                )}
              </button>

              {isUserMenuOpen && currentUser && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl py-2 border border-brand-100 z-50 animate-pop origin-top-right">
                  <div className="px-4 py-3 border-b border-slate-50 mb-1">
                    <p className="text-sm font-bold text-slate-900 truncate">{currentUser.name}</p>
                    <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                  </div>

                  {isAdmin && (
                    <button
                      onClick={() => { setView('ADMIN_DASHBOARD'); setIsUserMenuOpen(false); }}
                      className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-brand-50 flex items-center transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 mr-3 text-brand-500" /> Bảng Tin Admin
                    </button>
                  )}

                  <button
                    className="block w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-brand-50 flex items-center transition-colors"
                    onClick={() => { setView('PROFILE'); setIsUserMenuOpen(false); }}
                  >
                    <UserIcon className="w-4 h-4 mr-3 text-slate-400" /> Hồ Sơ Của Tôi
                  </button>

                  <button
                    onClick={() => { setShowLogoutConfirm(true); setIsUserMenuOpen(false); }}
                    className="block w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center transition-colors border-t border-slate-50 mt-1"
                  >
                    <LogOut className="w-4 h-4 mr-3" /> Đăng Xuất
                  </button>
                </div>
              )}
            </div>

            <button
              className="md:hidden p-2.5 text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors border border-slate-200"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-brand-100 animate-slide-up">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <button onClick={() => { setView('HOME'); setIsMobileMenuOpen(false) }} className="block w-full text-left px-3 py-3 text-slate-700 hover:bg-brand-50 rounded-lg font-bold transition-colors">Trang Chủ</button>
            <button onClick={() => { setView('SHOP'); setIsMobileMenuOpen(false) }} className="block w-full text-left px-3 py-3 text-slate-700 hover:bg-brand-50 rounded-lg font-bold transition-colors">Cửa Hàng</button>
            <button onClick={() => { setView('BLINDBAG'); setIsMobileMenuOpen(false) }} className="block w-full text-left px-3 py-3 text-slate-700 hover:bg-brand-50 rounded-lg font-bold transition-colors">
              Túi Mù
            </button>
            <button
              onClick={() => { setView('COLLECTION'); setIsMobileMenuOpen(false); }}
              className="block w-full text-left px-3 py-3 text-slate-700 hover:bg-brand-50 rounded-lg font-bold transition-colors"
            >
              Bộ Sưu Tập
            </button>
            <button onClick={() => { setIsCartDrawerOpen(true); setIsMobileMenuOpen(false) }} className="block w-full text-left px-3 py-3 text-slate-700 hover:bg-brand-50 rounded-lg font-bold transition-colors">Giỏ Hàng ({cartCount})</button>
            {currentUser ? (
              <>
                <div className="border-t border-slate-100 my-2 pt-2">
                  {isAdmin && (
                    <button onClick={() => { setView('ADMIN_DASHBOARD'); setIsMobileMenuOpen(false) }} className="block w-full text-left px-3 py-3 text-purple-600 hover:bg-purple-50 rounded-lg font-bold transition-colors flex items-center">
                      <LayoutDashboard className="w-4 h-4 mr-2" /> Bảng Tin Admin
                    </button>
                  )}
                  <button onClick={() => { setView('PROFILE'); setIsMobileMenuOpen(false) }} className="block w-full text-left px-3 py-3 text-slate-700 hover:bg-brand-50 rounded-lg font-bold transition-colors flex items-center">
                    <UserIcon className="w-4 h-4 mr-2" /> Hồ Sơ Của Tôi
                  </button>
                  <button onClick={() => { setShowLogoutConfirm(true); setIsMobileMenuOpen(false) }} className="block w-full text-left px-3 py-3 text-red-600 hover:bg-red-50 rounded-lg font-bold transition-colors flex items-center">
                    <LogOut className="w-4 h-4 mr-2" /> Đăng Xuất
                  </button>
                </div>
              </>
            ) : (
              <button onClick={() => { setView('LOGIN'); setIsMobileMenuOpen(false) }} className="block w-full text-left px-3 py-3 text-brand-600 hover:bg-brand-50 rounded-lg font-bold transition-colors">Đăng Nhập / Đăng Ký</button>
            )}
          </div>
        </div>
      )}
      {/* Logout Loading Overlay */}
      {isLoggingOut && createPortal(<PageLoader message="Đang đăng xuất..." />, document.body)}

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 transform scale-100 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <LogOut className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 text-center mb-2">Đăng Xuất?</h3>
            <p className="text-slate-500 text-center mb-6">
              Bạn có chắc chắn muốn đăng xuất khỏi tài khoản của mình không?
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors"
              >
                Hủy Bỏ
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white font-bold rounded-xl shadow-lg shadow-red-200 hover:bg-red-700 hover:-translate-y-0.5 transition-all"
              >
                Đăng Xuất
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </nav>
  );
};