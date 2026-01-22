import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { Package, Calendar, MapPin, CreditCard, Clock, CheckCircle, Truck, User, Plus, Trash2, Edit2, LogOut, Save, Shield, Heart, ShoppingBag, Eye, Camera, Loader2, AlertCircle, X, RefreshCw, Mail, Phone, Lock, Wallet } from 'lucide-react';
import { Address, PaymentMethod } from '../types';
import { PageLoader } from '../components/PageLoader';

type ProfileTab = 'ORDERS' | 'INFO' | 'ADDRESSES' | 'PAYMENTS' | 'WISHLIST';

export const Profile = () => {
    const {
        currentUser, orders, setView, logout, updateUserProfile,

        addresses, addAddress, updateAddress, deleteAddress,
        paymentMethods, addPaymentMethod, deletePaymentMethod,
        wishlist, products, toggleWishlist, addToCart, setSelectedProductId,
        profileActiveTab, showToast
    } = useStore();

    const [activeTab, setActiveTab] = useState<ProfileTab>(() => {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        if (tab && ['ORDERS', 'INFO', 'ADDRESSES', 'PAYMENTS', 'WISHLIST'].includes(tab)) {
            return tab as ProfileTab;
        }
        return profileActiveTab;
    });

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        params.set('tab', activeTab);
        window.history.replaceState(null, '', `?${params.toString()}`);
    }, [activeTab]);

    // Avatar Upload State
    const avatarFileInputRef = useRef<HTMLInputElement>(null);
    const [isAvatarProcessing, setIsAvatarProcessing] = useState(false);
    const [avatarError, setAvatarError] = useState<string | null>(null);

    // Info Form State
    const [infoForm, setInfoForm] = useState({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        password: '', // Only set if changing
    });

    // Address Form State
    const [showAddressForm, setShowAddressForm] = useState(false);
    const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
    const [addressForm, setAddressForm] = useState<Omit<Address, 'id' | 'userId'>>({
        label: 'Home',
        recipientName: currentUser?.name || '',
        phone: '',
        street: '',
        city: '',
        isDefault: false
    });

    // Payment Form State
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [paymentForm, setPaymentForm] = useState<Omit<PaymentMethod, 'id' | 'userId'>>({
        holderName: currentUser?.name || '',
        provider: 'Visa',
        last4: '',
        expiry: ''
    });

    // Logout Confirmation & Loading State
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    React.useEffect(() => {
        if (!currentUser) {
            setView('LOGIN');
        }
    }, [currentUser, setView]);

    if (!currentUser) return null;

    const myOrders = orders.filter(o => o.userId === currentUser.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const myAddresses = addresses.filter(a => a.userId === currentUser.id);
    const myPayments = paymentMethods.filter(p => p.userId === currentUser.id);
    const wishlistedProducts = products.filter(p => wishlist.includes(p.id));

    const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            // Validate file size (e.g. max 5MB before compression)
            if (file.size > 5 * 1024 * 1024) {
                setAvatarError('Kích thước ảnh quá lớn. Vui lòng chọn ảnh dưới 5MB.');
                return;
            }

            // Validate file type
            if (!file.type.startsWith('image/')) {
                setAvatarError('Vui lòng chọn định dạng ảnh hợp lệ (JPG, PNG).');
                return;
            }

            setIsAvatarProcessing(true);
            setAvatarError(null);

            try {
                const compressedBase64 = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        const img = new Image();
                        img.onload = () => {
                            const canvas = document.createElement('canvas');
                            let width = img.width;
                            let height = img.height;

                            // Max dimensions
                            const MAX_WIDTH = 500;
                            const MAX_HEIGHT = 500;

                            if (width > height) {
                                if (width > MAX_WIDTH) {
                                    height *= MAX_WIDTH / width;
                                    width = MAX_WIDTH;
                                }
                            } else {
                                if (height > MAX_HEIGHT) {
                                    width *= MAX_HEIGHT / height;
                                    height = MAX_HEIGHT;
                                }
                            }

                            canvas.width = width;
                            canvas.height = height;

                            const ctx = canvas.getContext('2d');
                            if (!ctx) {
                                reject(new Error('Could not get canvas context'));
                                return;
                            }

                            ctx.drawImage(img, 0, 0, width, height);

                            // Compress to JPEG with 0.7 quality
                            const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
                            resolve(dataUrl);
                        };
                        img.onerror = () => reject(new Error('Lỗi tải ảnh'));
                        img.src = e.target?.result as string;
                    };
                    reader.onerror = () => reject(new Error('Lỗi đọc file'));
                    reader.readAsDataURL(file);
                });

                // Send compressed image
                await updateUserProfile({ avatar: compressedBase64 });

                if (avatarFileInputRef.current) avatarFileInputRef.current.value = '';
            } catch (error) {
                setAvatarError('Tải ảnh lên thất bại. Vui lòng thử lại.');
            } finally {
                setIsAvatarProcessing(false);
            }
        }
    };

    const handleRemoveAvatar = () => {
        const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=random`;
        setIsAvatarProcessing(true);
        setTimeout(() => {
            updateUserProfile({ avatar: defaultAvatar });
            setIsAvatarProcessing(false);
        }, 500);
    };

    const handleUpdateInfo = (e: React.FormEvent) => {
        e.preventDefault();
        const updates: any = { name: infoForm.name, email: infoForm.email };
        if (infoForm.password) updates.password = infoForm.password;

        updateUserProfile(updates);
        showToast('Hồ sơ đã được cập nhật thành công!', 'SUCCESS');
    };

    const handleAddAddress = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingAddressId) {
                const updated = { ...addressForm, id: editingAddressId, userId: currentUser.id } as Address;
                await updateAddress(updated);
                setEditingAddressId(null);
                showToast('Cập nhật địa chỉ thành công!', 'SUCCESS');
            } else {
                await addAddress({ ...addressForm, userId: currentUser.id });
                showToast('Thêm địa chỉ mới thành công!', 'SUCCESS');
            }
            setShowAddressForm(false);
            setAddressForm({ label: 'Home', recipientName: currentUser.name, phone: '', street: '', city: '', isDefault: false });
        } catch (error) {
            showToast('Có lỗi xảy ra khi lưu địa chỉ. Vui lòng thử lại.', 'ERROR');
        }
    };

    const handleEditAddress = (addr: Address) => {
        setAddressForm({
            label: addr.label,
            recipientName: addr.recipientName,
            phone: addr.phone,
            street: addr.street,
            city: addr.city,
            isDefault: addr.isDefault || false
        });
        setEditingAddressId(addr.id);
        setShowAddressForm(true);
    };

    const handleCancelAddress = () => {
        setShowAddressForm(false);
        setEditingAddressId(null);
        setAddressForm({ label: 'Home', recipientName: currentUser.name, phone: '', street: '', city: '', isDefault: false });
    };

    const handleAddPayment = (e: React.FormEvent) => {
        e.preventDefault();
        // Basic validation
        if (paymentForm.last4.length !== 4) { alert('Chỉ nhập 4 chữ số cuối'); return; }

        addPaymentMethod({ ...paymentForm, userId: currentUser.id });
        setShowPaymentForm(false);
        setPaymentForm({ holderName: currentUser.name, provider: 'Visa', last4: '', expiry: '' });
    };

    const handleLogout = () => {
        setShowLogoutConfirm(false);
        setIsLoggingOut(true);
        // Simulate network delay for better UX
        setTimeout(() => {
            logout();
        }, 1500);
    };

    if (isLoggingOut) {
        return <PageLoader message="Đang đăng xuất..." />;
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Sidebar Navigation */}
                <div className="lg:col-span-1">
                    <div className="sticky top-24 space-y-6">

                        {/* User Profile Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 text-center transform hover:-translate-y-1 transition-transform duration-300">
                            {/* Avatar Section */}
                            <div className="relative inline-block group mb-4">
                                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg relative group ring-2 ring-slate-50">
                                    {isAvatarProcessing && (
                                        <div className="absolute inset-0 z-20 bg-black/40 flex items-center justify-center">
                                            <Loader2 className="w-6 h-6 text-white animate-spin" />
                                        </div>
                                    )}
                                    <img
                                        src={currentUser.avatar}
                                        alt={currentUser.name}
                                        className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 ${isAvatarProcessing ? 'blur-sm' : ''}`}
                                    />

                                    {/* Hover Overlay */}
                                    <button
                                        onClick={() => avatarFileInputRef.current?.click()}
                                        disabled={isAvatarProcessing}
                                        className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 text-white cursor-pointer disabled:cursor-not-allowed"
                                    >
                                        <Camera className="w-6 h-6 mb-1" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Đổi Ảnh</span>
                                    </button>
                                </div>

                                {/* Remove Avatar Button */}
                                <button
                                    onClick={handleRemoveAvatar}
                                    disabled={isAvatarProcessing}
                                    title="Đặt lại ảnh đại diện"
                                    className="absolute -bottom-1 -right-1 bg-white p-1.5 rounded-full shadow-md border border-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all active:scale-95 disabled:opacity-0"
                                >
                                    <RefreshCw className={`w-3.5 h-3.5 ${isAvatarProcessing ? 'animate-spin' : ''}`} />
                                </button>

                                <input
                                    ref={avatarFileInputRef}
                                    type="file"
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleAvatarUpload}
                                />
                            </div>

                            {avatarError && (
                                <div className="mb-4 p-2 bg-red-50 border border-red-100 rounded text-[10px] text-red-600 flex items-center animate-shake justify-center">
                                    <AlertCircle className="w-3 h-3 mr-1 flex-shrink-0" />
                                    {avatarError}
                                </div>
                            )}

                            <h2 className="text-xl font-bold text-slate-900 mb-1">{currentUser.name}</h2>
                            <p className="text-slate-500 text-sm mb-4 truncate px-4">{currentUser.email}</p>

                            {currentUser.role === 'ADMIN' && (
                                <div className="inline-flex items-center px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-bold ring-1 ring-purple-200">
                                    <Shield className="w-3 h-3 mr-1" /> Quản Trị Viên
                                </div>
                            )}
                        </div>

                        {/* Navigation Menu */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                            <div className="p-2 space-y-1">
                                <button
                                    onClick={() => setActiveTab('ORDERS')}
                                    className={`w-full text-left px-4 py-3.5 rounded-xl font-medium flex items-center transition-all duration-200 ${activeTab === 'ORDERS' ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100 translate-x-1' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                                >
                                    <div className={`p-2 rounded-lg mr-3 ${activeTab === 'ORDERS' ? 'bg-white text-brand-600' : 'bg-slate-100 text-slate-500'}`}>
                                        <Package className="w-5 h-5" />
                                    </div>
                                    Lịch Sử Đơn Hàng
                                </button>

                                <button
                                    onClick={() => setActiveTab('WISHLIST')}
                                    className={`w-full text-left px-4 py-3.5 rounded-xl font-medium flex items-center transition-all duration-200 ${activeTab === 'WISHLIST' ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100 translate-x-1' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                                >
                                    <div className={`p-2 rounded-lg mr-3 ${activeTab === 'WISHLIST' ? 'bg-white text-brand-600' : 'bg-slate-100 text-slate-500'}`}>
                                        <Heart className="w-5 h-5" />
                                    </div>
                                    <span className="flex-1">Danh Sách Yêu Thích</span>
                                    {wishlist.length > 0 && <span className="text-xs font-bold bg-white px-2 py-0.5 rounded-full text-brand-600 shadow-sm">{wishlist.length}</span>}
                                </button>

                                <button
                                    onClick={() => setActiveTab('ADDRESSES')}
                                    className={`w-full text-left px-4 py-3.5 rounded-xl font-medium flex items-center transition-all duration-200 ${activeTab === 'ADDRESSES' ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100 translate-x-1' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                                >
                                    <div className={`p-2 rounded-lg mr-3 ${activeTab === 'ADDRESSES' ? 'bg-white text-brand-600' : 'bg-slate-100 text-slate-500'}`}>
                                        <MapPin className="w-5 h-5" />
                                    </div>
                                    Địa Chỉ Đã Lưu
                                </button>

                                <button
                                    onClick={() => setActiveTab('PAYMENTS')}
                                    className={`w-full text-left px-4 py-3.5 rounded-xl font-medium flex items-center transition-all duration-200 ${activeTab === 'PAYMENTS' ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100 translate-x-1' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                                >
                                    <div className={`p-2 rounded-lg mr-3 ${activeTab === 'PAYMENTS' ? 'bg-white text-brand-600' : 'bg-slate-100 text-slate-500'}`}>
                                        <CreditCard className="w-5 h-5" />
                                    </div>
                                    Phương Thức Thanh Toán
                                </button>

                                <button
                                    onClick={() => setActiveTab('INFO')}
                                    className={`w-full text-left px-4 py-3.5 rounded-xl font-medium flex items-center transition-all duration-200 ${activeTab === 'INFO' ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100 translate-x-1' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                                >
                                    <div className={`p-2 rounded-lg mr-3 ${activeTab === 'INFO' ? 'bg-white text-brand-600' : 'bg-slate-100 text-slate-500'}`}>
                                        <User className="w-5 h-5" />
                                    </div>
                                    Thông Tin Cá Nhân
                                </button>
                            </div>

                            <div className="p-2 border-t border-slate-100 mt-2">
                                <button onClick={() => setShowLogoutConfirm(true)} className="w-full text-left px-4 py-3.5 rounded-xl text-red-600 hover:bg-red-50 font-medium flex items-center transition-colors">
                                    <div className="p-2 rounded-lg mr-3 bg-red-50 text-red-500 group-hover:bg-white">
                                        <LogOut className="w-5 h-5" />
                                    </div>
                                    Đăng Xuất
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                {/* Main Content Area */}
                <div className="lg:col-span-3">
                    {activeTab === 'ORDERS' && (
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 min-h-[500px]">
                            <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                                <Package className="w-7 h-7 mr-3 text-brand-500" />
                                Lịch Sử Đơn Hàng
                            </h2>



                            {myOrders.length === 0 ? (
                                <div className="text-center py-16">
                                    <div className="w-20 h-20 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <Package className="w-10 h-10 text-brand-300" />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900 mb-2">Chưa có đơn hàng nào</h3>
                                    <p className="text-slate-500 mb-8 max-w-md mx-auto">Hãy khám phá bộ sưu tập mỹ phẩm độc đáo của chúng tôi và đặt đơn hàng đầu tiên ngay hôm nay!</p>
                                    <button onClick={() => setView('SHOP')} className="px-8 py-3 bg-brand-600 text-white rounded-xl font-bold shadow-lg shadow-brand-200 hover:bg-brand-700 hover:-translate-y-1 transition-all">
                                        Bắt Đầu Mua Sắm
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {myOrders.map(order => (
                                        <div key={order.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                                            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex flex-wrap justify-between items-center gap-4">
                                                <div className="flex gap-6 sm:gap-10">
                                                    <div>
                                                        <p className="text-xs text-slate-500 uppercase font-semibold">Ngày Đặt</p>
                                                        <p className="text-sm font-medium text-slate-900">
                                                            {(() => {
                                                                try {
                                                                    // Fallback: use created_at if date is undefined (for old backend)
                                                                    const dateValue = order.date || (order as any).created_at;
                                                                    if (!dateValue) {
                                                                        return 'N/A';
                                                                    }
                                                                    const date = new Date(dateValue);
                                                                    if (isNaN(date.getTime())) {
                                                                        return 'N/A';
                                                                    }
                                                                    return date.toLocaleDateString('vi-VN');
                                                                } catch (e) {
                                                                    return 'N/A';
                                                                }
                                                            })()}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-slate-500 uppercase font-semibold">Tổng Cộng</p>
                                                        <p className="text-sm font-medium text-slate-900">{order.total.toLocaleString()} đ</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-slate-500 uppercase font-semibold">Mã Đơn #</p>
                                                        <p className="text-sm font-medium text-slate-900">{order.id}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
                                                    {order.status === 'Processing' && <Clock className="w-4 h-4 text-blue-500 mr-2" />}
                                                    {order.status === 'Shipped' && <Truck className="w-4 h-4 text-orange-500 mr-2" />}
                                                    {order.status === 'Delivered' && <CheckCircle className="w-4 h-4 text-green-500 mr-2" />}
                                                    <span className={`text-sm font-bold ${order.status === 'Processing' ? 'text-blue-600' :
                                                        order.status === 'Shipped' ? 'text-orange-600' : 'text-green-600'
                                                        }`}>{order.status}</span>
                                                </div>
                                            </div>
                                            <div className="p-6">
                                                {order.items.map((item, idx) => (
                                                    <div key={idx} className="flex items-center py-4 first:pt-0 last:pb-0 border-b border-slate-100 last:border-0">
                                                        <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border border-slate-200">
                                                            <img src={item.image} alt={item.name} className="h-full w-full object-cover object-center" />
                                                        </div>
                                                        <div className="ml-4 flex-1">
                                                            <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                                                            <p className="text-xs text-slate-500">{item.brand}</p>
                                                            <p className="text-xs text-slate-400 mt-1">Danh Mục: {item.category}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-sm font-medium text-slate-900">{item.price.toLocaleString()} đ</p>
                                                            <p className="text-xs text-slate-500">SL: {item.quantity}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'WISHLIST' && (
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 min-h-[500px]">
                            <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                                <Heart className="w-7 h-7 mr-3 text-brand-500" />
                                Danh Sách Yêu Thích
                            </h2>
                            {wishlistedProducts.length === 0 ? (
                                <div className="text-center py-16">
                                    <div className="w-20 h-20 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <Heart className="w-10 h-10 text-brand-300" />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900 mb-2">Danh sách yêu thích đang trống</h3>
                                    <p className="text-slate-500 mb-8 max-w-sm mx-auto">Lưu lại những sản phẩm bạn yêu thích để dễ dàng mua sắm sau này.</p>
                                    <button onClick={() => setView('SHOP')} className="px-8 py-3 bg-brand-600 text-white rounded-xl font-bold shadow-lg shadow-brand-200 hover:bg-brand-700 hover:-translate-y-1 transition-all">
                                        Khám Phá Sản Phẩm
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {wishlistedProducts.map(product => (
                                        <div key={product.id} className="group border border-slate-100 rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 bg-white">
                                            <div className="aspect-[4/3] bg-slate-50 relative overflow-hidden">
                                                <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                                <button
                                                    onClick={() => toggleWishlist(product.id)}
                                                    className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm rounded-full text-brand-500 hover:bg-red-50 hover:text-red-600 transition-colors shadow-sm"
                                                    title="Xóa khỏi yêu thích"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <div className="p-5">
                                                <h3 className="font-bold text-slate-900 truncate mb-1">{product.name}</h3>
                                                <p className="text-xs text-slate-500 mb-3 uppercase tracking-wide">{product.brand}</p>
                                                <div className="flex items-end justify-between">
                                                    <p className="text-brand-600 font-bold text-lg">{product.price.toLocaleString()} đ</p>
                                                    <button
                                                        onClick={() => addToCart(product)}
                                                        className="p-2 bg-slate-900 text-white rounded-lg hover:bg-brand-600 transition-colors shadow-sm"
                                                        title="Thêm vào giỏ"
                                                    >
                                                        <ShoppingBag className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'INFO' && (
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 min-h-[500px]">
                            <h2 className="text-2xl font-bold text-slate-900 mb-8 flex items-center">
                                <User className="w-7 h-7 mr-3 text-brand-500" />
                                Thông Tin Cá Nhân
                            </h2>
                            <form onSubmit={handleUpdateInfo} className="max-w-xl space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Họ Và Tên</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <User className="h-5 w-5 text-slate-400" />
                                            </div>
                                            <input
                                                type="text"
                                                className="w-full pl-10 pr-4 py-3 border-brand-200 rounded-xl shadow-sm focus:ring-brand-500 focus:border-brand-500 transition-shadow"
                                                value={infoForm.name}
                                                onChange={e => setInfoForm({ ...infoForm, name: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Địa Chỉ Email</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <Mail className="h-5 w-5 text-slate-400" />
                                            </div>
                                            <input
                                                type="email"
                                                className="w-full pl-10 pr-4 py-3 border-brand-200 rounded-xl shadow-sm focus:ring-brand-500 focus:border-brand-500 transition-shadow"
                                                value={infoForm.email}
                                                onChange={e => setInfoForm({ ...infoForm, email: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Mật Khẩu Mới</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <Lock className="h-5 w-5 text-slate-400" />
                                            </div>
                                            <input
                                                type="password"
                                                className="w-full pl-10 pr-4 py-3 border-brand-200 rounded-xl shadow-sm focus:ring-brand-500 focus:border-brand-500 transition-shadow"
                                                value={infoForm.password}
                                                onChange={e => setInfoForm({ ...infoForm, password: e.target.value })}
                                                placeholder="Để trống nếu không muốn đổi"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="pt-4">
                                    <button type="submit" className="px-8 py-3 bg-brand-600 text-white rounded-xl font-bold shadow-lg shadow-brand-200 hover:bg-brand-700 hover:-translate-y-1 transition-all flex items-center">
                                        <Save className="w-5 h-5 mr-2" /> Lưu Thay Đổi
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {activeTab === 'ADDRESSES' && (
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 min-h-[500px]">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                                <h2 className="text-2xl font-bold text-slate-900 flex items-center">
                                    <MapPin className="w-7 h-7 mr-3 text-brand-500" />
                                    Địa Chỉ Đã Lưu
                                </h2>
                                <button
                                    onClick={() => {
                                        if (showAddressForm) {
                                            handleCancelAddress();
                                        } else {
                                            setEditingAddressId(null);
                                            setShowAddressForm(true);
                                            setAddressForm({ label: 'Home', recipientName: currentUser.name, phone: '', street: '', city: '', isDefault: false });
                                        }
                                    }}
                                    className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center transition-all ${showAddressForm
                                        ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        : 'bg-brand-600 text-white shadow-lg shadow-brand-200 hover:bg-brand-700 hover:-translate-y-1'
                                        }`}
                                >
                                    {showAddressForm ? <X className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                                    {showAddressForm ? 'Đóng' : 'Thêm Địa Chỉ Mới'}
                                </button>
                            </div>

                            {showAddressForm && (
                                <form onSubmit={handleAddAddress} className="mb-10 bg-slate-50 p-8 rounded-2xl border border-slate-200 animate-in fade-in slide-in-from-top-4 duration-300">
                                    <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
                                        {editingAddressId ? <Edit2 className="w-5 h-5 mr-2 text-brand-500" /> : <Plus className="w-5 h-5 mr-2 text-brand-500" />}
                                        {editingAddressId ? 'Cập Nhật Địa Chỉ' : 'Thêm Địa Chỉ Mới'}
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tên gợi nhớ</label>
                                            <input required type="text" placeholder="VD: Nhà riêng, Công ty" className="w-full rounded-xl border-brand-200 bg-white py-3 px-4 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 transition-shadow" value={addressForm.label} onChange={e => setAddressForm({ ...addressForm, label: e.target.value })} />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tên người nhận</label>
                                            <input required type="text" className="w-full rounded-xl border-brand-200 bg-white py-3 px-4 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 transition-shadow" value={addressForm.recipientName} onChange={e => setAddressForm({ ...addressForm, recipientName: e.target.value })} />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Địa chỉ chi tiết</label>
                                            <div className="relative">
                                                <input required type="text" placeholder="Số nhà, tên đường, phường/xã..." className="w-full rounded-xl border-brand-200 bg-white py-3 px-4 pl-10 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 transition-shadow" value={addressForm.street} onChange={e => setAddressForm({ ...addressForm, street: e.target.value })} />
                                                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tỉnh / Thành phố</label>
                                            <input required type="text" className="w-full rounded-xl border-brand-200 bg-white py-3 px-4 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 transition-shadow" value={addressForm.city} onChange={e => setAddressForm({ ...addressForm, city: e.target.value })} />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Số điện thoại</label>
                                            <input required type="text" className="w-full rounded-xl border-brand-200 bg-white py-3 px-4 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 transition-shadow" value={addressForm.phone} onChange={e => setAddressForm({ ...addressForm, phone: e.target.value })} />
                                        </div>
                                        <div className="md:col-span-2 flex items-center">
                                            <input
                                                type="checkbox"
                                                id="isDefault"
                                                className="w-4 h-4 text-brand-600 border-brand-300 rounded focus:ring-brand-500"
                                                checked={addressForm.isDefault}
                                                onChange={e => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                                            />
                                            <label htmlFor="isDefault" className="ml-2 text-sm font-medium text-slate-700">Đặt làm địa chỉ mặc định</label>
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-200/60">
                                        <button type="button" onClick={handleCancelAddress} className="text-slate-600 text-sm font-bold px-5 py-2.5 hover:bg-slate-100 rounded-lg transition-colors">Hủy Bỏ</button>
                                        <button type="submit" className="bg-brand-600 text-white text-sm font-bold px-6 py-2.5 rounded-lg shadow-md hover:bg-brand-700 transition-all hover:scale-105 active:scale-95">Lưu Địa Chỉ</button>
                                    </div>
                                </form>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {myAddresses.map(addr => (
                                    <div key={addr.id} className="group border border-slate-200 rounded-xl p-5 hover:border-brand-300 hover:shadow-md transition-all relative bg-white">
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="flex items-center gap-2">
                                                <div className="p-2 bg-brand-50 text-brand-600 rounded-lg">
                                                    <MapPin className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-slate-900">{addr.label}</h4>
                                                    <p className="text-xs text-slate-500">{addr.recipientName}</p>
                                                </div>
                                            </div>
                                            {addr.isDefault && (
                                                <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-1 rounded-full border border-green-200">
                                                    Mặc định
                                                </span>
                                            )}
                                        </div>

                                        <div className="space-y-2 mb-4 pl-1">
                                            <p className="text-sm text-slate-600 flex items-start gap-2">
                                                <span className="mt-0.5 w-1 h-1 rounded-full bg-slate-300 flex-shrink-0" />
                                                {addr.street}
                                            </p>
                                            <p className="text-sm text-slate-600 flex items-start gap-2">
                                                <span className="mt-0.5 w-1 h-1 rounded-full bg-slate-300 flex-shrink-0" />
                                                {addr.city}
                                            </p>
                                            <p className="text-sm text-slate-600 flex items-center gap-2">
                                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                                {addr.phone}
                                            </p>
                                        </div>

                                        <div className="flex justify-end pt-3 border-t border-slate-100 gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => handleEditAddress(addr)} className="text-sm text-slate-500 hover:text-brand-600 font-medium px-2 py-1 rounded hover:bg-slate-50 flex items-center">
                                                <Edit2 className="w-3.5 h-3.5 mr-1" /> Sửa
                                            </button>
                                            <div className="w-px h-4 bg-slate-200 my-auto"></div>
                                            <button onClick={() => deleteAddress(addr.id)} className="text-sm text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 flex items-center">
                                                <Trash2 className="w-3.5 h-3.5 mr-1" /> Xóa
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {myAddresses.length === 0 && !showAddressForm && (
                                    <div className="col-span-2 py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                                        <MapPin className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                        <p className="text-slate-500 font-medium">Chưa có địa chỉ nào được lưu.</p>
                                        <button onClick={() => setShowAddressForm(true)} className="mt-4 text-brand-600 font-bold hover:underline">Thêm địa chỉ ngay</button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'PAYMENTS' && (
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 min-h-[500px]">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                                <h2 className="text-2xl font-bold text-slate-900 flex items-center">
                                    <CreditCard className="w-7 h-7 mr-3 text-brand-500" />
                                    Phương Thức Thanh Toán
                                </h2>
                                <button
                                    onClick={() => setShowPaymentForm(!showPaymentForm)}
                                    className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center transition-all ${showPaymentForm
                                        ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        : 'bg-brand-600 text-white shadow-lg shadow-brand-200 hover:bg-brand-700 hover:-translate-y-1'
                                        }`}
                                >
                                    {showPaymentForm ? <X className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                                    {showPaymentForm ? 'Đóng' : 'Thêm Thẻ Mới'}
                                </button>
                            </div>

                            {showPaymentForm && (
                                <form onSubmit={handleAddPayment} className="mb-10 bg-slate-50 p-8 rounded-2xl border border-slate-200 animate-in fade-in slide-in-from-top-4 duration-300">
                                    <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
                                        <Plus className="w-5 h-5 mr-2 text-brand-500" /> Thêm Phương Thức Mới
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tên Chủ Thẻ</label>
                                            <input required type="text" placeholder="NGUYEN VAN A" className="w-full rounded-xl border-brand-200 bg-white py-3 px-4 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 uppercase transition-shadow" value={paymentForm.holderName} onChange={e => setPaymentForm({ ...paymentForm, holderName: e.target.value })} />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Loại Thẻ</label>
                                            <select className="w-full rounded-xl border-brand-200 bg-white py-3 px-4 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 transition-shadow" value={paymentForm.provider} onChange={e => setPaymentForm({ ...paymentForm, provider: e.target.value as any })}>
                                                <option value="Visa">Visa</option>
                                                <option value="Mastercard">Mastercard</option>
                                                <option value="American Express">American Express</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">4 Số Cuối</label>
                                            <div className="relative">
                                                <input required maxLength={4} type="text" placeholder="1234" className="w-full rounded-xl border-brand-200 bg-white py-3 px-4 pl-10 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 transition-shadow" value={paymentForm.last4} onChange={e => setPaymentForm({ ...paymentForm, last4: e.target.value.replace(/\D/g, '') })} />
                                                <span className="absolute left-3 top-3 text-slate-400 text-sm">••••</span>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Hết Hạn (MM/YY)</label>
                                            <input required placeholder="12/25" maxLength={5} type="text" className="w-full rounded-xl border-brand-200 bg-white py-3 px-4 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 transition-shadow" value={paymentForm.expiry} onChange={e => setPaymentForm({ ...paymentForm, expiry: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-200/60">
                                        <button type="button" onClick={() => setShowPaymentForm(false)} className="text-slate-600 text-sm font-bold px-5 py-2.5 hover:bg-slate-100 rounded-lg transition-colors">Hủy Bỏ</button>
                                        <button type="submit" className="bg-brand-600 text-white text-sm font-bold px-6 py-2.5 rounded-lg shadow-md hover:bg-brand-700 transition-all hover:scale-105 active:scale-95">Lưu Phương Thức</button>
                                    </div>
                                </form>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                                {myPayments.map(pm => (
                                    <div key={pm.id} className="relative overflow-hidden rounded-2xl shadow-md group transition-transform hover:-translate-y-1 duration-300">
                                        <div className={`absolute inset-0 bg-gradient-to-br ${pm.provider === 'Visa' ? 'from-blue-700 to-blue-900' :
                                            pm.provider === 'Mastercard' ? 'from-slate-800 to-black' :
                                                'from-emerald-600 to-emerald-900'
                                            }`}></div>

                                        {/* Abstract Patterns */}
                                        <div className="absolute top-0 right-0 -mr-10 -mt-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                                        <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>

                                        <div className="relative p-6 text-white h-full flex flex-col justify-between min-h-[180px]">
                                            <div className="flex justify-between items-start">
                                                <div className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10">
                                                    <span className="font-bold tracking-wider text-sm">{pm.provider}</span>
                                                </div>
                                                <button onClick={() => deletePaymentMethod(pm.id)} className="text-white/60 hover:text-white p-1 hover:bg-white/10 rounded-full transition-colors">
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </div>

                                            <div className="mt-4">
                                                <div className="flex space-x-1 items-center mb-1 opacity-80">
                                                    <span className="text-xl">••••</span>
                                                    <span className="text-xl">••••</span>
                                                    <span className="text-xl">••••</span>
                                                    <span className="text-xl font-mono">{pm.last4}</span>
                                                </div>
                                                <div className="flex justify-between items-end mt-4">
                                                    <div>
                                                        <p className="text-[10px] uppercase opacity-70 mb-0.5">Card Holder</p>
                                                        <p className="font-medium tracking-wide uppercase">{pm.holderName}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-[10px] uppercase opacity-70 mb-0.5">Expires</p>
                                                        <p className="font-medium tracking-wide">{pm.expiry}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {myPayments.length === 0 && !showPaymentForm && (
                                    <div className="col-span-2 py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                                        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                                            <Wallet className="w-10 h-10 text-slate-300" />
                                        </div>
                                        <h3 className="text-lg font-bold text-slate-900 mb-1">Chưa có phương thức thanh toán</h3>
                                        <p className="text-slate-500 font-medium mb-6">Thêm thẻ để thanh toán nhanh chóng hơn.</p>
                                        <button onClick={() => setShowPaymentForm(true)} className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-bold shadow-lg hover:bg-slate-800 transition-all hover:-translate-y-1">Thêm Thẻ Ngay</button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
            {/* Logout Confirmation Modal */}
            {showLogoutConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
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
                </div>
            )}
        </div>
    );
};