
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
// Add Loader2 to the lucide-react imports
import { Package, Users, DollarSign, TrendingUp, Search, Edit, Trash2, Plus, Shield, UserCheck, UserX, X, Menu, Save, Gift, CheckSquare, Square, PieChart, Percent, Tag, Upload, Dices, PlayCircle, Calculator, AlertTriangle, AlertCircle, ImageIcon, Lock, ShoppingBag, User as UserIcon, Filter, Info, Loader2, Truck, MapPin, Phone, Mail, Calendar, CreditCard, Ticket, FileDown, Settings, Megaphone, ImagePlus, Receipt } from 'lucide-react';
import { fetchPaymentsHistoryApi } from '../api';
import { UserRole, Product, ProductCategory, SkinType, Rarity, BlindBag } from '../types';
import { notify } from '../utils/notify';
import { confirmDialog } from '../utils/confirmDialog';

type Tab = 'DASHBOARD' | 'PRODUCTS' | 'CUSTOMERS' | 'BLINDBAGS' | 'ORDERS' | 'PROMOTIONS' | 'SETTINGS' | 'PAYMENTS';

export const AdminDashboard = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const {
        products, users, isAdmin, setView, updateUserRole, currentUser,
        addProduct, updateProduct, deleteProduct,
        blindBags, addBlindBag, updateBlindBag, deleteBlindBag,
        orders, updateOrderStatus, updateOrderAddress,
        coupons, addCoupon, deleteCoupon, toggleCouponStatus,
        siteConfig, updateSiteConfig, announcement, setAnnouncement
    } = useStore();

    const [activeTab, setActiveTab] = useState<Tab>('DASHBOARD');
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
    const [isLoading, setIsLoading] = useState(false);

    // Product Modal State
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [productImageError, setProductImageError] = useState<string | null>(null);
    const [productForm, setProductForm] = useState<Partial<Product>>({
        name: '', brand: '', price: 0, stock: 0, lowStockThreshold: 10, image: '', description: '',
        category: ProductCategory.SKINCARE, skinType: [], rarity: Rarity.C, ingredients: [], images: []
    });
    const [ingredientsText, setIngredientsText] = useState('');
    const productFileInputRef = useRef<HTMLInputElement>(null);

    // Blind Bag Modal State
    const [isBlindBagModalOpen, setIsBlindBagModalOpen] = useState(false);
    const [editingBlindBag, setEditingBlindBag] = useState<BlindBag | null>(null);
    const [imageUploadError, setImageUploadError] = useState<string | null>(null);
    const [isImageProcessing, setIsImageProcessing] = useState(false);
    const [blindBagForm, setBlindBagForm] = useState<Partial<BlindBag>>({
        name: '', description: '', price: 0, stock: 100, image: '', potentialItems: [],
        dropRates: { [Rarity.S]: 0.5, [Rarity.A]: 5, [Rarity.B]: 40, [Rarity.C]: 54.5 }
    });
    const blindBagFileInputRef = useRef<HTMLInputElement>(null);

    // Simulation State
    const [isSimModalOpen, setIsSimModalOpen] = useState(false);
    const [simulatingBag, setSimulatingBag] = useState<BlindBag | null>(null);
    const [simResults, setSimResults] = useState<any[]>([]);

    // Order Detail Modal State
    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
    const [isOrderDetailModalOpen, setIsOrderDetailModalOpen] = useState(false);

    // Settings State
    const [bannerImages, setBannerImages] = useState<string[]>(siteConfig.bannerImages || []);
    const [newBannerUrl, setNewBannerUrl] = useState('');
    const bannerFileInputRef = useRef<HTMLInputElement>(null);
    const [heroTitle, setHeroTitle] = useState(siteConfig.heroTitle);
    const [heroSubtitle, setHeroSubtitle] = useState(siteConfig.heroSubtitle);
    const [announcementText, setAnnouncementText] = useState('');
    const [announcementType, setAnnouncementType] = useState<'INFO' | 'WARNING' | 'SUCCESS'>('INFO');
    const [shippingForm, setShippingForm] = useState(siteConfig.shippingConfig);
    const [pityForm, setPityForm] = useState(siteConfig.pitySystem || { maxPity: 50, guaranteedRarity: Rarity.S });

    // Address Edit State
    const [isEditingAddress, setIsEditingAddress] = useState(false);
    const [editAddressForm, setEditAddressForm] = useState({
        recipientName: '', phone: '', street: '', city: ''
    });

    // Payment History State
    const [payments, setPayments] = useState<any[]>([]);
    const [paymentFilterUser, setPaymentFilterUser] = useState<string>('');

    // Fetch Payments when Tab Active
    useEffect(() => {
        if (activeTab === 'PAYMENTS') {
            setIsLoading(true);
            fetchPaymentsHistoryApi()
                .then(data => setPayments(data))
                .catch(err => console.error("Failed to fetch payments", err))
                .finally(() => setIsLoading(false));
        }
    }, [activeTab]);

    const filteredPayments = useMemo(() => {
        return payments.filter(p => {
            if (!paymentFilterUser) return true;
            return p.user_id === paymentFilterUser ||
                (p.userName && p.userName.toLowerCase().includes(paymentFilterUser.toLowerCase()));
        });
    }, [payments, paymentFilterUser]);

    // Sync local state with context when context loads
    useEffect(() => {
        setBannerImages(Array.isArray(siteConfig.bannerImages) ? siteConfig.bannerImages : []);
        setHeroTitle(siteConfig.heroTitle);
        setHeroSubtitle(siteConfig.heroSubtitle);
        setShippingForm(siteConfig.shippingConfig);
        setPityForm(siteConfig.pitySystem || { maxPity: 50, guaranteedRarity: Rarity.S });
    }, [siteConfig]);

    const handleBannerFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            Array.from(files).forEach((file: any) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setBannerImages(prev => [...prev, reader.result as string]);
                };
                reader.readAsDataURL(file as Blob);
            });
        }
    };

    const removeBannerImage = (index: number) => {
        setBannerImages(prev => prev.filter((_, i) => i !== index));
    };

    const addBannerUrl = () => {
        if (newBannerUrl) {
            setBannerImages(prev => [...prev, newBannerUrl]);
            setNewBannerUrl('');
        }
    };

    // CSV Export Helper
    const exportToCSV = (data: any[], filename: string) => {
        if (!data || data.length === 0) { alert('Không có dữ liệu để xuất!'); return; }
        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => headers.map(header => {
                const cell = row[header];
                return typeof cell === 'object' ? `"${JSON.stringify(cell).replace(/"/g, '""')}"` : `"${String(cell).replace(/"/g, '""')}"`;
            }).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `${filename}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Coupon Modal State
    const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
    const [couponForm, setCouponForm] = useState({
        code: '', type: 'PERCENTAGE', value: 0, expiryDate: ''
    });

    // Analytics Logic
    const topSellingProducts = useMemo(() => {
        const productSales: Record<string, number> = {};
        orders.forEach(order => {
            if (!order.items || !Array.isArray(order.items)) return;
            order.items.forEach(item => {
                // Use product_id instead of id (id is order_item id, not product id)
                const productId = item.product_id || item.id;
                if (item && productId) {
                    productSales[productId] = (productSales[productId] || 0) + (item.quantity || 1);
                }
            });
        });

        return Object.entries(productSales)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([id, quantity]) => {
                const product = products.find(p => p.id === id);
                return product ? { ...product, sold: quantity } : null;
            })
            .filter(Boolean) as (Product & { sold: number })[];
    }, [orders, products]);

    const recentOrders = useMemo(() => {
        return [...orders]
            .sort((a, b) => {
                const dateA = new Date(a.date || a.created_at || 0).getTime();
                const dateB = new Date(b.date || b.created_at || 0).getTime();
                return dateB - dateA;
            })
            .slice(0, 5);
    }, [orders]);

    // Calculate Low Stock Products
    const lowStockProducts = products.filter(p => p.stock <= (p.lowStockThreshold || 10));

    useEffect(() => {
        if (!isAdmin) {
            const timer = setTimeout(() => {
                setView('HOME');
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [isAdmin, setView]);

    // Loading state when switching tabs
    useEffect(() => {
        setIsLoading(true);
        const timer = setTimeout(() => setIsLoading(false), 400);
        return () => clearTimeout(timer);
    }, [activeTab]);

    // --- Filtered Users Logic ---
    const filteredUsers = useMemo(() => {
        return users.filter(u => {
            const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                u.email.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
            return matchesSearch && matchesRole;
        });
    }, [users, searchTerm, roleFilter]);

    const adminCount = users.filter(u => u.role === 'ADMIN').length;
    const userCount = users.filter(u => u.role === 'USER').length;

    // Calculate real revenue and sales data from orders
    const totalRevenue = useMemo(() => {
        return Math.round(orders.reduce((sum, order) => sum + Number(order.total || 0), 0));
    }, [orders]);

    // Group orders by month for chart
    const salesData = useMemo(() => {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const result: { name: string; sales: number }[] = [];
        const now = new Date();

        for (let i = 6; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthName = monthNames[date.getMonth()];

            // Calculate sales for this month
            const monthOrders = orders.filter(order => {
                const orderDateStr = order.date || order.created_at || new Date().toISOString();
                const orderDate = new Date(orderDateStr);
                return orderDate.getFullYear() === date.getFullYear() &&
                    orderDate.getMonth() === date.getMonth();
            });

            const monthlySales = monthOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);

            result.push({
                name: monthName,
                sales: Math.round(monthlySales)
            });
        }

        return result;
    }, [orders]);

    if (!isAdmin) {
        return (
            <div className="min-h-screen flex items-center justify-center flex-col bg-slate-50">
                <div className="text-center p-8 bg-white rounded-2xl shadow-xl max-w-md border border-slate-100 animate-pop">
                    <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h1 className="text-3xl font-extrabold text-slate-800 mb-2">Truy Cập Bị Từ Chối</h1>
                    <p className="text-slate-500 mb-6">Bạn phải có quyền quản trị để xem bảng điều khiển này.</p>
                    <div className="text-sm text-slate-400 mb-4">Đang chuyển hướng về trang chủ trong 3 giây...</div>
                    <button
                        onClick={() => setView('HOME')}
                        className="w-full py-3 px-4 bg-brand-600 text-white rounded-lg font-bold hover:bg-brand-700 transition-colors"
                    >
                        Về Trang Chủ Ngay
                    </button>
                </div>
            </div>
        )
    }

    // --- Image Handlers ---
    const handleProductImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []) as File[];
        setProductImageError(null);

        if (files.length > 0) {
            const newImages: string[] = [];
            let processed = 0;

            files.forEach(file => {
                if (!file.type.startsWith('image/')) return;

                const reader = new FileReader();
                reader.onloadend = () => {
                    if (typeof reader.result === 'string') {
                        newImages.push(reader.result);
                    }
                    processed++;

                    if (processed === files.length) {
                        setProductForm(prev => {
                            const updatedImages = [...(prev.images || []), ...newImages];
                            return {
                                ...prev,
                                images: updatedImages,
                                image: updatedImages[0] || '' // Sync main image with first one
                            };
                        });
                    }
                };
                reader.readAsDataURL(file);
            });
        }
    };

    const removeProductImage = (indexToRemove: number) => {
        setProductForm(prev => {
            const updatedImages = (prev.images || []).filter((_, index) => index !== indexToRemove);
            return {
                ...prev,
                images: updatedImages,
                image: updatedImages[0] || ''
            };
        });
    };

    const handleBlindBagImageFile = (file: File) => {
        setImageUploadError(null);
        if (!file.type.startsWith('image/')) {
            setImageUploadError('Invalid file type. Please upload an image file (PNG, JPG, WEBP).');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setImageUploadError('File is too large. Maximum size allowed is 5MB.');
            return;
        }
        setIsImageProcessing(true);
        const reader = new FileReader();
        reader.onloadend = () => {
            setTimeout(() => {
                setBlindBagForm(prev => ({ ...prev, image: reader.result as string }));
                setIsImageProcessing(false);
            }, 600);
        };
        reader.onerror = () => {
            setImageUploadError('Failed to read the file. Please try again.');
            setIsImageProcessing(false);
        };
        reader.readAsDataURL(file);
    };

    const handleBlindBagImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleBlindBagImageFile(file);
    };

    const handleBlindBagImageDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const file = e.dataTransfer.files?.[0];
        if (file) handleBlindBagImageFile(file);
    };

    // --- Product Helper Functions ---
    const handleEditProduct = (product: Product) => {
        setEditingProduct(product);
        setProductImageError(null);
        setProductForm({
            ...product,
            rarity: product.rarity || Rarity.C,
            images: product.images || (product.image ? [product.image] : [])
        });
        setIngredientsText(product.ingredients?.map(i => `${i.name}: ${i.description}`).join('\n') || '');
        setIsProductModalOpen(true);
    };

    const handleDeleteProduct = async (id: string) => {
        const confirmed = await confirmDialog('Bạn có chắc chắn muốn xóa sản phẩm này?');
        if (confirmed) {
            deleteProduct(id);
        }
    };

    const handleAddProduct = () => {
        setEditingProduct(null);
        setProductImageError(null);
        setProductForm({
            name: '', brand: '', price: 0, stock: 0, lowStockThreshold: 10, image: '',
            description: '', category: ProductCategory.SKINCARE, skinType: [], rarity: Rarity.C,
            ingredients: [],
            images: []
        });
        setIngredientsText('');
        setIsProductModalOpen(true);
    };

    const handleProductSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            ...productForm,
            // Main image is guaranteed by sync logic, but fallback to empty string if no images
            image: productForm.images?.[0] || productForm.image || 'https://picsum.photos/400/400',
            images: productForm.images || [],
            price: Number(productForm.price),
            stock: Number(productForm.stock),
            lowStockThreshold: Number(productForm.lowStockThreshold) || 10,
            rarity: productForm.rarity || Rarity.C,
        } as any;
        if (editingProduct) { updateProduct({ ...editingProduct, ...payload } as Product); } else { addProduct(payload); }
        setIsProductModalOpen(false);
    };

    // --- Blind Bag Helper Functions ---
    const handleEditBlindBag = (bag: BlindBag) => {
        setEditingBlindBag(bag);
        setImageUploadError(null);
        setBlindBagForm({
            ...bag,
            dropRates: bag.dropRates || { [Rarity.S]: 0.5, [Rarity.A]: 5, [Rarity.B]: 40, [Rarity.C]: 54.5 }
        });
        setIsBlindBagModalOpen(true);
    };

    const handleDeleteBlindBag = async (id: string) => {
        const confirmed = await confirmDialog('Xóa túi mù này? Người dùng sẽ không thể mua nữa.');
        if (confirmed) {
            deleteBlindBag(id);
        }
    };

    const handleAddBlindBag = () => {
        setEditingBlindBag(null);
        setImageUploadError(null);
        setBlindBagForm({
            name: '', description: '', price: 0, stock: 100, image: '', potentialItems: [],
            dropRates: { [Rarity.S]: 0.5, [Rarity.A]: 5, [Rarity.B]: 40, [Rarity.C]: 54.5 }
        });
        setIsBlindBagModalOpen(true);
    };

    const calculateTotalDropRate = (): number => {
        if (!blindBagForm.dropRates) return 0;
        const total = (Object.values(blindBagForm.dropRates) as number[]).reduce((sum, val) => sum + val, 0);
        return parseFloat(total.toFixed(2));
    };

    const handleBlindBagSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const totalRate = calculateTotalDropRate();
        if (Math.abs(totalRate - 100) > 0.001) { alert(`Total drop rate must equal exactly 100%. Current total: ${totalRate.toFixed(2)}%`); return; }
        if (!blindBagForm.image) { alert('Please upload an image for the Blind Bag.'); return; }
        const payload = { ...blindBagForm, price: Number(blindBagForm.price), stock: Number(blindBagForm.stock) } as any;
        if (editingBlindBag) { updateBlindBag({ ...editingBlindBag, ...payload }); } else { addBlindBag(payload); }
        setIsBlindBagModalOpen(false);
    };

    const toggleProductInBag = (productId: string) => {
        setBlindBagForm(prev => {
            const current = prev.potentialItems || [];
            if (current.includes(productId)) { return { ...prev, potentialItems: current.filter(id => id !== productId) }; } else { return { ...prev, potentialItems: [...current, productId] }; }
        });
    };

    const handleDropRateChange = (rarity: Rarity, value: string) => {
        const numValue = parseFloat(value) || 0;
        setBlindBagForm(prev => ({ ...prev, dropRates: { ...prev.dropRates!, [rarity]: numValue } }));
    };

    const handleSimulate = (bag: BlindBag) => {
        setSimulatingBag(bag);
        const rates = bag.dropRates || { [Rarity.S]: 0.5, [Rarity.A]: 5, [Rarity.B]: 40, [Rarity.C]: 54.5 };
        const iterations = 1000;
        const counts = { [Rarity.S]: 0, [Rarity.A]: 0, [Rarity.B]: 0, [Rarity.C]: 0 };
        for (let i = 0; i < iterations; i++) {
            const r = Math.random() * 100;
            if (r < rates[Rarity.S]) counts[Rarity.S]++; else if (r < rates[Rarity.S] + rates[Rarity.A]) counts[Rarity.A]++; else if (r < rates[Rarity.S] + rates[Rarity.A] + rates[Rarity.B]) counts[Rarity.B]++; else counts[Rarity.C]++;
        }
        const data = Object.values(Rarity).map(r => ({ name: r, Expected: rates[r], Actual: (counts[r] / iterations) * 100 }));
        setSimResults(data);
        setIsSimModalOpen(true);
    };

    const handleToggleRole = async (userId: string, currentRole: UserRole) => {
        if (!isAdmin) return;
        if (userId === currentUser?.id) { notify.error("Không thể thay đổi quyền của chính bạn!"); return; }
        const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
        const confirmed = await confirmDialog(`Thay đổi vai trò thành ${newRole === 'ADMIN' ? 'Quản trị viên' : 'Người dùng'}?`);
        if (confirmed) { updateUserRole(userId, newRole); }
    };

    const handleCouponSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Map form data to API expectation
        const couponData = {
            code: couponForm.code,
            discount: couponForm.value,
            type: couponForm.type === 'PERCENTAGE' ? 'percent' : 'fixed'
        };
        addCoupon(couponData);
        setIsCouponModalOpen(false);
        setCouponForm({ code: '', type: 'PERCENTAGE', value: 0, expiryDate: '' });
    };

    const totalDropRate = calculateTotalDropRate();

    return (
        <div className="min-h-screen bg-slate-100 flex relative">
            {/* Mobile Header */}
            <div className="md:hidden fixed top-0 left-0 right-0 bg-slate-900 text-white z-50 px-4 py-3 flex items-center justify-between shadow-lg">
                <div>
                    <h2 className="text-xl font-bold text-brand-400 cursor-pointer" onClick={() => setView('HOME')}>Dừa</h2>
                    <p className="text-xs text-slate-400 uppercase tracking-widest">Bảng Quản Trị</p>
                </div>
                <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
                    aria-label="Menu"
                >
                    {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
            </div>

            {/* Mobile Menu Drawer */}
            {isMobileMenuOpen && (
                <div className="md:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setIsMobileMenuOpen(false)}>
                    <div
                        className="absolute left-0 top-0 bottom-0 w-64 bg-slate-900 text-white shadow-2xl animate-slide-up"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-6 mt-16">
                            <nav className="space-y-2">
                                {[
                                    { id: 'DASHBOARD' as Tab, label: 'Tổng Quan', icon: TrendingUp },
                                    { id: 'PRODUCTS' as Tab, label: 'Sản Phẩm', icon: Package },
                                    { id: 'BLINDBAGS' as Tab, label: 'Túi Mù', icon: Dices },
                                    { id: 'CUSTOMERS' as Tab, label: 'Khách Hàng', icon: Users },
                                    { id: 'ORDERS' as Tab, label: 'Đơn Hàng', icon: ShoppingBag },
                                    { id: 'PROMOTIONS' as Tab, label: 'Khuyến Mãi', icon: Ticket },
                                    { id: 'PAYMENTS' as Tab, label: 'Thanh Toán', icon: Receipt },
                                    { id: 'SETTINGS' as Tab, label: 'Cài Đặt', icon: Settings }
                                ].map(item => (
                                    <button
                                        key={item.id}
                                        onClick={() => { setActiveTab(item.id); setIsMobileMenuOpen(false); }}
                                        className={`w-full flex items-center px-4 py-3 rounded-lg transition-colors ${activeTab === item.id ? 'bg-brand-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                                    >
                                        <item.icon className="w-5 h-5 mr-3" /> {item.label}
                                    </button>
                                ))}
                                <button
                                    onClick={() => { setView('HOME'); setIsMobileMenuOpen(false); }}
                                    className="w-full flex items-center px-4 py-3 rounded-lg transition-colors text-slate-400 hover:bg-slate-800 hover:text-white mt-10"
                                >
                                    <DollarSign className="w-5 h-5 mr-3" /> Về Cửa Hàng
                                </button>
                            </nav>
                        </div>
                    </div>
                </div>
            )}

            {/* Sidebar */}
            <div className="w-64 bg-slate-900 text-white hidden md:block flex-shrink-0">
                <div className="p-6">
                    <h2 className="text-2xl font-bold text-brand-400 cursor-pointer" onClick={() => setView('HOME')}>Dừa</h2>
                    <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest">Bảng Quản Trị</p>
                </div>
                <nav className="mt-6 px-4 space-y-2">
                    {[
                        { id: 'DASHBOARD' as Tab, label: 'Tổng Quan', icon: TrendingUp },
                        { id: 'PRODUCTS' as Tab, label: 'Sản Phẩm', icon: Package },
                        { id: 'BLINDBAGS' as Tab, label: 'Túi Mù', icon: Dices },
                        { id: 'CUSTOMERS' as Tab, label: 'Khách Hàng', icon: Users },
                        { id: 'ORDERS' as Tab, label: 'Đơn Hàng', icon: ShoppingBag },
                        { id: 'PROMOTIONS' as Tab, label: 'Khuyến Mãi', icon: Ticket },
                        { id: 'PAYMENTS' as Tab, label: 'Thanh Toán', icon: Receipt },
                        { id: 'SETTINGS' as Tab, label: 'Cài Đặt', icon: Settings }
                    ].map(item => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`w-full flex items-center px-4 py-3 rounded-lg transition-colors ${activeTab === item.id ? 'bg-brand-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                        >
                            <item.icon className="w-5 h-5 mr-3" /> {item.label}
                        </button>
                    ))}
                    <button onClick={() => setView('HOME')} className="w-full flex items-center px-4 py-3 rounded-lg transition-colors text-slate-400 hover:bg-slate-800 hover:text-white mt-10">
                        <DollarSign className="w-5 h-5 mr-3" /> Về Cửa Hàng
                    </button>
                </nav>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-auto relative">
                {isLoading && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">
                        <div className="flex flex-col items-center">
                            <Loader2 className="w-12 h-12 text-brand-600 animate-spin" />
                            <p className="mt-4 text-sm font-medium text-slate-600">Đang tải...</p>
                        </div>
                    </div>
                )}
                <div className="p-4 sm:p-6 lg:p-8 mt-16 md:mt-0">
                    {activeTab === 'DASHBOARD' && (
                        <>
                            <h1 className="text-2xl font-bold text-slate-800 mb-8">Tổng Quan</h1>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-sm font-medium text-slate-500">Doanh Thu</h3>
                                        <DollarSign className="w-5 h-5 text-green-500" />
                                    </div>
                                    <p className="text-3xl font-bold text-slate-900">{totalRevenue.toLocaleString()} đ</p>
                                    <p className="text-xs text-slate-400 mt-2">Tổng doanh thu từ {orders.length} đơn hàng</p>
                                </div>
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-sm font-medium text-slate-500">Tổng Sản Phẩm</h3>
                                        <Package className="w-5 h-5 text-blue-500" />
                                    </div>
                                    <p className="text-3xl font-bold text-slate-900">{products.length}</p>
                                    <p className="text-xs text-slate-400 mt-2">Trong kho</p>
                                </div>
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-sm font-medium text-slate-500">Người Dùng</h3>
                                        <Users className="w-5 h-5 text-purple-500" />
                                    </div>
                                    <p className="text-3xl font-bold text-slate-900">{users.length}</p>
                                    <p className="text-xs text-green-600 mt-2 flex items-center"><TrendingUp className="w-3 h-3 mr-1" /> +5% người dùng mới</p>
                                </div>
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden">
                                    {lowStockProducts.length > 0 && <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full animate-ping m-4"></div>}
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-sm font-medium text-slate-500">Cảnh Báo Hết Hàng</h3>
                                        <AlertTriangle className={`w-5 h-5 ${lowStockProducts.length > 0 ? 'text-red-500' : 'text-slate-300'}`} />
                                    </div>
                                    <p className={`text-3xl font-bold ${lowStockProducts.length > 0 ? 'text-red-600' : 'text-slate-900'}`}>{lowStockProducts.length}</p>
                                    <p className="text-xs text-slate-400 mt-2">Sản phẩm dưới định mức</p>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-8">
                                <h3 className="text-lg font-bold text-slate-800 mb-4">Phân Tích Doanh Thu</h3>
                                <div style={{ width: '100%', height: 300 }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={salesData}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                            <YAxis axisLine={false} tickLine={false} />
                                            <Tooltip cursor={{ fill: '#f1f5f9' }} />
                                            <Bar dataKey="sales" fill="#e11d48" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                                {/* Top Selling Products */}
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                                        <TrendingUp className="w-5 h-5 mr-2 text-brand-500" /> Sản Phẩm Bán Chạy
                                    </h3>
                                    <div className="space-y-4">
                                        {topSellingProducts.map((product, index) => (
                                            <div key={index} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg transition-colors border border-transparent hover:border-slate-100">
                                                <div className="flex items-center">
                                                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 mr-3 text-xs">
                                                        #{index + 1}
                                                    </div>
                                                    <img src={product.image} className="w-10 h-10 rounded-md object-cover mr-3 bg-slate-100" />
                                                    <div>
                                                        <p className="font-medium text-slate-900 text-sm line-clamp-1">{product.name}</p>
                                                        <p className="text-xs text-slate-500">{product.brand}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-bold text-slate-900">{product.sold}</p>
                                                    <p className="text-[10px] text-slate-400 uppercase">Đã bán</p>
                                                </div>
                                            </div>
                                        ))}
                                        {topSellingProducts.length === 0 && <p className="text-center text-slate-400 py-4 text-sm">Chưa có dữ liệu bán hàng</p>}
                                    </div>
                                </div>

                                {/* Recent Orders */}
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                                        <ShoppingBag className="w-5 h-5 mr-2 text-blue-500" /> Đơn Hàng Gần Đây
                                    </h3>
                                    <div className="space-y-3">
                                        {recentOrders.map((order) => (
                                            <div key={order.id} className="flex items-center justify-between p-3 border border-slate-100 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => { setSelectedOrderId(order.id); setIsOrderDetailModalOpen(true); }}>
                                                <div>
                                                    <div className="flex items-center mb-1">
                                                        <span className="font-mono text-xs font-bold text-slate-700 mr-2">#{order.id}</span>
                                                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${order.status === 'Processing' ? 'bg-blue-100 text-blue-700' :
                                                            order.status === 'Shipped' ? 'bg-orange-100 text-orange-700' :
                                                                order.status === 'Delivered' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                                            }`}>
                                                            {order.status === 'Processing' ? 'Đang xử lý' : order.status === 'Shipped' ? 'Đã giao' : order.status === 'Delivered' ? 'Hoàn tất' : 'Đã hủy'}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-500">{new Date(order.date).toLocaleDateString('vi-VN')} • {order.items.length} sản phẩm</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-bold text-brand-600 text-sm">{order.total.toLocaleString()} đ</p>
                                                </div>
                                            </div>
                                        ))}
                                        {recentOrders.length === 0 && <p className="text-center text-slate-400 py-4 text-sm">Chưa có đơn hàng nào</p>}
                                    </div>
                                </div>
                            </div>

                        </>
                    )}


                    {activeTab === 'PRODUCTS' && (
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-4 sm:px-6 py-4 border-b border-slate-100">
                                <h3 className="text-lg font-bold text-slate-800 mb-3 sm:mb-0">Kho Sản Phẩm</h3>
                                <div className="flex flex-col sm:flex-row gap-2 sm:gap-2 sm:items-center sm:justify-between">
                                    <div className="relative flex-1 sm:max-w-xs">
                                        <input
                                            type="text"
                                            placeholder="Tìm kiếm sản phẩm..."
                                            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-brand-500"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                    </div>
                                    <button
                                        onClick={handleAddProduct}
                                        className="w-full sm:w-auto bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center"
                                    >
                                        <Plus className="w-4 h-4 mr-2" /> Thêm Sản Phẩm
                                    </button>
                                </div>
                            </div>
                            {/* Desktop Table */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="w-full text-left text-sm text-slate-600">
                                    <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500">
                                        <tr>
                                            <th className="px-6 py-4">Tên Sản Phẩm</th><th className="px-6 py-4">Thương Hiệu</th><th className="px-6 py-4">Giá</th><th className="px-6 py-4">Kho</th><th className="px-6 py-4 text-right">Hành Động</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).map((product) => (
                                            <tr key={product.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-6 py-4 font-medium text-slate-900 flex items-center"><img src={product.image} className="w-8 h-8 rounded-md mr-3 object-cover" />{product.name}</td>
                                                <td className="px-6 py-4">{product.brand}</td>
                                                <td className="px-6 py-4">{product.price.toLocaleString()} đ</td>
                                                <td className="px-6 py-4">{product.stock <= (product.lowStockThreshold || 10) ? (<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 animate-pulse"><AlertCircle className="w-3 h-3 mr-1" />{product.stock} (Thấp)</span>) : (<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">{product.stock} cái</span>)}</td>
                                                <td className="px-6 py-4 text-right space-x-2">
                                                    <button onClick={() => handleEditProduct(product)} className="inline-flex items-center text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md transition-colors text-xs font-bold"><Edit className="w-3 h-3 mr-1" /> Sửa</button>
                                                    <button onClick={() => handleDeleteProduct(product.id)} className="inline-flex items-center text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-md transition-colors text-xs font-bold"><Trash2 className="w-3 h-3 mr-1" /> Xóa</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile Cards */}
                            <div className="md:hidden divide-y divide-slate-100">
                                {products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).map((product) => (
                                    <div key={product.id} className="p-4 hover:bg-slate-50 transition-colors">
                                        <div className="flex items-start space-x-3 mb-3">
                                            <img src={product.image} className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-bold text-slate-900 text-sm mb-1">{product.name}</h4>
                                                <p className="text-xs text-slate-500">{product.brand}</p>
                                                <p className="text-brand-600 font-bold mt-1">{product.price.toLocaleString()} đ</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-xs text-slate-500">Kho:</span>
                                            {product.stock <= (product.lowStockThreshold || 10) ? (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800">
                                                    <AlertCircle className="w-3 h-3 mr-1" />{product.stock} (Thấp)
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                    {product.stock} cái
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={() => handleEditProduct(product)}
                                                className="flex-1 inline-flex items-center justify-center text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-md transition-colors text-xs font-bold"
                                            >
                                                <Edit className="w-3 h-3 mr-1" /> Sửa
                                            </button>
                                            <button
                                                onClick={() => handleDeleteProduct(product.id)}
                                                className="flex-1 inline-flex items-center justify-center text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-2 rounded-md transition-colors text-xs font-bold"
                                            >
                                                <Trash2 className="w-3 h-3 mr-1" /> Xóa
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'ORDERS' && (
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                                <h3 className="text-lg font-bold text-slate-800">Quản Lý Đơn Hàng</h3>
                                <button onClick={() => {
                                    const exportData = orders.map(o => ({
                                        id: o.id,
                                        date: o.date,
                                        total: o.total,
                                        status: o.status,
                                        items: o.items.length,
                                        customer: users.find(u => u.id === o.userId)?.name || 'N/A'
                                    }));
                                    exportToCSV(exportData, `orders_${new Date().toISOString().split('T')[0]}`);
                                }} className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-colors">
                                    <FileDown className="w-4 h-4 mr-2" /> Xuất Excel
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm text-slate-600">
                                    <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500">
                                        <tr>
                                            <th className="px-6 py-4">Mã Đơn</th><th className="px-6 py-4">Khách Hàng</th><th className="px-6 py-4">Sản Phẩm</th><th className="px-6 py-4">Giao Hàng</th><th className="px-6 py-4">Ngày Đặt</th><th className="px-6 py-4">Tổng Tiền</th><th className="px-6 py-4">Trạng Thái</th><th className="px-6 py-4 text-right">Cập Nhật</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {orders.map((order) => {
                                            const orderUser = users.find(u => u.id === order.userId);
                                            return (
                                                <tr key={order.id} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={(e) => {
                                                    // Prevent modal open when clicking selects or buttons
                                                    if ((e.target as HTMLElement).tagName === 'SELECT') return;
                                                    setSelectedOrderId(order.id);
                                                    setIsOrderDetailModalOpen(true);
                                                }}>
                                                    <td className="px-6 py-4 font-mono font-bold text-slate-700">#{order.id}</td>
                                                    <td className="px-6 py-4"><p className="font-medium text-slate-900">{orderUser?.name || 'Unknown'}</p></td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex -space-x-2 overflow-hidden">
                                                            {order.items.slice(0, 3).map((item, idx) => (
                                                                <img key={idx} className="inline-block h-8 w-8 rounded-full ring-2 ring-white border border-slate-200 object-cover" src={item.image} alt={item.name} title={item.name} />
                                                            ))}
                                                            {order.items.length > 3 && (
                                                                <div className="h-8 w-8 rounded-full ring-2 ring-white bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">+{order.items.length - 3}</div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        {order.shippingMethod === 'EXPRESS' ? (
                                                            <span className="inline-flex items-center px-2 py-1 rounded-lg text-xs font-bold bg-yellow-50 text-yellow-700 border border-yellow-200"><strong className="mr-1">⚡</strong> Hoả Tốc</span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-2 py-1 rounded-lg text-xs font-bold bg-slate-50 text-slate-600 border border-slate-200">Tiêu Chuẩn</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                                                        {order.date && !isNaN(new Date(order.date).getTime()) ? new Date(order.date).toLocaleDateString('vi-VN') : 'N/A'}
                                                    </td>
                                                    <td className="px-6 py-4 font-bold text-slate-900">{order.total.toLocaleString()} đ</td>
                                                    <td className="px-6 py-4"><span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${order.status === 'Processing' ? 'bg-blue-100 text-blue-800' : order.status === 'Shipped' ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'}`}>{order.status}</span></td>
                                                    <td className="px-6 py-4 text-right"><select value={order.status} onChange={(e) => updateOrderStatus(order.id, e.target.value as any)} className="text-xs font-bold rounded-full px-3 py-1 bg-white border border-slate-200 cursor-pointer hover:border-brand-500 transition-colors"><option value="Processing">Đang xử lý</option><option value="Shipped">Đã giao</option><option value="Delivered">Đã nhận</option></select></td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'PAYMENTS' && (
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                                <h3 className="text-lg font-bold text-slate-800">Lịch Sử Thanh Toán QR</h3>
                                <div className="flex space-x-2">
                                    <div className="relative">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                        <input
                                            type="text"
                                            placeholder="Tìm theo Mã GD..."
                                            className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-brand-500 w-64"
                                        // Optional: Local search filter for Order Code if needed, but for now filtering by User is main request
                                        />
                                    </div>
                                    <select
                                        value={paymentFilterUser}
                                        onChange={(e) => setPaymentFilterUser(e.target.value)}
                                        className="border border-slate-200 rounded-lg text-sm p-2 outline-none focus:border-brand-500"
                                    >
                                        <option value="">Tất cả người dùng</option>
                                        {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm text-slate-600">
                                    <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500">
                                        <tr>
                                            <th className="px-6 py-4">Mã GD</th>
                                            <th className="px-6 py-4">Người Dùng</th>
                                            <th className="px-6 py-4">Mô Tả</th>
                                            <th className="px-6 py-4 text-right">Số Tiền</th>
                                            <th className="px-6 py-4 text-center">Trạng Thái</th>
                                            <th className="px-6 py-4 text-right">Thời Gian</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredPayments.map((payment) => (
                                            <tr key={payment.orderCode} className="hover:bg-slate-50">
                                                <td className="px-6 py-4 font-mono font-bold text-slate-700">#{payment.orderCode}</td>
                                                <td className="px-6 py-4">
                                                    <div className="font-bold text-slate-900">{payment.userName || 'N/A'}</div>
                                                    <div className="text-xs text-slate-400">{payment.userEmail}</div>
                                                </td>
                                                <td className="px-6 py-4">{payment.description}</td>
                                                <td className="px-6 py-4 text-right font-bold text-slate-900">{Number(payment.amount).toLocaleString()} đ</td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${payment.status === 'PAID' || payment.status === '00' ? 'bg-green-100 text-green-800' :
                                                        payment.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                                            'bg-red-100 text-red-800'
                                                        }`}>
                                                        {payment.status === '00' ? 'PAID' : payment.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right text-xs text-slate-500">
                                                    {new Date(payment.created_at || payment.createdAt).toLocaleString('vi-VN')}
                                                </td>
                                            </tr>
                                        ))}
                                        {filteredPayments.length === 0 && (
                                            <tr><td colSpan={6} className="text-center py-8 text-slate-400">Không có dữ liệu thanh toán</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'CUSTOMERS' && (
                        <div className="space-y-6">
                            {/* User Distribution Stats */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-sm font-medium text-slate-500">Tổng Cơ Sở Dữ Liệu</h3>
                                        <Users className="w-5 h-5 text-slate-400" />
                                    </div>
                                    <p className="text-3xl font-bold text-slate-900">{users.length}</p>
                                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
                                        <div className="bg-brand-500 h-full w-full"></div>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-sm font-medium text-slate-500">Quản Trị Viên</h3>
                                        <Shield className="w-5 h-5 text-purple-500" />
                                    </div>
                                    <p className="text-3xl font-bold text-purple-700">{adminCount}</p>
                                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
                                        <div className="bg-purple-500 h-full" style={{ width: `${(adminCount / users.length) * 100}%` }}></div>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-sm font-medium text-slate-500">Người Dùng Thường</h3>
                                        <UserIcon className="w-5 h-5 text-blue-500" />
                                    </div>
                                    <p className="text-3xl font-bold text-blue-700">{userCount}</p>
                                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
                                        <div className="bg-blue-500 h-full" style={{ width: `${(userCount / users.length) * 100}%` }}></div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <h3 className="text-lg font-bold text-slate-800">Quản Lý Tài Khoản</h3>
                                    <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="Tên hoặc Email..."
                                                className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-brand-500 w-full sm:w-64"
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                        </div>
                                        <div className="relative">
                                            <select
                                                className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-brand-500 bg-white appearance-none w-full sm:w-44 font-medium text-slate-700"
                                                value={roleFilter}
                                                onChange={(e) => setRoleFilter(e.target.value as any)}
                                            >
                                                <option value="ALL">Tất Cả Vai Trò</option>
                                                <option value="ADMIN">Chỉ Admin</option>
                                                <option value="USER">Chỉ User</option>
                                            </select>
                                            <Filter className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                        </div>
                                    </div>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm text-slate-600">
                                        <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500">
                                            <tr>
                                                <th className="px-6 py-4">Định Danh</th>
                                                <th className="px-6 py-4">Vai Trò</th>
                                                <th className="px-6 py-4">Trạng Thái Bảo Mật</th>
                                                <th className="px-6 py-4 text-right">Kiểm Soát Truy Cập</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {filteredUsers.map((user) => (
                                                <tr key={user.id} className={`hover:bg-slate-50 transition-colors ${user.id === currentUser?.id ? 'bg-brand-50/30' : ''}`}>
                                                    <td className="px-6 py-4 font-medium text-slate-900 flex items-center">
                                                        <div className="relative">
                                                            <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full mr-3 border-2 border-slate-200" />
                                                            {user.id === currentUser?.id && (
                                                                <div className="absolute -bottom-1 -right-1 bg-brand-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full border border-white shadow-sm">
                                                                    BẠN
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <p className="font-bold flex items-center">
                                                                {user.name}
                                                            </p>
                                                            <p className="text-slate-400 text-xs font-normal">{user.email}</p>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border shadow-sm ${user.role === 'ADMIN'
                                                            ? 'bg-purple-50 text-purple-700 border-purple-200'
                                                            : 'bg-blue-50 text-blue-700 border-blue-200'
                                                            }`}>
                                                            {user.role === 'ADMIN' ? (
                                                                <><Shield className="w-3.5 h-3.5 mr-1.5" /> Quản Trị Viên</>
                                                            ) : (
                                                                <><UserIcon className="w-3.5 h-3.5 mr-1.5" /> Người Dùng</>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full flex items-center w-fit text-[10px] font-black uppercase tracking-widest">
                                                            <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5 animate-pulse"></div>
                                                            Đang Hoạt Động
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        {user.id !== currentUser?.id ? (
                                                            <button
                                                                onClick={() => handleToggleRole(user.id, user.role)}
                                                                className="inline-flex items-center px-4 py-2 border-2 border-slate-200 text-slate-600 bg-white hover:bg-slate-50 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-sm hover:shadow-md active:scale-95"
                                                            >
                                                                {user.role === 'ADMIN' ? <UserX className="w-4 h-4 mr-2" /> : <UserCheck className="w-4 h-4 mr-2" />}
                                                                {user.role === 'ADMIN' ? 'Gỡ Admin' : 'Thăng Admin'}
                                                            </button>
                                                        ) : (
                                                            <span className="text-xs text-slate-400 italic flex items-center justify-end font-medium">
                                                                <Lock className="w-3.5 h-3.5 mr-1.5 opacity-50" /> Hệ Thống Khóa
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                            {filteredUsers.length === 0 && (
                                                <tr>
                                                    <td colSpan={4} className="px-6 py-12 text-center text-slate-400 font-medium italic">
                                                        Không tìm thấy người dùng nào phù hợp.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'BLINDBAGS' && (
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                                <h3 className="text-lg font-bold text-slate-800">Quản Lý Túi Mù</h3>
                                <button onClick={handleAddBlindBag} className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center">
                                    <Plus className="w-4 h-4 mr-2" /> Túi Mù Mới
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm text-slate-600">
                                    <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500">
                                        <tr>
                                            <th className="px-6 py-4">Tên Túi</th><th className="px-6 py-4">Giá</th><th className="px-6 py-4">Số Lượng</th><th className="px-6 py-4">Tỷ Lệ Rơi</th><th className="px-6 py-4 text-right">Hành Động</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {blindBags.map((bag) => (
                                            <tr key={bag.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-6 py-4 font-medium text-slate-900 flex items-center"><img src={bag.image} className="w-10 h-10 rounded-md mr-3 object-cover bg-slate-100" />{bag.name}</td>
                                                <td className="px-6 py-4 font-medium text-brand-600">{bag.price.toLocaleString()} đ</td>
                                                <td className="px-6 py-4"><span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bag.stock > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{bag.stock} cái</span></td>
                                                <td className="px-6 py-4 text-xs">
                                                    {bag.dropRates && (
                                                        <div className="flex space-x-2">
                                                            <span className="text-yellow-600 font-bold" title="Legendary">{bag.dropRates[Rarity.S]}%</span>
                                                            <span className="text-purple-600 font-bold" title="Epic">{bag.dropRates[Rarity.A]}%</span>
                                                            <span className="text-blue-600 font-bold" title="Rare">{bag.dropRates[Rarity.B]}%</span>
                                                            <span className="text-slate-500 font-bold" title="Common">{bag.dropRates[Rarity.C]}%</span>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right space-x-2">
                                                    <button onClick={() => handleSimulate(bag)} className="inline-flex items-center px-2 py-1 bg-green-50 text-green-700 rounded-md hover:bg-green-100 transition-colors text-xs font-bold mr-2"><PlayCircle className="w-3 h-3 mr-1" /> Thử Nghiệm</button>
                                                    <button onClick={() => handleEditBlindBag(bag)} className="text-blue-600 hover:text-blue-800 p-1"><Edit className="w-4 h-4" /></button>
                                                    <button onClick={() => handleDeleteBlindBag(bag.id)} className="text-red-600 hover:text-red-800 p-1"><Trash2 className="w-4 h-4" /></button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}



                    {activeTab === 'PROMOTIONS' && (
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                                <h3 className="text-lg font-bold text-slate-800">Quản Lý Khuyến Mãi</h3>
                                <button onClick={() => setIsCouponModalOpen(true)} className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center">
                                    <Plus className="w-4 h-4 mr-2" /> Tạo Mã Mới
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm text-slate-600">
                                    <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500">
                                        <tr>
                                            <th className="px-6 py-4">Mã Code</th>
                                            <th className="px-6 py-4">Giảm Giá</th>
                                            <th className="px-6 py-4">Hạn Dùng</th>
                                            <th className="px-6 py-4">Lượt Dùng</th>
                                            <th className="px-6 py-4">Trạng Thái</th>
                                            <th className="px-6 py-4 text-right">Hành Động</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {coupons.map(coupon => (
                                            <tr key={coupon.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-6 py-4 font-mono font-bold text-brand-600">{coupon.code}</td>
                                                <td className="px-6 py-4 font-bold">
                                                    {coupon.type === 'percent' ? `${coupon.discount}%` : `${Number(coupon.discount || 0).toLocaleString()} đ`}
                                                </td>
                                                <td className="px-6 py-4">{coupon.expiryDate}</td>
                                                <td className="px-6 py-4">{coupon.usageCount}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${coupon.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}`}>
                                                        {coupon.isActive ? 'Hoạt Động' : 'Vô Hiệu'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right space-x-2">
                                                    <button onClick={() => toggleCouponStatus(coupon.id)} className="text-slate-400 hover:text-brand-600 transition-colors" title="Toggle Status">
                                                        {coupon.isActive ? <Lock className="w-4 h-4" /> : <CheckSquare className="w-4 h-4" />}
                                                    </button>
                                                    <button onClick={() => deleteCoupon(coupon.id)} className="text-slate-400 hover:text-red-600 transition-colors" title="Delete">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {coupons.length === 0 && (
                                            <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-400">Chưa có mã khuyến mãi nào.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'SETTINGS' && (
                        <div className="space-y-6 max-w-4xl">
                            {/* CMS Section */}
                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="px-6 py-4 border-b border-slate-100">
                                    <h3 className="text-lg font-bold text-slate-800 flex items-center">
                                        <ImageIcon className="w-5 h-5 mr-2 text-brand-600" /> Quản Lý Trang Chủ
                                    </h3>
                                </div>
                                <div className="p-6 space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-2">Ảnh Banners (Nhiều Ảnh)</label>

                                        {/* Image List */}
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                            {bannerImages.map((img, idx) => (
                                                <div key={idx} className="relative group aspect-video rounded-lg overflow-hidden border border-slate-200">
                                                    <img src={img} alt={`Banner ${idx}`} className="w-full h-full object-cover" />
                                                    <button
                                                        onClick={() => removeBannerImage(idx)}
                                                        className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                    <div className="absolute bottom-2 left-2 bg-black/50 text-white text-[10px] px-2 py-0.5 rounded-full">#{idx + 1}</div>
                                                </div>
                                            ))}

                                            {/* Upload Button */}
                                            <div
                                                onClick={() => bannerFileInputRef.current?.click()}
                                                className="aspect-video rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:border-brand-500 hover:bg-brand-50 transition-colors"
                                            >
                                                <ImagePlus className="w-6 h-6 text-slate-400 mb-1" />
                                                <span className="text-xs text-slate-500 font-medium">Thêm Ảnh</span>
                                            </div>
                                            <input
                                                type="file"
                                                ref={bannerFileInputRef}
                                                className="hidden"
                                                accept="image/*"
                                                multiple
                                                onChange={handleBannerFileUpload}
                                            />
                                        </div>

                                        {/* URL Input Fallback */}
                                        <div className="flex space-x-2">
                                            <input
                                                type="text"
                                                placeholder="Hoặc nhập URL ảnh..."
                                                className="flex-1 border-gray-300 rounded-lg p-2.5 border text-sm"
                                                value={newBannerUrl}
                                                onChange={e => setNewBannerUrl(e.target.value)}
                                            />
                                            <button
                                                onClick={addBannerUrl}
                                                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm font-bold border border-slate-200"
                                            >
                                                Thêm
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Tiêu Đề Chính (Slogan)</label>
                                            <input type="text" className="w-full border-gray-300 rounded-lg p-2.5 border" value={heroTitle} onChange={e => setHeroTitle(e.target.value)} />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Mô Tả Phụ</label>
                                            <input type="text" className="w-full border-gray-300 rounded-lg p-2.5 border" value={heroSubtitle} onChange={e => setHeroSubtitle(e.target.value)} />
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <button onClick={() => {
                                            updateSiteConfig({
                                                bannerImages: bannerImages,
                                                heroTitle: heroTitle,
                                                heroSubtitle: heroSubtitle
                                            });
                                            alert('Đã cập nhật giao diện trang chủ!');
                                        }} className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-lg shadow-brand-200">
                                            Lưu Thay Đổi
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Announcements Section */}
                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="px-6 py-4 border-b border-slate-100">
                                    <h3 className="text-lg font-bold text-slate-800 flex items-center">
                                        <Megaphone className="w-5 h-5 mr-2 text-blue-600" /> Thông Báo Hệ Thống
                                    </h3>
                                </div>
                                <div className="p-6">
                                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6">
                                        <p className="text-xs text-slate-500 mb-2 font-bold uppercase tracking-wider">Trạng Thái Hiện Tại:</p>
                                        {announcement && announcement.isActive ? (
                                            <div className="flex justify-between items-center">
                                                <span className={`text-sm font-bold ${announcement.type === 'WARNING' ? 'text-red-600' : 'text-green-600'}`}>
                                                    📢 {announcement.message}
                                                </span>
                                                <button onClick={() => setAnnouncement(null)} className="text-xs text-red-500 hover:underline font-bold">Tắt Thông Báo</button>
                                            </div>
                                        ) : (
                                            <p className="text-sm text-slate-400 italic">Không có thông báo nào đang chạy.</p>
                                        )}
                                    </div>

                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Nội Dung Thông Báo</label>
                                            <input type="text" className="w-full border-gray-300 rounded-lg p-2.5 border" placeholder="Ví dụ: Bảo trì hệ thống lúc 12h..." value={announcementText} onChange={e => setAnnouncementText(e.target.value)} />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Loại Thông Báo</label>
                                            <select className="w-full border-gray-300 rounded-lg p-2.5 border bg-white" value={announcementType} onChange={e => setAnnouncementType(e.target.value as any)}>
                                                <option value="INFO">Thông Tin (Xanh Dương)</option>
                                                <option value="SUCCESS">Thành Công (Xanh Lá)</option>
                                                <option value="WARNING">Cảnh Báo (Đỏ)</option>
                                            </select>
                                        </div>
                                        <div className="flex justify-end">
                                            <button onClick={() => {
                                                if (!announcementText) return;
                                                setAnnouncement({
                                                    id: Date.now().toString(),
                                                    message: announcementText,
                                                    type: announcementType,
                                                    isActive: true
                                                });
                                                setAnnouncementText('');
                                                alert('Đã phát thông báo!');
                                            }} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-lg shadow-blue-200">
                                                Phát Thông Báo
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Shipping Config Section */}
                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="px-6 py-4 border-b border-slate-100">
                                    <h3 className="text-lg font-bold text-slate-800 flex items-center">
                                        <Truck className="w-5 h-5 mr-2 text-green-600" /> Cấu Hình Vận Chuyển
                                    </h3>
                                </div>
                                <div className="p-6 space-y-6">
                                    {/* Cart/Checkout Shipping */}
                                    <div>
                                        <h4 className="text-sm font-bold text-slate-700 mb-3 flex items-center">
                                            <ShoppingBag className="w-4 h-4 mr-2 text-brand-600" />
                                            Phí Vận Chuyển - Mua Hàng Thường
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 mb-1">Phí Tiêu Chuẩn</label>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        className="w-full border-gray-300 rounded-lg p-2.5 border pl-9"
                                                        value={shippingForm.cartStandardFee}
                                                        onChange={e => setShippingForm({ ...shippingForm, cartStandardFee: Number(e.target.value) })}
                                                    />
                                                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₫</span>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 mb-1">Phí Hoả Tốc</label>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        className="w-full border-gray-300 rounded-lg p-2.5 border pl-9"
                                                        value={shippingForm.cartExpressFee}
                                                        onChange={e => setShippingForm({ ...shippingForm, cartExpressFee: Number(e.target.value) })}
                                                    />
                                                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₫</span>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 mb-1">Ngưỡng Freeship</label>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        className="w-full border-gray-300 rounded-lg p-2.5 border pl-9"
                                                        value={shippingForm.freeShippingThreshold}
                                                        onChange={e => setShippingForm({ ...shippingForm, freeShippingThreshold: Number(e.target.value) })}
                                                    />
                                                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₫</span>
                                                </div>
                                                <p className="text-xs text-slate-500 mt-1">Giá trị đơn hàng tối thiểu</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="h-px bg-slate-200"></div>

                                    {/* Warehouse Shipping */}
                                    <div>
                                        <h4 className="text-sm font-bold text-slate-700 mb-3 flex items-center">
                                            <Package className="w-4 h-4 mr-2 text-purple-600" />
                                            Phí Vận Chuyển - Từ Kho Ảo (Túi Mù)
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 mb-1">Phí Tiêu Chuẩn</label>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        className="w-full border-gray-300 rounded-lg p-2.5 border pl-9"
                                                        value={shippingForm.warehouseStandardFee}
                                                        onChange={e => setShippingForm({ ...shippingForm, warehouseStandardFee: Number(e.target.value) })}
                                                    />
                                                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₫</span>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 mb-1">Phí Hoả Tốc</label>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        className="w-full border-gray-300 rounded-lg p-2.5 border pl-9"
                                                        value={shippingForm.warehouseExpressFee}
                                                        onChange={e => setShippingForm({ ...shippingForm, warehouseExpressFee: Number(e.target.value) })}
                                                    />
                                                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₫</span>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 mb-1">Ngưỡng Freeship</label>
                                                <input
                                                    type="number"
                                                    className="w-full border-gray-300 rounded-lg p-2.5 border"
                                                    value={shippingForm.warehouseFreeShippingThreshold}
                                                    onChange={e => setShippingForm({ ...shippingForm, warehouseFreeShippingThreshold: Number(e.target.value) })}
                                                />
                                                <p className="text-xs text-slate-500 mt-1">Số lượng vật phẩm tối thiểu</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-end">
                                        <button onClick={() => {
                                            updateSiteConfig({
                                                shippingConfig: shippingForm
                                            });
                                            alert('Đã cập nhật cấu hình vận chuyển!');
                                        }} className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-lg shadow-green-200">
                                            Lưu Cấu Hình
                                        </button>
                                    </div>
                                </div>
                            </div>


                            {/* Pity System Config Section */}
                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="px-6 py-4 border-b border-slate-100">
                                    <h3 className="text-lg font-bold text-slate-800 flex items-center">
                                        <Dices className="w-5 h-5 mr-2 text-yellow-600" /> Cấu Hình Tiến Trình May Mắn (PvP)
                                    </h3>
                                </div>
                                <div className="p-6 space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Giới Hạn Pity (Số lần mở tối đa)</label>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    className="w-full border-gray-300 rounded-lg p-2.5 border"
                                                    value={pityForm.maxPity}
                                                    onChange={e => setPityForm({ ...pityForm, maxPity: Number(e.target.value) })}
                                                />
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1">Người dùng chắc chắn nhận được vật phẩm hiếm sau số lần này.</p>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Độ Hiếm Đảm Bảo</label>
                                            <select
                                                className="w-full border-gray-300 rounded-lg p-2.5 border bg-white"
                                                value={pityForm.guaranteedRarity}
                                                onChange={e => setPityForm({ ...pityForm, guaranteedRarity: e.target.value as Rarity })}
                                            >
                                                {Object.values(Rarity).map(r => (
                                                    <option key={r} value={r}>{r}</option>
                                                ))}
                                            </select>
                                            <p className="text-xs text-slate-500 mt-1">Loại vật phẩm sẽ nhận được khi kích hoạt Pity.</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <button onClick={() => {
                                            updateSiteConfig({
                                                pitySystem: pityForm
                                            });
                                            alert('Đã cập nhật cấu hình may mắn!');
                                        }} className="bg-yellow-600 hover:bg-yellow-700 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-lg shadow-yellow-200">
                                            Lưu Cấu Hình May Mắn
                                        </button>
                                    </div>
                                </div>
                            </div>

                        </div>
                    )}
                </div>
            </div>

            {/* Product Modal */}
            {
                isProductModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                            <div className="flex justify-between items-center p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
                                <h2 className="text-xl font-bold text-slate-800">{editingProduct ? 'Sửa Sản Phẩm' : 'Thêm Sản Phẩm Mới'}</h2>
                                <button onClick={() => setIsProductModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
                            </div>
                            <form onSubmit={handleProductSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                                <div className="grid grid-cols-1 gap-4 sm:gap-6">
                                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Tên Sản Phẩm</label><input type="text" required className="w-full border-gray-300 rounded-lg p-2.5 border" value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} /></div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div><label className="block text-sm font-medium text-slate-700 mb-1">Thương Hiệu</label><input type="text" required className="w-full border-gray-300 rounded-lg p-2.5 border" value={productForm.brand} onChange={e => setProductForm({ ...productForm, brand: e.target.value })} /></div>
                                        <div><label className="block text-sm font-medium text-slate-700 mb-1">Giá</label><input type="number" required className="w-full border-gray-300 rounded-lg p-2.5 border" value={productForm.price} onChange={e => setProductForm({ ...productForm, price: Number(e.target.value) })} /></div>
                                    </div>

                                    {/* New Fields */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div><label className="block text-sm font-medium text-slate-700 mb-1">Danh Mục</label>
                                            <select className="w-full border-gray-300 rounded-lg p-2.5 border bg-white" value={productForm.category} onChange={e => setProductForm({ ...productForm, category: e.target.value as ProductCategory })}>
                                                {Object.values(ProductCategory).map(c => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </div>
                                        <div><label className="block text-sm font-medium text-slate-700 mb-1">Độ Hiếm (Cho Túi Mù)</label>
                                            <select className="w-full border-gray-300 rounded-lg p-2.5 border bg-white" value={productForm.rarity} onChange={e => setProductForm({ ...productForm, rarity: e.target.value as Rarity })}>
                                                {Object.values(Rarity).map(r => <option key={r} value={r}>{r}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div><label className="block text-sm font-medium text-slate-700 mb-1">Tồn Kho</label><input type="number" required className="w-full border-gray-300 rounded-lg p-2.5 border" value={productForm.stock} onChange={e => setProductForm({ ...productForm, stock: Number(e.target.value) })} /></div>
                                        <div><label className="block text-sm font-medium text-slate-700 mb-1">Ngưỡng Báo Động</label><input type="number" required className="w-full border-gray-300 rounded-lg p-2.5 border" value={productForm.lowStockThreshold} onChange={e => setProductForm({ ...productForm, lowStockThreshold: Number(e.target.value) })} /></div>
                                    </div>

                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-2">Loại Da Phù Hợp</label>
                                        <div className="flex flex-wrap gap-3">
                                            {Object.values(SkinType).filter(t => t !== SkinType.ALL).map(type => (
                                                <label key={type} className="flex items-center space-x-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-100">
                                                    <input
                                                        type="checkbox"
                                                        checked={productForm.skinType?.includes(type)}
                                                        onChange={(e) => {
                                                            const current = productForm.skinType || [];
                                                            if (e.target.checked) setProductForm({ ...productForm, skinType: [...current, type] });
                                                            else setProductForm({ ...productForm, skinType: current.filter(t => t !== type) });
                                                        }}
                                                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                                                    />
                                                    <span className="text-sm text-slate-700">{type}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Mô Tả</label>
                                        <textarea required rows={3} className="w-full border-gray-300 rounded-lg p-2.5 border" value={productForm.description} onChange={e => setProductForm({ ...productForm, description: e.target.value })} />
                                    </div>

                                    {/* Ingredients Parser */}
                                    <div className="col-span-2">
                                        <div className="flex justify-between items-center mb-1">
                                            <label className="block text-sm font-medium text-slate-700">Thành Phần Chính</label>
                                            <span className="text-xs text-slate-400">Format: "Tên thành phần: Mô tả" (mỗi dòng 1 cái)</span>
                                        </div>
                                        <textarea
                                            rows={4}
                                            className="w-full border-gray-300 rounded-lg p-2.5 border font-mono text-sm"
                                            placeholder={`Hyaluronic Acid: Cấp ẩm sâu\nVitamin C: Làm sáng da`}
                                            value={ingredientsText}
                                            onChange={e => {
                                                const text = e.target.value;
                                                setIngredientsText(text);
                                                // Parse ingredients
                                                const ingredients = text.split('\n').filter(line => line.includes(':')).map(line => {
                                                    const [name, ...desc] = line.split(':');
                                                    return { name: name.trim(), description: desc.join(':').trim() };
                                                });
                                                setProductForm({ ...productForm, ingredients });
                                            }}
                                        />
                                    </div>

                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-2">Ảnh Sản Phẩm (Nhiều Ảnh)</label>
                                        <div
                                            onClick={() => productFileInputRef.current?.click()}
                                            className="border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer border-slate-300 hover:border-brand-500 hover:bg-brand-50 transition-all mb-4"
                                        >
                                            <Upload className="w-8 h-8 text-slate-400 mb-2" />
                                            <p className="text-sm text-slate-700 font-medium">Nhấn để chọn nhiều ảnh</p>
                                            <p className="text-xs text-slate-400 mt-1">Hỗ trợ JPG, PNG, GIF</p>
                                            <input
                                                ref={productFileInputRef}
                                                type="file"
                                                multiple
                                                className="hidden"
                                                accept="image/*"
                                                onChange={handleProductImageUpload}
                                            />
                                        </div>

                                        {/* Image Preview Grid */}
                                        {productForm.images && productForm.images.length > 0 && (
                                            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                                                {productForm.images.map((img, idx) => (
                                                    <div key={idx} className="relative group aspect-square">
                                                        <img src={img} className="w-full h-full object-cover rounded-lg border border-slate-200" alt={`Preview ${idx}`} />
                                                        <button
                                                            type="button"
                                                            onClick={() => removeProductImage(idx)}
                                                            className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                                        >
                                                            <X className="w-3.5 h-3.5" />
                                                        </button>
                                                        {idx === 0 && (
                                                            <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded font-bold">Chính</span>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-gray-100 flex justify-end space-x-3">
                                    <button type="button" onClick={() => setIsProductModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 border border-slate-300 rounded-lg">Hủy</button>
                                    <button type="submit" className="px-4 py-2 text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-lg flex items-center shadow-lg"><Save className="w-4 h-4 mr-2" /> Lưu</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }

            {/* Blind Bag Modal */}
            {
                isBlindBagModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                            <div className="flex justify-between items-center p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
                                <h2 className="text-xl font-bold text-slate-800">{editingBlindBag ? 'Sửa Túi Mù' : 'Túi Mù Mới'}</h2>
                                <button onClick={() => setIsBlindBagModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
                            </div>
                            <form onSubmit={handleBlindBagSubmit} className="p-6 space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="col-span-2"><label className="block text-sm font-medium text-slate-700 mb-1">Tên Túi</label><input type="text" required className="w-full border-gray-300 rounded-lg p-2.5 border" value={blindBagForm.name} onChange={e => setBlindBagForm({ ...blindBagForm, name: e.target.value })} /></div>
                                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Giá (VNĐ)</label><input type="number" required className="w-full border-gray-300 rounded-lg p-2.5 border" value={blindBagForm.price} onChange={e => setBlindBagForm({ ...blindBagForm, price: Number(e.target.value) })} /></div>
                                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Tồn Kho Ban Đầu</label><input type="number" required className="w-full border-gray-300 rounded-lg p-2.5 border" value={blindBagForm.stock} onChange={e => setBlindBagForm({ ...blindBagForm, stock: Number(e.target.value) })} /></div>

                                    {/* Drop Rate Configuration */}
                                    <div className="col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                                        <div className="flex items-center justify-between mb-4">
                                            <h4 className="text-sm font-bold text-slate-800 flex items-center">
                                                <Percent className="w-4 h-4 mr-2 text-brand-600" /> Cấu Hình Tỷ Lệ Rơi
                                            </h4>
                                            <div className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm border ${Math.abs(totalDropRate - 100) < 0.001 ? 'bg-green-100 text-green-700 border-green-200' : 'bg-red-100 text-red-700 border-red-200 animate-pulse'}`}>
                                                Tổng: {totalDropRate}% / 100%
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                            {Object.values(Rarity).map(rarity => (
                                                <div key={rarity}>
                                                    <label className={`block text-[10px] font-black uppercase mb-1 ${rarity === Rarity.S ? 'text-yellow-600' :
                                                        rarity === Rarity.A ? 'text-purple-600' :
                                                            rarity === Rarity.B ? 'text-blue-600' : 'text-slate-500'
                                                        }`}>{rarity}</label>
                                                    <div className="relative">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            max="100"
                                                            required
                                                            className="w-full border-slate-300 rounded-lg p-2 border text-sm focus:ring-brand-500 focus:border-brand-500 pr-8"
                                                            value={blindBagForm.dropRates?.[rarity] || 0}
                                                            onChange={e => handleDropRateChange(rarity, e.target.value)}
                                                        />
                                                        <span className="absolute right-2 top-2 text-slate-400 text-xs">%</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {Math.abs(totalDropRate - 100) > 0.001 && (
                                            <p className="mt-3 text-[10px] text-red-500 font-bold flex items-center">
                                                <AlertCircle className="w-3 h-3 mr-1" /> Tổng tỷ lệ rơi của tất cả độ hiếm phải đúng bằng 100%.
                                            </p>
                                        )}
                                    </div>

                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-2">Ảnh Hiển Thị</label>
                                        <div
                                            onClick={() => blindBagFileInputRef.current?.click()}
                                            onDragOver={e => { e.preventDefault(); e.stopPropagation(); }}
                                            onDrop={handleBlindBagImageDrop}
                                            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all ${blindBagForm.image ? 'border-brand-500 bg-brand-50' : 'border-slate-300 hover:border-brand-500 hover:bg-brand-50'
                                                }`}
                                        >
                                            {isImageProcessing ? (
                                                <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
                                            ) : blindBagForm.image ? (
                                                <div className="relative group">
                                                    <img src={blindBagForm.image} className="w-32 h-32 object-cover rounded-lg shadow-md" alt="Bag Preview" />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-lg transition-opacity">
                                                        <Upload className="w-6 h-6 text-white" />
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    <ImageIcon className="w-10 h-10 text-slate-300 mb-2" />
                                                    <p className="text-sm text-slate-500">Nhấn hoặc kéo ảnh để tải lên</p>
                                                </>
                                            )}
                                            <input ref={blindBagFileInputRef} type="file" className="hidden" accept="image/*" onChange={handleBlindBagImageUpload} />
                                        </div>
                                        {imageUploadError && <p className="mt-2 text-xs text-red-500 font-medium">{imageUploadError}</p>}
                                    </div>

                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-3">Vật Phẩm Có Thể Nhận</label>
                                        <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                                            {products.map(product => {
                                                const isSelected = blindBagForm.potentialItems?.includes(product.id);
                                                return (
                                                    <div
                                                        key={product.id}
                                                        onClick={() => toggleProductInBag(product.id)}
                                                        className={`p-3 flex items-center cursor-pointer transition-colors ${isSelected ? 'bg-brand-50/50' : 'hover:bg-slate-50'}`}
                                                    >
                                                        <div className={`w-5 h-5 rounded border-2 mr-3 flex items-center justify-center transition-colors ${isSelected ? 'bg-brand-600 border-brand-600' : 'border-slate-300'}`}>
                                                            {isSelected && <CheckSquare className="w-3.5 h-3.5 text-white" />}
                                                        </div>
                                                        <img src={product.image} className="w-8 h-8 rounded object-cover mr-3" />
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-xs font-bold text-slate-800 truncate">{product.name}</p>
                                                            <p className="text-[10px] text-slate-500">{product.brand}</p>
                                                        </div>
                                                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ml-2 border ${product.rarity === Rarity.S ? 'bg-yellow-50 text-yellow-600 border-yellow-200' :
                                                            product.rarity === Rarity.A ? 'bg-purple-50 text-purple-600 border-purple-200' :
                                                                product.rarity === Rarity.B ? 'bg-blue-50 text-blue-600 border-blue-200' :
                                                                    'bg-slate-50 text-slate-500 border-slate-200'
                                                            }`}>{product.rarity}</span>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>

                                    <div className="col-span-2"><label className="block text-sm font-medium text-slate-700 mb-1">Mô Tả</label><textarea required rows={2} className="w-full border-gray-300 rounded-lg p-2.5 border text-sm" value={blindBagForm.description} onChange={e => setBlindBagForm({ ...blindBagForm, description: e.target.value })} /></div>
                                </div>

                                <div className="pt-4 border-t border-gray-100 flex justify-end space-x-3">
                                    <button type="button" onClick={() => setIsBlindBagModalOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 border border-slate-300 rounded-xl transition-all">Hủy</button>
                                    <button
                                        type="submit"
                                        disabled={Math.abs(totalDropRate - 100) > 0.001}
                                        className={`px-5 py-2.5 text-sm font-black text-white rounded-xl flex items-center shadow-lg transition-all ${Math.abs(totalDropRate - 100) < 0.001
                                            ? 'bg-slate-900 hover:bg-slate-800'
                                            : 'bg-slate-300 cursor-not-allowed grayscale'
                                            }`}
                                    >
                                        <Save className="w-4 h-4 mr-2" /> {editingBlindBag ? 'Cập Nhật Túi' : 'Tạo Túi'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }

            {/* Order Detail Modal */}
            {
                isOrderDetailModalOpen && selectedOrderId && (() => {
                    const selectedOrder = orders.find(o => o.id === selectedOrderId);
                    if (!selectedOrder) return null;

                    return (
                        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
                            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-pop max-h-[90vh] flex flex-col">
                                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                    <div>
                                        <h3 className="text-xl font-bold text-slate-900 flex items-center">
                                            Chi Tiết Đơn Hàng <span className="ml-3 font-mono text-base font-medium text-slate-500">#{selectedOrder.id}</span>
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-1 flex items-center">
                                            <Calendar className="w-3 h-3 mr-1" />
                                            {selectedOrder.date && !isNaN(new Date(selectedOrder.date).getTime()) ? new Date(selectedOrder.date).toLocaleString('vi-VN') : 'Ngày không hợp lệ'}
                                        </p>
                                    </div>
                                    <button onClick={() => setIsOrderDetailModalOpen(false)} className="bg-white p-2 rounded-full shadow-sm border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"><X className="w-5 h-5" /></button>
                                </div>

                                <div className="flex-1 overflow-y-auto p-6">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                        {/* Customer Info */}
                                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                                            <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center uppercase tracking-wider">
                                                <UserIcon className="w-4 h-4 mr-2 text-brand-600" /> Khách Hàng
                                            </h4>
                                            <div className="space-y-3">
                                                {users.find(u => u.id === selectedOrder.userId) ? (
                                                    <>
                                                        <div className="flex items-center">
                                                            <img src={users.find(u => u.id === selectedOrder.userId)?.avatar} className="w-10 h-10 rounded-full mr-3 border-2 border-white shadow-sm" />
                                                            <div>
                                                                <p className="font-bold text-slate-900">{users.find(u => u.id === selectedOrder.userId)?.name}</p>
                                                                <p className="text-xs text-slate-500">{users.find(u => u.id === selectedOrder.userId)?.role === 'ADMIN' ? 'Quản Trị Viên' : 'Thành Viên'}</p>
                                                            </div>
                                                        </div>
                                                        <div className="pt-3 border-t border-slate-200/50 space-y-2">
                                                            <p className="text-xs text-slate-600 flex items-center"><Mail className="w-3.5 h-3.5 mr-2 text-slate-400" /> {users.find(u => u.id === selectedOrder.userId)?.email}</p>
                                                            <p className="text-xs text-slate-600 flex items-center"><Phone className="w-3.5 h-3.5 mr-2 text-slate-400" /> {users.find(u => u.id === selectedOrder.userId)?.phone || 'Chưa cập nhật'}</p>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <p className="text-sm text-slate-500 italic">Thông tin người dùng không khả dụng</p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Shipping Info */}
                                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                                            <div className="flex justify-between items-center mb-4">
                                                <h4 className="text-sm font-bold text-slate-900 flex items-center uppercase tracking-wider">
                                                    <Truck className="w-4 h-4 mr-2 text-blue-600" /> Giao Nhận
                                                </h4>
                                                {!isEditingAddress ? (
                                                    <button onClick={() => {
                                                        setEditAddressForm({
                                                            recipientName: selectedOrder.shippingAddress?.recipientName || '',
                                                            phone: selectedOrder.shippingAddress?.phone || '',
                                                            street: selectedOrder.shippingAddress?.street || '',
                                                            city: selectedOrder.shippingAddress?.city || ''
                                                        });
                                                        setIsEditingAddress(true);
                                                    }} className="text-xs text-brand-600 hover:underline font-bold flex items-center"><Edit className="w-3 h-3 mr-1" /> Sửa</button>
                                                ) : (
                                                    <div className="flex space-x-2">
                                                        <button onClick={() => setIsEditingAddress(false)} className="text-xs text-slate-500 hover:text-slate-700 font-bold">Hủy</button>
                                                        <button onClick={async () => {
                                                            if (!selectedOrderId) return;
                                                            const success = await updateOrderAddress(selectedOrderId, {
                                                                ...editAddressForm,
                                                                id: selectedOrder.shippingAddress?.id || 'temp',
                                                                userId: selectedOrder.userId,
                                                                isDefault: false,
                                                                label: 'Shipping'
                                                            });
                                                            if (success) {
                                                                setIsEditingAddress(false);
                                                                // alert('Đã cập nhật địa chỉ!');
                                                            } else {
                                                                alert('Cập nhật thất bại');
                                                            }
                                                        }} className="text-xs text-green-600 hover:text-green-700 font-bold">Lưu</button>
                                                    </div>
                                                )}
                                            </div>

                                            {isEditingAddress ? (
                                                <div className="space-y-3">
                                                    <input placeholder="Tên người nhận" className="w-full text-xs p-2 border rounded" value={editAddressForm.recipientName} onChange={e => setEditAddressForm({ ...editAddressForm, recipientName: e.target.value })} />
                                                    <input placeholder="Số điện thoại" className="w-full text-xs p-2 border rounded" value={editAddressForm.phone} onChange={e => setEditAddressForm({ ...editAddressForm, phone: e.target.value })} />
                                                    <textarea placeholder="Địa chỉ đường" className="w-full text-xs p-2 border rounded" value={editAddressForm.street} onChange={e => setEditAddressForm({ ...editAddressForm, street: e.target.value })} />
                                                    <input placeholder="Tỉnh / Thành phố" className="w-full text-xs p-2 border rounded" value={editAddressForm.city} onChange={e => setEditAddressForm({ ...editAddressForm, city: e.target.value })} />
                                                </div>
                                            ) : (selectedOrder.shippingAddress ? (
                                                <div className="space-y-3">
                                                    <p className="font-bold text-slate-900 text-sm">{selectedOrder.shippingAddress.recipientName}</p>
                                                    <p className="text-xs text-slate-600 flex items-start leading-relaxed">
                                                        <MapPin className="w-3.5 h-3.5 mr-2 text-slate-400 mt-0.5 shrink-0" />
                                                        {selectedOrder.shippingAddress.street}, {selectedOrder.shippingAddress.city}
                                                    </p>
                                                    <p className="text-xs text-slate-600 flex items-center">
                                                        <Phone className="w-3.5 h-3.5 mr-2 text-slate-400" /> {selectedOrder.shippingAddress.phone}
                                                    </p>
                                                    <div className="pt-2 mt-2 border-t border-slate-200/50 flex items-center justify-between">
                                                        <span className="text-xs text-slate-500">Phương thức:</span>
                                                        {selectedOrder.shippingMethod === 'EXPRESS' ? (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-100 text-yellow-800 border border-yellow-200">HOẢ TỐC ⚡</span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700 border border-slate-300">TIÊU CHUẨN</span>
                                                        )}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="h-full flex flex-col justify-center items-center text-slate-400">
                                                    <MapPin className="w-8 h-8 mb-2 opacity-20" />
                                                    <p className="text-xs text-center">Không có địa chỉ giao hàng<br />(Đơn hàng ảo / Nhận tại kho)</p>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Payment & Status */}
                                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                                            <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center uppercase tracking-wider">
                                                <CreditCard className="w-4 h-4 mr-2 text-green-600" /> Thanh Toán
                                            </h4>
                                            <div className="space-y-4">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-xs text-slate-500">Trạng Thái:</span>
                                                    <select
                                                        value={selectedOrder.status}
                                                        onChange={(e) => updateOrderStatus(selectedOrder.id, e.target.value as any)}
                                                        className={`text-xs font-bold rounded-lg px-3 py-1.5 border outline-none cursor-pointer transition-colors ${selectedOrder.status === 'Processing' ? 'bg-blue-50 text-blue-700 border-blue-200 focus:ring-blue-500' :
                                                            selectedOrder.status === 'Shipped' ? 'bg-orange-50 text-orange-700 border-orange-200 focus:ring-orange-500' :
                                                                selectedOrder.status === 'Delivered' ? 'bg-green-50 text-green-700 border-green-200 focus:ring-green-500' :
                                                                    'bg-red-50 text-red-700 border-red-200 focus:ring-red-500'
                                                            }`}
                                                    >
                                                        <option value="Processing">Đang xử lý</option>
                                                        <option value="Shipped">Đã giao đi</option>
                                                        <option value="Delivered">Đã nhận hàng</option>
                                                        <option value="Cancelled">Đã hủy</option>
                                                    </select>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-xs text-slate-500">Loại Đơn:</span>
                                                    <span className="text-xs font-bold text-slate-900">
                                                        {selectedOrder.type === 'BLIND_BAG' ? 'Mở Hộp Bí Ẩn' : selectedOrder.type === 'WAREHOUSE_SHIP' ? 'Giao Từ Kho' : 'Mua Trực Tiếp'}
                                                    </span>
                                                </div>
                                                <div className="pt-3 border-t border-slate-200/50">
                                                    <div className="flex justify-between items-end">
                                                        <span className="text-xs text-slate-500 mb-1">Tổng Thanh Toán:</span>
                                                        <span className="text-xl font-black text-brand-600">{selectedOrder.total.toLocaleString()} đ</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center uppercase tracking-wider">
                                        <Package className="w-4 h-4 mr-2 text-brand-600" /> Danh Sách Sản Phẩm
                                    </h4>
                                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold border-b border-slate-200">
                                                <tr>
                                                    <th className="px-5 py-3">Sản Phẩm</th>
                                                    <th className="px-5 py-3 text-center">Đơn Giá</th>
                                                    <th className="px-5 py-3 text-center">Số Lượng</th>
                                                    <th className="px-5 py-3 text-right">Thành Tiền</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {selectedOrder.items.map((item, idx) => (
                                                    <tr key={idx} className="hover:bg-slate-50">
                                                        <td className="px-5 py-3">
                                                            <div className="flex items-center">
                                                                <img src={item.image} className="w-10 h-10 rounded-lg object-cover border border-slate-200 mr-3" />
                                                                <div>
                                                                    <p className="font-bold text-slate-900">{item.name}</p>
                                                                    <p className="text-[10px] text-slate-500 uppercase">{item.brand}</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-3 text-center text-slate-600">{item.price.toLocaleString()} đ</td>
                                                        <td className="px-5 py-3 text-center font-medium text-slate-900">x{item.quantity}</td>
                                                        <td className="px-5 py-3 text-right font-bold text-slate-900">{(item.price * item.quantity).toLocaleString()} đ</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot className="bg-slate-50 border-t border-slate-200">
                                                <tr>
                                                    <td colSpan={3} className="px-5 py-3 text-right text-xs font-bold text-slate-500 uppercase">Tổng Cộng</td>
                                                    <td className="px-5 py-3 text-right font-black text-brand-600 text-base">{selectedOrder.total.toLocaleString()} đ</td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                </div>

                                <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                                    <button onClick={() => setIsOrderDetailModalOpen(false)} className="px-6 py-2 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200">Đóng</button>
                                </div>
                            </div>
                        </div>
                    );
                })()
            }

            {/* Simulation Result Modal */}
            {
                isSimModalOpen && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden animate-pop">
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                                <div>
                                    <h3 className="text-xl font-bold text-slate-900">Mô Phỏng 1.000 Lần Mở</h3>
                                    <p className="text-xs text-slate-500 mt-0.5">Kết quả thử nghiệm cho "{simulatingBag?.name}"</p>
                                </div>
                                <button onClick={() => setIsSimModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="w-6 h-6" /></button>
                            </div>
                            <div className="p-8">
                                <div className="h-64 w-full mb-8">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={simResults}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                            <XAxis dataKey="name" />
                                            <YAxis />
                                            <Tooltip />
                                            <Legend />
                                            <Bar dataKey="Expected" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                                            <Bar dataKey="Actual" fill="#e11d48" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="bg-brand-50 p-4 rounded-xl border border-brand-100 flex items-start">
                                    <Calculator className="w-5 h-5 text-brand-600 mr-3 mt-0.5" />
                                    <p className="text-xs text-brand-800 leading-relaxed font-medium">
                                        Mô phỏng này thực hiện 1.000 lần mở tự động sử dụng tỷ lệ rơi đã cấu hình. Nó giúp xác minh xem phân phối ngẫu nhiên có khớp với mong đợi của bạn hay không trước khi ra mắt túi.
                                    </p>
                                </div>
                            </div>
                            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                                <button onClick={() => setIsSimModalOpen(false)} className="px-6 py-2 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800 transition-all">Đóng Báo Cáo</button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Add Coupon Modal */}
            {
                isCouponModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <div className="bg-white rounded-xl shadow-2xl w-full max-w-md animate-pop">
                            <div className="flex justify-between items-center p-6 border-b border-gray-100">
                                <h2 className="text-xl font-bold text-slate-800">Tạo Mã Khuyến Mãi</h2>
                                <button onClick={() => setIsCouponModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>
                            <form onSubmit={handleCouponSubmit} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Mã Code (Viết liền, không dấu)</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full border-gray-300 rounded-lg p-2.5 border uppercase"
                                        placeholder="SALE50"
                                        value={couponForm.code}
                                        onChange={e => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase().replace(/\s/g, '') })}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Loại Giảm</label>
                                        <select
                                            className="w-full border-gray-300 rounded-lg p-2.5 border bg-white"
                                            value={couponForm.type}
                                            onChange={e => setCouponForm({ ...couponForm, type: e.target.value as 'PERCENTAGE' | 'FIXED' })}
                                        >
                                            <option value="PERCENTAGE">Phần Trăm (%)</option>
                                            <option value="FIXED">Số Tiền (VND)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Giá Trị</label>
                                        <input
                                            type="number"
                                            required
                                            className="w-full border-gray-300 rounded-lg p-2.5 border"
                                            value={couponForm.value}
                                            onChange={e => setCouponForm({ ...couponForm, value: Number(e.target.value) })}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Hạn Sử Dụng</label>
                                    <input
                                        type="date"
                                        required
                                        className="w-full border-gray-300 rounded-lg p-2.5 border"
                                        value={couponForm.expiryDate}
                                        onChange={e => setCouponForm({ ...couponForm, expiryDate: e.target.value })}
                                    />
                                </div>
                                <div className="pt-4 flex justify-end space-x-3">
                                    <button type="button" onClick={() => setIsCouponModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-bold">Hủy</button>
                                    <button type="submit" className="px-6 py-2 bg-brand-600 text-white rounded-lg font-bold hover:bg-brand-700 shadow-lg shadow-brand-200">Lưu Mã</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }
        </div >
    );
};
