import React from 'react';
import { useStore } from '../context/StoreContext';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';

export const ShoppingBagDrawer = () => {
  const {
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    cart,
    removeFromCart,
    updateCartItemQuantity,
    setView
  } = useStore();

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const shippingThreshold = 500000;
  const remainingForFreeShipping = Math.max(0, shippingThreshold - subtotal);
  const progressPercent = Math.min(100, (subtotal / shippingThreshold) * 100);

  if (!isCartDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] overflow-hidden">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartDrawerOpen(false)}
      />

      <div className="absolute inset-y-0 right-0 max-w-md w-full flex">
        <div className="w-full bg-white shadow-2xl flex flex-col h-full transform transition-transform duration-300 ease-in-out animate-pop origin-right">

          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white z-10">
            <h2 className="text-lg font-bold text-slate-900 flex items-center">
              <ShoppingBag className="w-5 h-5 mr-2 text-brand-600" />
              Giỏ Hàng ({cart.reduce((acc, i) => acc + i.quantity, 0)})
            </h2>
            <button
              onClick={() => setIsCartDrawerOpen(false)}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center">
                  <ShoppingBag className="w-10 h-10 text-slate-300" />
                </div>
                <p className="text-slate-500 font-medium">Giỏ hàng của bạn đang trống</p>
                <button
                  onClick={() => { setIsCartDrawerOpen(false); setView('SHOP'); }}
                  className="text-brand-600 font-bold hover:underline"
                >
                  Bắt Đầu Mua Sắm
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Free Shipping Progress */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-slate-700">
                      {remainingForFreeShipping > 0
                        ? `Thêm ${(remainingForFreeShipping).toLocaleString()} đ để được Miễn Phí Vận Chuyển`
                        : "Bạn đã được Miễn Phí Vận Chuyển!"}
                    </span>
                    <span className="font-bold text-brand-600">{Math.round(progressPercent)}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* Items */}
                {cart.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="w-20 h-20 flex-shrink-0 border border-slate-200 rounded-lg overflow-hidden">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 line-clamp-1">{item.name}</h3>
                        <p className="text-xs text-slate-500">{item.brand}</p>
                      </div>
                      <div className="flex items-end justify-between">
                        <p className="font-semibold text-brand-600">{item.price.toLocaleString()} đ</p>

                        <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                          <button
                            onClick={() => updateCartItemQuantity(item.id, item.quantity - 1)}
                            className="p-1 hover:bg-slate-100 text-slate-500"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-bold text-slate-700 min-w-[20px] text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateCartItemQuantity(item.id, item.quantity + 1)}
                            className="p-1 hover:bg-slate-100 text-slate-500"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-slate-300 hover:text-red-500 self-start p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {cart.length > 0 && (
            <div className="border-t border-gray-100 p-6 bg-slate-50">
              <div className="flex justify-between items-center mb-4">
                <span className="text-slate-600">Tạm tính</span>
                <span className="text-xl font-bold text-slate-900">{subtotal.toLocaleString()} đ</span>
              </div>
              <div className="space-y-3">
                <button
                  onClick={() => { setIsCartDrawerOpen(false); setView('CART'); }}
                  className="w-full bg-slate-900 text-white font-bold py-3.5 rounded-xl hover:bg-slate-800 transition-colors shadow-lg flex items-center justify-center"
                >
                  Thanh Toán Ngay <ArrowRight className="w-4 h-4 ml-2" />
                </button>
                <button
                  onClick={() => { setIsCartDrawerOpen(false); setView('CART'); }}
                  className="w-full bg-white border border-slate-200 text-slate-700 font-bold py-3.5 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Xem Giỏ Hàng
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};