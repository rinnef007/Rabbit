import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Trash2, CreditCard, Plus, Minus, X, Loader2, ShieldCheck, CheckCircle, Lock, Truck, Zap } from 'lucide-react';

interface ShippingMethod {
  id: string;
  name: string;
  cost: number;
  time: string;
  description: string;
  freeThreshold?: number;
}

export const Cart = () => {
  const { cart, removeFromCart, updateCartItemQuantity, clearCart, setView, placeOrder, currentUser, setProfileActiveTab, addresses, siteConfig } = useStore();

  // Get shipping config
  const { cartStandardFee, cartExpressFee, freeShippingThreshold } = siteConfig.shippingConfig;

  const SHIPPING_METHODS: ShippingMethod[] = [
    {
      id: 'standard',
      name: 'Giao Hàng Tiêu Chuẩn',
      cost: cartStandardFee,
      time: '3-5 ngày làm việc',
      description: 'Giao hàng tin cậy cho nhu cầu hàng ngày.',
      freeThreshold: freeShippingThreshold
    },
    {
      id: 'express',
      name: 'Giao Hàng Hỏa Tốc',
      cost: cartExpressFee,
      time: '1-2 ngày làm việc',
      description: 'Xử lý ưu tiên và gửi hàng nhanh hơn.',
    }
  ];

  // Selection State
  const [selectedShippingId, setSelectedShippingId] = useState<string>('standard');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');

  // Auto-select default address on load
  React.useEffect(() => {
    if (addresses && addresses.length > 0 && !selectedAddressId) {
      const defaultAddr = addresses.find(a => a.isDefault);
      if (defaultAddr) setSelectedAddressId(defaultAddr.id);
      else setSelectedAddressId(addresses[0].id);
    }
  }, [addresses]);

  // Checkout Animation State
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(0); // 0: Idle, 1: Verifying, 2: Payment, 3: Success

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const selectedMethod = SHIPPING_METHODS.find(m => m.id === selectedShippingId) || SHIPPING_METHODS[0];

  const shippingCost = (selectedMethod.freeThreshold && subtotal >= selectedMethod.freeThreshold)
    ? 0
    : selectedMethod.cost;

  const total = subtotal + shippingCost;

  const handleCheckout = () => {
    if (!currentUser) {
      alert('Vui lòng đăng nhập để thanh toán.');
      setView('LOGIN');
      return;
    }

    if (!addresses || addresses.length === 0) {
      alert('Vui lòng cập nhật địa chỉ giao hàng trong hồ sơ để tiếp tục.');
      // Optionally redirect to profile
      setProfileActiveTab('ADDRESSES');
      setView('PROFILE');
      return;
    }

    if (!selectedAddressId) {
      alert('Vui lòng chọn địa chỉ giao hàng.');
      return;
    }

    // Start Automation Sequence
    setIsCheckingOut(true);
    setCheckoutStep(1);

    // Step 1: Verifying Stock/User (1.5s)
    setTimeout(() => {
      setCheckoutStep(2);

      // Step 2: Processing Payment (2s)
      setTimeout(async () => {
        const selectedAddress = addresses.find(a => a.id === selectedAddressId);
        const success = await placeOrder(total, selectedAddress);
        if (success) {
          setCheckoutStep(3);
          // Step 3: Success & Redirect (1.5s)
          setTimeout(() => {
            setIsCheckingOut(false);
            setView('PROFILE');
          }, 1500);
        } else {
          alert('Thanh toán thất bại. Vui lòng thử lại.');
          setIsCheckingOut(false);
          setCheckoutStep(0);
        }
      }, 2000);
    }, 1500);
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center animate-fade-in">
        <h2 className="text-2xl font-bold text-slate-900">Giỏ hàng của bạn đang trống</h2>
        <button
          onClick={() => setView('SHOP')}
          className="mt-6 text-brand-600 font-medium hover:underline"
        >
          Tiếp Tục Mua Sắm
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">

      {/* Checkout Automation Overlay */}
      {isCheckingOut && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center animate-pop border border-brand-100">
            <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-6 relative">
              {checkoutStep < 3 ? (
                <div key="processing-icon" className="relative w-full h-full flex items-center justify-center">
                  <div className="absolute inset-0 border-4 border-brand-100 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-brand-600 rounded-full border-t-transparent animate-spin"></div>
                  {checkoutStep === 1 && <span key="icon-step1"><ShieldCheck className="w-6 h-6 text-brand-600 animate-pulse" /></span>}
                  {checkoutStep === 2 && <span key="icon-step2"><CreditCard className="w-6 h-6 text-brand-600 animate-pulse" /></span>}
                </div>
              ) : (
                <span key="icon-success"><CheckCircle className="w-10 h-10 text-green-500 animate-pop" /></span>
              )}
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {checkoutStep === 1 && <span key="title-step1">Đang Xác Minh Bảo Mật...</span>}
              {checkoutStep === 2 && <span key="title-step2">Đang Xử Lý Thanh Toán...</span>}
              {checkoutStep === 3 && <span key="title-step3">Thanh Toán Thành Công!</span>}
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              {checkoutStep === 1 && <span key="desc-step1">Đang thiết lập kết nối an toàn...</span>}
              {checkoutStep === 2 && <span key="desc-step2">Vui lòng không đóng cửa sổ này.</span>}
              {checkoutStep === 3 && <span key="desc-step3">Đang chuyển hướng đến đơn hàng...</span>}
            </p>

            {/* Progress Bar */}
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 transition-all duration-500 ease-out"
                style={{ width: `${(checkoutStep / 3) * 100}%` }}
              />
            </div>
            <div className="mt-4 flex items-center justify-center text-xs text-slate-400">
              <Lock className="w-3 h-3 mr-1" /> Được Mã Hóa SSL 256-bit
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Thanh Toán</h1>
        <button
          onClick={clearCart}
          disabled={isCheckingOut}
          className="text-sm text-red-600 hover:text-red-700 font-medium flex items-center disabled:opacity-50"
        >
          <X className="w-4 h-4 mr-1" /> Xóa Giỏ Hàng
        </button>
      </div>

      <div className="lg:grid lg:grid-cols-12 lg:gap-x-12 lg:items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Cart Items Section */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Xem Lại Sản Phẩm</h2>
            {cart.map((item, index) => (
              <div key={item.id} className="flex p-4 border border-gray-200 rounded-xl bg-white shadow-sm animate-slide-up" style={{ animationDelay: `${index * 50}ms` }}>
                <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200">
                  <img src={item.image} alt={item.name} className="h-full w-full object-cover object-center" />
                </div>

                <div className="ml-4 flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex justify-between text-base font-medium text-gray-900">
                      <h3>{item.name}</h3>
                      <p className="ml-4">{item.price.toLocaleString()} đ</p>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">{item.brand}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center border border-gray-300 rounded-lg">
                      <button
                        onClick={() => updateCartItemQuantity(item.id, item.quantity - 1)}
                        className="p-1 hover:bg-gray-100 text-gray-600"
                        disabled={isCheckingOut}
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-3 py-1 text-sm font-semibold text-gray-900 min-w-[30px] text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateCartItemQuantity(item.id, item.quantity + 1)}
                        className="p-1 hover:bg-gray-100 text-gray-600"
                        disabled={isCheckingOut}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      disabled={isCheckingOut}
                      className="font-medium text-red-500 hover:text-red-700 flex items-center text-sm disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4 mr-1" /> Xóa
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </section>


          {/* Shipping Method Section */}
          <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm animate-slide-up" style={{ animationDelay: '150ms' }}>
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
              <Truck className="w-5 h-5 mr-2 text-brand-600" /> Chọn Phương Thức Vận Chuyển
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SHIPPING_METHODS.map((method) => {
                const isSelected = selectedShippingId === method.id;
                const isFree = method.freeThreshold && subtotal >= method.freeThreshold;

                return (
                  <button
                    key={method.id}
                    onClick={() => setSelectedShippingId(method.id)}
                    className={`text-left p-4 rounded-xl border-2 transition-all group ${isSelected
                      ? 'border-brand-600 bg-brand-50/30'
                      : 'border-slate-100 hover:border-brand-200 bg-white'
                      }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className={`p-2 rounded-lg ${isSelected ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                        {method.id === 'standard' ? <Truck className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSelected ? 'border-brand-600' : 'border-slate-300'}`}>
                        {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-brand-600"></div>}
                      </div>
                    </div>
                    <h3 className={`font-bold text-sm ${isSelected ? 'text-brand-700' : 'text-slate-900'}`}>{method.name}</h3>
                    <p className="text-xs text-slate-500 mb-2">{method.time}</p>
                    <div className="flex items-center justify-between mt-auto">
                      <span className={`text-sm font-bold ${isFree ? 'text-green-600' : 'text-slate-900'}`}>
                        {isFree ? 'MIỄN PHÍ' : `${method.cost.toLocaleString()} đ`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Order Summary Column */}
        <div className="mt-16 rounded-xl bg-gray-50 px-4 py-6 sm:p-6 lg:col-span-5 lg:mt-0 lg:p-8 border border-gray-200 animate-slide-up sticky top-24" style={{ animationDelay: '200ms' }}>

          {/* Address Section */}
          <div className="mb-6 pb-6 border-b border-gray-200">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center justify-between">
              <span className="flex items-center"><Truck className="w-5 h-5 mr-2 text-brand-600" /> Địa Chỉ Giao Hàng</span>
              <button
                onClick={() => { setProfileActiveTab('ADDRESSES'); setView('PROFILE'); }}
                className="text-xs text-brand-600 hover:text-brand-700 font-medium"
              >
                Quản lý địa chỉ
              </button>
            </h2>

            {addresses && addresses.length > 0 ? (
              <div className="space-y-3">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${selectedAddressId === addr.id ? 'border-brand-600 bg-white shadow-sm ring-1 ring-brand-100' : 'border-transparent hover:bg-white hover:border-slate-200'}`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-slate-900 text-sm">{addr.recipientName}</span>
                          <span className="text-slate-500 text-xs">|</span>
                          <span className="text-slate-600 text-sm">{addr.phone}</span>
                          {addr.isDefault && <span className="bg-brand-100 text-brand-700 text-[10px] px-2 py-0.5 rounded-full font-bold">Mặc định</span>}
                        </div>
                        <p className="text-xs text-slate-600">{addr.street}, {addr.city}</p>
                      </div>
                      {selectedAddressId === addr.id && <CheckCircle className="w-4 h-4 text-brand-600" />}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 bg-white rounded-lg border border-dashed border-slate-300">
                <p className="text-xs text-slate-500 mb-2">Bạn chưa có địa chỉ giao hàng.</p>
                <button
                  onClick={() => { setProfileActiveTab('ADDRESSES'); setView('PROFILE'); }}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-medium hover:bg-slate-50 text-slate-700"
                >
                  Thêm địa chỉ mới
                </button>
              </div>
            )}
          </div>

          <h2 className="text-lg font-bold text-gray-900">Tóm Tắt Đơn Hàng</h2>
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">Tạm Tính</p>
              <p className="text-sm font-medium text-gray-900">{subtotal.toLocaleString()} đ</p>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Phí Vận Chuyển</p>
                <p className="text-[10px] text-slate-400 font-medium italic">{selectedMethod.name}</p>
              </div>
              <p className={`text-sm font-medium ${shippingCost === 0 ? 'text-green-600' : 'text-gray-900'}`}>
                {shippingCost === 0 ? 'Miễn Phí' : `${shippingCost.toLocaleString()} đ`}
              </p>
            </div>

            {selectedMethod.id === 'standard' && subtotal < 500000 && (
              <div className="text-xs text-brand-600 bg-brand-50 p-2 rounded border border-brand-100 flex items-center">
                <Plus className="w-3 h-3 mr-1" />
                Thêm {(500000 - subtotal).toLocaleString()} đ nữa để được Miễn Phí Vận Chuyển!
              </div>
            )}
          </div>

          <div className="mt-8">
            {(!addresses || addresses.length === 0) && (
              <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-400 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <ShieldCheck className="h-5 w-5 text-yellow-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-700">
                      Bạn chưa có địa chỉ giao hàng. <br />
                      <button onClick={() => {
                        setProfileActiveTab('ADDRESSES');
                        setView('PROFILE');
                      }} className="font-medium underline hover:text-yellow-600">
                        Cập nhật ngay
                      </button>
                      {' '}để tiến hành thanh toán.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between text-base font-medium text-slate-900 mb-4">
              <p>Tổng Cộng</p>
              <p className="text-xl text-brand-600 font-bold">{total.toLocaleString()} đ</p>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isCheckingOut || (!addresses || addresses.length === 0)}
              className="w-full flex items-center justify-center rounded-md border border-transparent bg-brand-600 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
            >
              {isCheckingOut ? (
                <span key="checkout-loading" className="flex items-center">
                  <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                  Đang Xử Lý...
                </span>
              ) : (
                <span key="checkout-idle" className="flex items-center">
                  <CreditCard className="-ml-1 mr-2 h-5 w-5" />
                  Xác Nhận Thanh Toán
                </span>
              )}
            </button>
            <p className="text-xs text-center text-gray-400 mt-4 flex items-center justify-center">
              <Lock className="w-3 h-3 mr-1" /> Giao Dịch Được Mã Hóa An Toàn
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};