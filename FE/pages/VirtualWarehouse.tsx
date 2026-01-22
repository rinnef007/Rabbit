import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Package, Truck, Info, Shield, Lock, Loader2, CheckCircle, Box } from 'lucide-react';

export const VirtualWarehouse = () => {
    const { warehouse, shipFromWarehouse, setView } = useStore();
    const [selectedItems, setSelectedItems] = useState<string[]>([]);

    // Automation State
    const [isShipping, setIsShipping] = useState(false);
    const [shippingStep, setShippingStep] = useState(0); // 0: Idle, 1: Checking, 2: Packing, 3: Labeling, 4: Done

    const toggleSelect = (id: string) => {
        if (selectedItems.includes(id)) {
            setSelectedItems(prev => prev.filter(i => i !== id));
        } else {
            setSelectedItems(prev => [...prev, id]);
        }
    };

    const handleShipSelected = () => {
        if (selectedItems.length === 0) return;

        // Start Automation Sequence
        setIsShipping(true);
        setShippingStep(1);

        // Simulation Steps
        setTimeout(() => setShippingStep(2), 1500); // Packing
        setTimeout(() => setShippingStep(3), 3000); // Labeling
        setTimeout(() => {
            setShippingStep(4);
            // Finalize
            setTimeout(() => {
                shipFromWarehouse(selectedItems);
                setSelectedItems([]);
                setIsShipping(false);

            }, 1000);
        }, 4500);
    };

    if (warehouse.length === 0) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-16 text-center animate-fade-in">
                <div className="mx-auto h-24 w-24 text-gray-300 mb-4 animate-bounce">
                    <Package className="w-full h-full" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Kho Hàng Của Bạn Đang Trống</h2>
                <p className="text-slate-500 mt-2">Hãy chiến thắng các Hộp Bí Ẩn để lưu trữ vật phẩm tại đây và tiết kiệm phí vận chuyển.</p>
                <button
                    onClick={() => setView('BLIND_BAG')}
                    className="mt-6 inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-brand-700 bg-brand-100 hover:bg-brand-200 transition-colors"
                >
                    Đến Hộp Bí Ẩn
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">

            {/* Automation Overlay */}
            {isShipping && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                    <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center animate-pop">
                        <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            {shippingStep < 4 ? <Loader2 className="w-8 h-8 text-brand-600 animate-spin" /> : <CheckCircle className="w-8 h-8 text-green-500 animate-pop" />}
                        </div>

                        <h3 className="text-xl font-bold text-slate-900 mb-2">
                            {shippingStep === 1 && "Đang Kiểm Tra Kho Hàng..."}
                            {shippingStep === 2 && "Đang Đóng Gói..."}
                            {shippingStep === 3 && "Đang Tạo Nhãn..."}
                            {shippingStep === 4 && "Đã Xuất Kho!"}
                        </h3>
                        <p className="text-sm text-slate-500 mb-6">Vui lòng chờ trong khi hệ thống tự động xử lý yêu cầu của bạn.</p>

                        {/* Progress Bar */}
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-brand-600 transition-all duration-1000 ease-linear"
                                style={{ width: `${(shippingStep / 4) * 100}%` }}
                            />
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Kho Hàng Ảo</h1>
                    <p className="text-slate-500 text-sm mt-1">Chọn các vật phẩm để gộp đơn vận chuyển.</p>
                </div>

                <button
                    onClick={handleShipSelected}
                    disabled={selectedItems.length === 0 || isShipping}
                    className={`mt-4 md:mt-0 px-6 py-2 rounded-lg font-bold shadow-md flex items-center transition-all ${selectedItems.length > 0 && !isShipping
                        ? 'bg-brand-600 text-white hover:bg-brand-700 hover:scale-105 active:scale-95'
                        : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                        }`}
                >
                    <Truck className="w-4 h-4 mr-2" /> Giao Hàng Đã Chọn ({selectedItems.length})
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
                    <div className="flex">
                        <div className="flex-shrink-0">
                            <Info className="h-5 w-5 text-blue-400" />
                        </div>
                        <div className="ml-3">
                            <p className="text-sm text-blue-700">
                                Mẹo: Tích lũy 5 vật phẩm trở lên để được miễn phí vận chuyển!
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-100 border-l-4 border-slate-400 p-4 rounded-r-lg">
                    <div className="flex">
                        <div className="flex-shrink-0">
                            <Lock className="h-5 w-5 text-slate-500" />
                        </div>
                        <div className="ml-3">
                            <p className="text-sm text-slate-600">
                                <strong>Chính sách:</strong> Các vật phẩm trong kho được bảo vệ và không thể xóa hoặc loại bỏ. Bạn phải vận chuyển chúng để nhận hàng.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {warehouse.map((item, index) => (
                    <div
                        key={item.id}
                        className={`relative bg-white rounded-lg shadow-sm border-2 transition-all cursor-pointer animate-slide-up hover-lift ${selectedItems.includes(item.id) ? 'border-brand-500 ring-2 ring-brand-200' : 'border-transparent hover:border-slate-200'}`}
                        style={{ animationDelay: `${index * 50}ms` }}
                        onClick={() => toggleSelect(item.id)}
                    >
                        <div className="flex items-center p-4">
                            <div className="relative h-20 w-20 flex-shrink-0">
                                <img src={item.product.image} alt={item.product.name} className="h-full w-full object-cover rounded-md" />
                                <div className="absolute -top-2 -left-2 bg-slate-900 text-white p-1 rounded-full shadow-md">
                                    <Box className="w-3 h-3" />
                                </div>
                            </div>

                            <div className="ml-4 flex-1">
                                <h3 className="text-sm font-bold text-slate-900">{item.product.name}</h3>
                                <p className="text-xs text-slate-500 mb-1">{item.product.brand}</p>
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                    Ngày trúng: {new Date(item.obtainedDate).toLocaleDateString()}
                                </span>
                            </div>
                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${selectedItems.includes(item.id) ? 'bg-brand-500 border-brand-500' : 'border-gray-300'}`}>
                                {selectedItems.includes(item.id) && <CheckCircle className="w-4 h-4 text-white animate-pop" />}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};