import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ShieldCheck, Truck, MapPin, CheckCircle, Package, Loader2, ArrowLeft, Zap } from 'lucide-react';
import { Address } from '../types';

export const WarehouseCheckout = () => {
    const { pendingShipment, clearPendingShipment, confirmShipment, currentUser, addresses, setProfileActiveTab, setView, siteConfig } = useStore();
    const [isProcessing, setIsProcessing] = useState(false);
    const [success, setSuccess] = useState(false);
    const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
        addresses.find(a => a.isDefault)?.id || addresses[0]?.id || null
    );

    const selectedAddress = addresses.find(a => a.id === selectedAddressId);

    const [shippingMethod, setShippingMethod] = useState<'STANDARD' | 'EXPRESS'>('STANDARD');

    // Calculate Fee
    const { warehouseStandardFee, warehouseExpressFee, warehouseFreeShippingThreshold } = siteConfig.shippingConfig;
    const STANDARD_FEE = warehouseStandardFee;
    const EXPRESS_FEE = warehouseExpressFee;
    const isFreeStandard = pendingShipment.length >= warehouseFreeShippingThreshold;

    let shippingFee = 0;
    if (shippingMethod === 'STANDARD') {
        shippingFee = isFreeStandard ? 0 : STANDARD_FEE;
    } else {
        // Express always costs extra, but we give a discount if they qualify for free standard
        shippingFee = isFreeStandard ? (EXPRESS_FEE - STANDARD_FEE) : EXPRESS_FEE;
    }

    const handleConfirm = () => {
        if (!selectedAddress) {
            alert('Vui lòng chọn địa chỉ giao hàng');
            return;
        }

        setIsProcessing(true);

        // Simulate API call
        setTimeout(() => {
            const result = confirmShipment(selectedAddress, shippingMethod, shippingFee);
            if (result) {
                setSuccess(true);
            } else {
                alert('Có lỗi xảy ra. Vui lòng thử lại.');
            }
            setIsProcessing(false);
        }, 1500);
    };

    if (pendingShipment.length === 0 && !success) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-16 text-center animate-fade-in">
                <h2 className="text-2xl font-bold text-slate-900">Không có yêu cầu vận chuyển nào</h2>
                <button
                    onClick={() => setView('WAREHOUSE')}
                    className="mt-4 text-brand-600 hover:underline"
                >
                    Quay lại Kho Hàng
                </button>
            </div>
        );
    }

    if (success) {
        return (
            <div className="max-w-md mx-auto py-16 px-4 text-center animate-pop">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
                <h2 className="text-3xl font-black text-slate-900 mb-2">Yêu Cầu Thành Công!</h2>
                <p className="text-slate-500 mb-8">
                    Các vật phẩm đang được đóng gói và sẽ sớm được giao đến bạn.
                </p>
                <button
                    onClick={() => {
                        setSuccess(false);
                        setProfileActiveTab('ORDERS');
                        setView('PROFILE');
                    }}
                    className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold shadow-lg hover:bg-slate-800 transition-all"
                >
                    Xem Đơn Hàng Của Tôi
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto px-4 py-8 animate-fade-in relative">
            <button
                onClick={clearPendingShipment}
                className="absolute top-8 left-4 p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
            >
                <ArrowLeft className="w-6 h-6" />
            </button>

            <h1 className="text-3xl font-black text-center text-slate-900 mb-2">Xác Nhận Vận Chuyển</h1>
            <p className="text-center text-slate-500 mb-10">Kiểm tra thông tin giao hàng cho các vật phẩm từ Kho Ảo</p>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Left Column: Items & Shipping Method */}
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <h2 className="font-bold text-slate-900 mb-4 flex items-center">
                            <Package className="w-5 h-5 mr-2 text-brand-600" />
                            Vật Phẩm ({pendingShipment.length})
                        </h2>
                        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                            {pendingShipment.map(item => (
                                <div key={item.id} className="flex items-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                                    <img src={item.product.image} alt={item.product.name} className="w-14 h-14 rounded-lg object-cover" />
                                    <div className="ml-3 flex-1">
                                        <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{item.product.name}</h3>
                                        <p className="text-xs text-slate-500">{item.product.brand}</p>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">Đã Thanh Toán</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Shipping Method */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <h2 className="font-bold text-slate-900 mb-4 flex items-center">
                            <Truck className="w-5 h-5 mr-2 text-brand-600" />
                            Phương Thức Vận Chuyển
                        </h2>
                        <div className="space-y-3">
                            <div
                                onClick={() => setShippingMethod('STANDARD')}
                                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex justify-between items-center ${shippingMethod === 'STANDARD'
                                    ? 'border-brand-500 bg-brand-50/50 shadow-sm'
                                    : 'border-slate-200 hover:border-brand-300 hover:bg-slate-50'
                                    }`}
                            >
                                <div className="flex items-center">
                                    <div className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${shippingMethod === 'STANDARD' ? 'border-brand-600' : 'border-slate-300'
                                        }`}>
                                        {shippingMethod === 'STANDARD' && <div className="w-2.5 h-2.5 bg-brand-600 rounded-full" />}
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900 text-sm">Giao Hàng Tiêu Chuẩn</p>
                                        <p className="text-xs text-slate-500">3-5 ngày làm việc</p>
                                    </div>
                                </div>
                                <span className={`text-sm font-bold ${isFreeStandard ? 'text-emerald-600' : 'text-slate-900'}`}>
                                    {isFreeStandard ? 'Miễn Phí' : `${STANDARD_FEE.toLocaleString()} đ`}
                                </span>
                            </div>

                            <div
                                onClick={() => setShippingMethod('EXPRESS')}
                                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex justify-between items-center ${shippingMethod === 'EXPRESS'
                                    ? 'border-brand-500 bg-brand-50/50 shadow-sm'
                                    : 'border-slate-200 hover:border-brand-300 hover:bg-slate-50'
                                    }`}
                            >
                                <div className="flex items-center">
                                    <div className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${shippingMethod === 'EXPRESS' ? 'border-brand-600' : 'border-slate-300'
                                        }`}>
                                        {shippingMethod === 'EXPRESS' && <div className="w-2.5 h-2.5 bg-brand-600 rounded-full" />}
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900 text-sm flex items-center">
                                            <Zap className="w-3 h-3 mr-1 text-yellow-500 fill-yellow-500" />
                                            Giao Hàng Hoả Tốc
                                        </p>
                                        <p className="text-xs text-slate-500">1-2 ngày làm việc</p>
                                    </div>
                                </div>
                                <span className="text-sm font-bold text-slate-900">
                                    {isFreeStandard
                                        ? `${(EXPRESS_FEE - STANDARD_FEE).toLocaleString()} đ`
                                        : `${EXPRESS_FEE.toLocaleString()} đ`
                                    }
                                </span>
                            </div>
                        </div>
                        {pendingShipment.length < warehouseFreeShippingThreshold && (
                            <p className="text-[10px] text-brand-600 italic mt-3">*Miễn phí vận chuyển tiêu chuẩn khi giao từ {warehouseFreeShippingThreshold} vật phẩm trở lên</p>
                        )}
                    </div>
                </div>

                {/* Right Column: Address & Summary */}
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <h2 className="font-bold text-slate-900 mb-4 flex items-center">
                            <MapPin className="w-5 h-5 mr-2 text-brand-600" />
                            Địa Chỉ Giao Hàng
                        </h2>

                        {addresses.length === 0 ? (
                            <div className="text-center py-6 bg-yellow-50 rounded-xl border border-yellow-100">
                                <p className="text-sm text-yellow-700 mb-3">Bạn chưa có địa chỉ nào.</p>
                                <button
                                    onClick={() => {
                                        setProfileActiveTab('ADDRESSES');
                                        setView('PROFILE');
                                    }}
                                    className="text-sm font-bold text-brand-600 hover:underline"
                                >
                                    + Thêm Địa Chỉ Mới
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {addresses.map(addr => (
                                    <div
                                        key={addr.id}
                                        onClick={() => setSelectedAddressId(addr.id)}
                                        className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${selectedAddressId === addr.id
                                            ? 'border-brand-500 bg-brand-50/50 shadow-sm'
                                            : 'border-slate-200 hover:border-brand-300 hover:bg-slate-50'
                                            }`}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1">
                                                <p className="font-bold text-slate-900 text-sm">{addr.label}</p>
                                                <p className="text-xs text-slate-500 mt-1">{addr.recipientName} | {addr.phone}</p>
                                                <p className="text-xs text-slate-600 mt-1">{addr.street}, {addr.city}</p>
                                            </div>
                                            {selectedAddressId === addr.id && <CheckCircle className="w-5 h-5 text-brand-600 flex-shrink-0 ml-2" />}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-slate-500 text-sm">Phí Vận Chuyển</span>
                            <span className={`font-bold ${shippingFee === 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
                                {shippingFee === 0 ? 'MIỄN PHÍ' : `${shippingFee.toLocaleString()} đ`}
                            </span>
                        </div>

                        <div className="h-px bg-slate-200 my-4"></div>

                        <div className="flex justify-between items-center mb-6">
                            <span className="text-lg font-black text-slate-900">Tổng Cộng</span>
                            <span className="text-xl font-black text-brand-600">{shippingFee.toLocaleString()} đ</span>
                        </div>

                        <button
                            onClick={handleConfirm}
                            disabled={isProcessing || !selectedAddress}
                            className="w-full py-4 bg-brand-600 text-white rounded-xl font-bold shadow-lg hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95 flex items-center justify-center"
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                                    Đang Xử Lý...
                                </>
                            ) : (
                                <>
                                    <Truck className="w-5 h-5 mr-2" />
                                    Xác Nhận Giao Hàng
                                </>
                            )}
                        </button>

                        <p className="text-center text-[10px] text-slate-400 mt-4 flex items-center justify-center">
                            <ShieldCheck className="w-3 h-3 mr-1" />
                            Thanh toán vận chuyển khi nhận hàng (COD)
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
