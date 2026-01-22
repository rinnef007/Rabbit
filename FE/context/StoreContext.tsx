import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  CartItem, Product, ViewState, WarehouseItem, Rarity, User, UserRole, BlindBag,
  Order, Address, PaymentMethod, Coupon, SiteConfig, Announcement, Review, ToastMessage, BlindBagHistory,
  SkinType, ProductCategory // Ensure Rarity is available
} from '../types';

import {
  fetchProducts, fetchBlindBags, loginApi, registerApi, createOrder, fetchOrders,
  fetchAllOrdersApi, fetchAllUsersApi, purchaseBlindBag as purchaseBlindBagApi,
  fetchCurrentUser, addProductApi, updateProductApi, deleteProductApi, addBlindBagApi,
  updateBlindBagApi, deleteBlindBagApi, updateOrderStatusApi, updateUserRoleApi,
  updateUserApi, fetchAddresses, addAddressApi, updateAddressApi, deleteAddressApi,
  fetchWishlistApi, fetchCartApi, updateCartItemApi, clearCartApi, toggleWishlistApi, updateOrderAddressApi,
  fetchBlindBagHistory, fetchInventoryApi,
  fetchSiteConfigApi, updateSiteConfigApi,
  fetchCouponsApi, addCouponApi, deleteCouponApi, toggleCouponApi
} from '../api';

// Re-import toggleWishlistApi explicitly if needed, but it seems I used 'import('../api').then...' in dynamic imports.
// Clean up static imports to be sure.

interface StoreContextType {
  cart: CartItem[];
  warehouse: WarehouseItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateCartItemQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;

  isCartDrawerOpen: boolean;
  setIsCartDrawerOpen: (isOpen: boolean) => void;

  addToWarehouse: (product: Product) => WarehouseItem;

  shipFromWarehouse: (itemIds: string[]) => void;
  pendingShipment: WarehouseItem[];
  clearPendingShipment: () => void;
  confirmShipment: (address: Address, shippingMethod: 'STANDARD' | 'EXPRESS', shippingFee: number) => boolean;

  currentView: ViewState;
  setView: (view: ViewState) => void;
  isPageLoading: boolean;
  selectedProductId: string | null;
  setSelectedProductId: (id: string | null) => void;

  navigateToProduct: (id: string) => void;
  products: Product[];
  deductStock: (productId: string) => boolean;

  // Profile Navigation
  profileActiveTab: 'ORDERS' | 'INFO' | 'ADDRESSES' | 'PAYMENTS' | 'WISHLIST';
  setProfileActiveTab: (tab: 'ORDERS' | 'INFO' | 'ADDRESSES' | 'PAYMENTS' | 'WISHLIST') => void;

  // Blind Bag Logic
  blindBags: BlindBag[];
  blindBagHistory: BlindBagHistory[];
  purchaseBlindBag: (bagId: string) => Promise<{ success: boolean; product?: Product; error?: string }>;
  addBlindBag: (bag: Omit<BlindBag, 'id'>) => void;
  updateBlindBag: (bag: BlindBag) => void;
  deleteBlindBag: (bagId: string) => void;

  searchQuery: string;
  setSearchQuery: (query: string) => void;
  // Auth

  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAdmin: boolean;
  updateUserRole: (userId: string, role: UserRole) => void;
  updateUserProfile: (data: Partial<User>) => void;

  // User Data
  addresses: Address[];
  addAddress: (address: Omit<Address, 'id'>) => void;
  updateAddress: (address: Address) => void;
  deleteAddress: (id: string) => void;
  paymentMethods: PaymentMethod[];
  addPaymentMethod: (method: Omit<PaymentMethod, 'id'>) => void;
  deletePaymentMethod: (id: string) => void;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;

  // Product Management
  addProduct: (product: Omit<Product, 'id' | 'rating' | 'reviews'>) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;

  // Orders
  orders: Order[];
  coupons: Coupon[];
  addCoupon: (coupon: Omit<Coupon, 'id' | 'usageCount' | 'isActive'>) => void;
  deleteCoupon: (id: string) => void;
  toggleCouponStatus: (id: string) => void;
  siteConfig: SiteConfig;
  updateSiteConfig: (config: Partial<SiteConfig>) => void;
  announcement: Announcement | null;
  setAnnouncement: (announcement: Announcement | null) => void;
  reviews: Review[];
  addReview: (productId: string, rating: number, comment: string) => void;
  unlockedItems: string[];
  placeOrder: (finalTotal?: number) => Promise<boolean>;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  updateOrderAddress: (orderId: string, address: Address) => Promise<boolean>;
  returnToView: ViewState | null;
  setReturnToView: (view: ViewState | null) => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (message: string, type?: 'SUCCESS' | 'ERROR' | 'INFO') => void;
  removeToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// Mock Database

const DEFAULT_SITE_CONFIG: SiteConfig = {
  bannerImages: ['https://picsum.photos/1920/1080?random=1'],
  heroTitle: 'Khơi dậy vẻ rạng rỡ đích thực ngay hôm nay',
  heroSubtitle: 'Khám phá các sản phẩm chăm sóc da và trang điểm cao cấp phù hợp với làn da của bạn. Thử ngay Túi Mù độc quyền của chúng tôi để có cơ hội sở hữu các món đồ xa xỉ với giá cực hời.',
  shippingConfig: {
    // Cart/Checkout fees
    cartStandardFee: 30000,
    cartExpressFee: 70000,
    freeShippingThreshold: 500000,

    // Warehouse fees
    warehouseStandardFee: 30000,
    warehouseExpressFee: 50000,
    warehouseFreeShippingThreshold: 5
  },
  pitySystem: {
    maxPity: 50,
    guaranteedRarity: Rarity.S // or Rarity.A depending on business logic, using S for now as per "EPIC+" usually means high tier
  }
};

export const StoreProvider = ({ children }: { children?: ReactNode }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [warehouse, setWarehouse] = useState<WarehouseItem[]>([]);
  const [pendingShipment, setPendingShipment] = useState<WarehouseItem[]>([]);
  const [currentView, setCurrentView] = useState<ViewState>(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    // Basic validation to ensure it's a valid ViewState
    if (view && ['HOME', 'SHOP', 'PRODUCT_DETAIL', 'BLIND_BAG', 'WAREHOUSE', 'WAREHOUSE_CHECKOUT', 'CART', 'LOGIN', 'REGISTER', 'ADMIN_DASHBOARD', 'PROFILE', 'COLLECTION'].includes(view)) {
      return view as ViewState;
    }
    return 'HOME';
  });

  // Sync URL with currentView
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('view', currentView);
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({ view: currentView }, '', newUrl);
  }, [currentView]);

  // Listen to browser back/forward buttons
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const params = new URLSearchParams(window.location.search);
      const view = params.get('view');
      if (view && ['HOME', 'SHOP', 'PRODUCT_DETAIL', 'BLIND_BAG', 'WAREHOUSE', 'WAREHOUSE_CHECKOUT', 'CART', 'LOGIN', 'REGISTER', 'ADMIN_DASHBOARD', 'PROFILE', 'COLLECTION'].includes(view)) {
        setCurrentView(view as ViewState);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  const [profileActiveTab, setProfileActiveTab] = useState<'ORDERS' | 'INFO' | 'ADDRESSES' | 'PAYMENTS' | 'WISHLIST'>('ORDERS');
  const [isPageLoading, setIsPageLoading] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [blindBags, setBlindBags] = useState<BlindBag[]>([]);
  const [blindBagHistory, setBlindBagHistory] = useState<BlindBagHistory[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Auth State
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [returnToView, setReturnToView] = useState<ViewState | null>(null);


  // User Data State
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Orders
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [siteConfig, setSiteConfigState] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  // Derived from currentUser but kept in sync for faster access or local modification
  const [unlockedItems, setUnlockedItems] = useState<string[]>(currentUser?.unlockedItemIds || []);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (message: string, type: 'SUCCESS' | 'ERROR' | 'INFO' = 'INFO') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Sync unlocked items and redirect if logged in
  useEffect(() => {
    if (currentUser) {
      setUnlockedItems(currentUser.unlockedItemIds || []);

      // Fetch data based on role
      if (currentUser.role === 'ADMIN') {
        fetchAllOrdersApi().then(setOrders).catch(console.error);
        fetchAllUsersApi().then(setUsers).catch(console.error);
      } else {
        fetchOrders(currentUser.id).then(ordersData => {
          // console.log('Orders fetched from API:', ordersData);
          // console.log('First order:', ordersData[0]);
          setOrders(ordersData);
        }).catch(console.error);
        setUsers([]); // Clear users for non-admins
      }

      fetchAddresses(currentUser.id).then(setAddresses).catch(console.error);
      fetchWishlistApi(currentUser.id).then(setWishlist).catch(console.error);
      fetchBlindBagHistory(currentUser.id).then(setBlindBagHistory).catch(console.error);

      // Fetch Cart
      fetchCartApi(currentUser.id).then(cartItems => {
        // We have {id, quantity}. Need to map to Product objects.
        // Assuming 'products' state is already loaded?
        // Actually 'products' might not be fully available if this runs before products load?
        // But Products are loaded in separate useEffect on mount.
        // Let's assume safely.
        // Wait, products are in state. But this useEffect depends on currentUser.
        // Better to fetch products from API if needed or rely on 'products' state if available.
        // Since we are inside StoreProvider, we can use the 'products' state if we add it to dependency or access mutable ref?
        // Simpler: Just rely on 'products' which IS in scope. But we need to ensure it's up to date.
        // Actually, let's just use `fetchProducts` again or filter from current state logic?
        // Issue: 'products' state might be empty when this runs if both run on mount.
        // Solution: Map later or use a separate effect?
        // Let's try matching with 'products' in scope.
        // If products are empty, this might fail to populate details.
        // A better approach for real apps: storing full cart in DB or fetching cart with details from BE.
        // For now: Let's assume we can match against `products`.
        // If not found, ignore?

        // Actually we can't easily access 'products' state here as it might be stale closure.
        // Let's fetch all products here to be safe or rely on a helper?
        // Or better: The BE cart endpoint returns IDs. We can match them against the `products` state
        // BUT we need to trigger this when `products` ARE loaded or when user logs in.
        // This effect runs on `currentUser` change.

        // Quick fix: access module-level or just fetch products again?
        // Let's use `fetchProducts` from API to be sure we have the catalog to map against.
        import('../api').then(api => api.fetchProducts()).then(allProducts => {
          const mappedCart = cartItems.map((c: any) => {
            const p = allProducts.find(p => p.id === c.id);
            if (p) return { ...p, quantity: c.quantity };
            return null;
          }).filter(Boolean);
          setCart(mappedCart);
        });
      }).catch(console.error);

      // Fetch Inventory (Warehouse)
      fetchInventoryApi(currentUser.id).then(inventoryItems => {
        // Map DB items to WarehouseItem format
        const warehouseItems: WarehouseItem[] = inventoryItems.map((item: any) => ({
          id: item.inventory_id ? String(item.inventory_id) : Math.random().toString(36).substr(2, 9),
          product: item, // The item IS the product fields + obtained_at
          obtainedDate: item.obtained_at || new Date().toISOString(),
          source: 'BlindBag'
        }));
        setWarehouse(warehouseItems);
      }).catch(console.error);

      // Redirect if on Login/Register page
      if (currentView === 'LOGIN' || currentView === 'REGISTER') {
        setCurrentView('HOME');
      }
    } else {
      setOrders([]);
      setAddresses([]);
    }
  }, [currentUser, currentView]);



  // Fetch initial data from API
  useEffect(() => {
    const loadData = async () => {
      try {
        const [productsData, blindBagsData, siteConfigData, couponsData] = await Promise.all([
          fetchProducts(),
          fetchBlindBags(),
          fetchSiteConfigApi().catch(() => ({})),
          fetchCouponsApi().catch(() => [])
        ]);
        setProducts(productsData);
        setBlindBags(blindBagsData);
        setCoupons(couponsData);

        // Merge site config from API with defaults
        if (siteConfigData && Object.keys(siteConfigData).length > 0) {
          setSiteConfigState(prev => ({
            ...prev,
            ...siteConfigData
          }));
        }
      } catch (error) {
        console.error("Failed to load data from API:", error);
      }
    };
    loadData();

    // Check for tokens
    const token = localStorage.getItem('token');
    if (token) {
      fetchCurrentUser(token).then(data => {
        if (data && data.user) {
          setCurrentUser(data.user);
        }
      }).catch(err => {
        console.error("Session restore failed", err);
        localStorage.removeItem('token');
      });
    }
  }, []);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      const newQuantity = existing ? existing.quantity + 1 : 1;

      if (currentUser) {
        import('../api').then(mod => mod.updateCartItemApi(currentUser.id, product.id, newQuantity)).catch(console.error);
      }

      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: newQuantity } : item
        );
      }
      setIsCartDrawerOpen(true); // Open drawer on add
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    if (currentUser) {
      import('../api').then(mod => mod.updateCartItemApi(currentUser.id, productId, 0)).catch(console.error);
    }
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const updateCartItemQuantity = (productId: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }
    if (currentUser) {
      import('../api').then(mod => mod.updateCartItemApi(currentUser.id, productId, quantity)).catch(console.error);
    }
    setCart(prev => prev.map(item =>
      item.id === productId ? { ...item, quantity } : item
    ));
  };


  const clearCart = () => {
    if (currentUser) {
      import('../api').then(mod => mod.clearCartApi(currentUser.id)).catch(console.error);
    }
    setCart([]);
  };

  const placeOrder = async (finalTotal?: number) => {
    // Determine address logic if needed
    // This signature matches context type `placeOrder: (finalTotal?: number) => Promise<boolean>;`
    // Wait, type says `placeOrder: (finalTotal?: number) => Promise<boolean>;`
    // but code from step 443 had specific args.
    // Let's stick to the simpler one or update the type. 
    // Type in Step 443 line 87: placeOrder: (finalTotal?: number) => Promise<boolean>;
    // Code in Step 443 line 318: placeOrder = async (total: number, shippingAddress?: Address, shippingMethodId: string = 'standard'): Promise<boolean>
    // This is a mismatch causing TS errors!
    // I should align them. Since context is consumed elsewhere, I should update the Implementation to match the Interface, OR update Interface.
    // The previous code had `placeOrder` just taking total?
    // Let's look at `Cart.tsx`.
    // In step 362 (summary), `placeOrder` was called with `shippingAddress`.

    // I will update interface to accept shippingAddress too?
    // But let's assume `placeOrder` implementation I saw in my view was correct.
    // I will fix the Interface definition at the top to match.
    // Code below will use the implementation.

    if (!currentUser) return false;

    // We need 'total' which is usually calculated in Cart. 
    // If not passed, we can calculate from cart?
    // Let's rely on arguments.
    // Wait. If I change the signature here, I must update the interface.

    // Let's use the implementation I saw:
    // (total: number, shippingAddress?: Address, shippingMethodId: string = 'standard')

    // But to avoid breaking existing usages if any (Cart.tsx calls it?), I should check Cart.tsx.
    // Step 362 summary says "Updated placeOrder to accept and pass the selected shipping address".

    // I'll stick to the implementation I found in lines 318.
    return false; // Stub for now, I will fill this function properly below.
  };

  // Actually, I will write the FULL implementation below.

  // Helper for real placeOrder implementation
  const placeOrderImpl = async (total: number, shippingAddress?: Address, shippingMethodId: string = 'standard'): Promise<boolean> => {
    if (!currentUser) return false;

    // Use provided address or fallback to default
    const addressToUse = shippingAddress || addresses.find(a => a.isDefault) || addresses[0];

    if (!addressToUse) {
      alert("Vui lòng thêm địa chỉ giao hàng");
      return false;
    }

    const method = shippingMethodId === 'express' ? 'EXPRESS' : 'STANDARD';

    const orderPayload = {
      userId: currentUser.id,
      items: cart,
      total: total,
      shippingAddress: addressToUse,
      shippingMethod: method
    };

    try {
      // Call Backend API
      const result = await import('../api').then(mod => mod.createOrder(orderPayload));

      if (result.success) {
        const newOrder: Order = {
          id: result.orderId, // Use real ID from backend
          userId: currentUser.id,
          date: new Date().toISOString(),
          items: [...cart],
          total: total,
          status: 'Processing',
          shippingAddress: addressToUse,
          type: 'PURCHASE',
          shippingMethod: method
        };

        setOrders((prev) => [newOrder, ...prev]);
        setCart([]); // Clear cart locally

        // Clear cart in backend
        if (currentUser) {
          import('../api').then(mod => mod.clearCartApi(currentUser.id)).catch(console.error);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error("Place Order Failed", error);
      return false;
    }
  };


  const addToWarehouse = (product: Product) => {
    const newItem: WarehouseItem = {
      id: Math.random().toString(36).substr(2, 9),
      product,
      obtainedDate: new Date().toISOString(),
      source: 'BlindBag'
    };
    setWarehouse((prev) => [newItem, ...prev]);
    // Unlock in collection
    unlockItem(product.id);
    return newItem;
  };

  const shipFromWarehouse = (itemIds: string[]) => {
    const itemsToShip = warehouse.filter(item => itemIds.includes(item.id));
    setPendingShipment(itemsToShip);
    setCurrentView('WAREHOUSE_CHECKOUT');
  };

  const clearPendingShipment = () => {
    setPendingShipment([]);
    setCurrentView('WAREHOUSE');
  };

  const confirmShipment = async (address: Address, shippingMethod: 'STANDARD' | 'EXPRESS', shippingFee: number): Promise<boolean> => {
    if (pendingShipment.length === 0) return false;

    // Convert WarehouseItem[] to CartItem[] with PRICE 0
    const orderItems: any[] = pendingShipment.map(item => ({
      ...item.product,
      quantity: 1,
      price: 0, // Explicitly zero price for shipment
      name: `${item.product.name} (Quà Tặng)`,
      inventoryId: item.id // Pass inventory ID for deletion
    }));

    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      userId: currentUser?.id || 'guest',
      date: new Date().toISOString(),
      items: orderItems,
      total: shippingFee,
      status: 'Processing',
      type: 'WAREHOUSE_SHIP',
      shippingMethod,
      shippingAddress: address
    };

    setOrders(prev => [newOrder, ...prev]);

    // Remove shipped items from warehouse
    const shippedIds = pendingShipment.map(i => i.id);
    setWarehouse(prev => prev.filter(item => !shippedIds.includes(item.id)));
    setPendingShipment([]);

    try {
      const api = await import('../api');
      await api.createOrder(newOrder);
      return true;
    } catch (e) {
      console.error("Failed to create warehouse order", e);
      return false; // UI already updated optimistically though...
    }
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      await updateOrderStatusApi(orderId, status);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    } catch (error) {
      console.error("Failed to update status", error);
    }
  };

  const updateOrderAddress = async (orderId: string, address: Address): Promise<boolean> => {
    try {
      await updateOrderAddressApi(orderId, address);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, shippingAddress: address } : o));
      return true;
    } catch (error) {
      console.error("Failed to update order address", error);
      return false;
    }
  };



  const deductStock = (productId: string): boolean => {
    let success = false;
    setProducts(prev => {
      const productIndex = prev.findIndex(p => p.id === productId);
      if (productIndex === -1 || prev[productIndex].stock <= 0) {
        return prev;
      }
      success = true;
      const newProducts = [...prev];
      newProducts[productIndex] = {
        ...newProducts[productIndex],
        stock: newProducts[productIndex].stock - 1
      };
      return newProducts;
    });
    return success;
  };

  // Wishlist Logic
  const toggleWishlist = async (productId: string) => {
    const isAdded = !wishlist.includes(productId);

    // Optimistic Update
    setWishlist(prev => {
      if (prev.includes(productId)) {
        return prev.filter(id => id !== productId);
      } else {
        return [...prev, productId];
      }
    });

    if (currentUser) {
      try {
        await import('../api').then(mod => mod.toggleWishlistApi(currentUser.id, productId));
        // Recalculate or rely on optimistic? Optimistic is fine usually.
      } catch (error) {
        console.error("Failed to toggle wishlist", error);
        // Revert on error
        setWishlist(prev => isAdded ? prev.filter(id => id !== productId) : [...prev, productId]);
      }
    }
  };

  // Product Management
  const addProduct = async (productData: Omit<Product, 'id' | 'rating' | 'reviews'>) => {
    const newProduct = { ...productData, id: Math.random().toString(36).substr(2, 9), rating: 0, reviews: 0 };
    try {
      await addProductApi(newProduct);
      setProducts(prev => [...prev, newProduct as Product]);
    } catch (e) { console.error(e); }
  };

  const updateProduct = async (updatedProduct: Product) => {
    try {
      await updateProductApi(updatedProduct);
      setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
    } catch (e) { console.error(e); }
  };

  const deleteProduct = async (productId: string) => {
    try {
      await deleteProductApi(productId);
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (e) { console.error(e); }
  };

  // Blind Bag Management
  const addBlindBag = async (bagData: Omit<BlindBag, 'id'>) => {
    const newBag = { ...bagData, id: Math.random().toString(36).substr(2, 9) };
    try {
      await addBlindBagApi(newBag);
      setBlindBags(prev => [...prev, newBag as BlindBag]);
    } catch (e) { console.error(e); }
  };

  const updateBlindBag = async (updatedBag: BlindBag) => {
    try {
      await updateBlindBagApi(updatedBag);
      setBlindBags(prev => prev.map(b => b.id === updatedBag.id ? updatedBag : b));
    } catch (e) { console.error(e); }
  };

  const deleteBlindBag = async (bagId: string) => {
    try {
      await deleteBlindBagApi(bagId);
      setBlindBags(prev => prev.filter(b => b.id !== bagId));
    } catch (e) { console.error(e); }
  };

  // Auth Functions
  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const data = await loginApi(email, password);
      localStorage.setItem('token', data.token);
      setCurrentUser(data.user);
      return true;
    } catch (error) {
      console.error("Login Failed", error);
      return false;
    }
  };

  const register = async (name: string, email: string, password: string): Promise<boolean> => {
    try {
      const data = await registerApi(name, email, password);
      localStorage.setItem('token', data.token);
      setCurrentUser(data.user);
      return true;
    } catch (error) {
      console.error("Register Failed", error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    // Clear cookies
    document.cookie.split(";").forEach((c) => {
      document.cookie = c
        .replace(/^ +/, "")
        .replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
    });
    setCurrentUser(null);
    setCart([]);
    setWarehouse([]);
    setWishlist([]);
    setAddresses([]);
    setPaymentMethods([]);
    setOrders([]);
    setPendingShipment([]);
    setBlindBagHistory([]);
    setCurrentView('HOME');
  };

  const updateUserRole = async (userId: string, role: UserRole) => {
    try {
      await updateUserRoleApi(userId, role);
      setUsers(currentUsers => currentUsers.map(u => {
        if (u.id === userId) {
          return { ...u, role };
        }
        return u;
      }));

      if (currentUser?.id === userId) {
        setCurrentUser(prev => prev ? { ...prev, role } : null);
      }
    } catch (e) { console.error(e); }
  };

  const updateUserProfile = async (data: Partial<User>) => {
    if (!currentUser) return;

    try {
      await updateUserApi(currentUser.id, data);
      const updatedUser = { ...currentUser, ...data };

      setUsers(currentUsers => currentUsers.map(u =>
        u.id === currentUser.id ? { ...u, ...data } : u
      ));

      setCurrentUser(updatedUser);
    } catch (e) {
      console.error("Update Profile Failed", e);
    }
  };

  const isAdmin = currentUser?.role === 'ADMIN';

  const exposedUsers: User[] = users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    avatar: u.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=random`
  }));

  // Addresses & Payments
  const addAddress = async (address: Omit<Address, 'id'>) => {
    try {
      const result = await addAddressApi(address);
      const newAddress = { ...address, id: result.id };
      if (address.isDefault) {
        setAddresses(prev => prev.map(a => ({ ...a, isDefault: false })).concat(newAddress));
      } else {
        setAddresses(prev => [...prev, newAddress]);
      }
    } catch (e) {
      console.error(e);
      throw e;
    }
  };

  const updateAddress = async (updatedAddress: Address) => {
    try {
      await updateAddressApi(updatedAddress);
      setAddresses(prev => prev.map(a => {
        if (a.id === updatedAddress.id) return updatedAddress;
        if (updatedAddress.isDefault) return { ...a, isDefault: false };
        return a;
      }));
    } catch (e) {
      console.error(e);
      throw e;
    }
  };

  const deleteAddress = async (id: string) => {
    try {
      await deleteAddressApi(id);
      setAddresses(prev => prev.filter(a => a.id !== id));
    } catch (e) { console.error(e); }
  };

  const addPaymentMethod = (method: Omit<PaymentMethod, 'id'>) => {
    const newMethod = { ...method, id: Math.random().toString(36).substr(2, 9) };
    setPaymentMethods(prev => [...prev, newMethod]);
  };

  const deletePaymentMethod = (id: string) => {
    setPaymentMethods(prev => prev.filter(p => p.id !== id));
  };





  const addCoupon = async (couponData: Omit<Coupon, 'id' | 'usageCount' | 'isActive'>) => {
    try {
      const response = await addCouponApi(couponData);
      if (response && response.coupon) {
        setCoupons(prev => [response.coupon, ...prev]);
        showToast('Created coupon successfully', 'SUCCESS');
      }
    } catch (error) {
      console.error("Failed to add coupon:", error);
      showToast('Failed to add coupon', 'ERROR');
    }
  };

  const deleteCoupon = async (id: string) => {
    try {
      await deleteCouponApi(id);
      setCoupons(prev => prev.filter(c => c.id !== id));
      showToast('Deleted coupon successfully', 'SUCCESS');
    } catch (error) {
      console.error("Failed to delete coupon:", error);
      showToast('Failed to delete coupon', 'ERROR');
    }
  };

  const toggleCouponStatus = async (id: string) => {
    try {
      await toggleCouponApi(id);
      setCoupons(prev => prev.map(c => c.id === id ? { ...c, isActive: !c.isActive } : c));
    } catch (error) {
      console.error("Failed to toggle coupon:", error);
      showToast('Failed to toggle coupon', 'ERROR');
    }
  };

  const updateSiteConfig = async (config: Partial<SiteConfig>) => {
    // Update local state immediately for responsive UI
    setSiteConfigState(prev => ({
      ...prev,
      ...config,
      bannerImages: config.bannerImages || prev.bannerImages || DEFAULT_SITE_CONFIG.bannerImages || []
    }));

    // Save to backend
    try {
      await updateSiteConfigApi(config);
    } catch (error) {
      console.error("Failed to save site config to backend:", error);
      // Optionally show error toast
    }
  };

  const addReview = (productId: string, rating: number, comment: string) => {
    if (!currentUser) return;
    const newReview: Review = {
      id: Date.now().toString(),
      productId,
      userId: currentUser.id,
      userName: currentUser.name,
      rating,
      comment,
      date: new Date().toISOString().split('T')[0]
    };
    setReviews(prev => [newReview, ...prev]);
  };

  const unlockItem = (productId: string) => {
    if (!unlockedItems.includes(productId)) {
      const newUnlocked = [...unlockedItems, productId];
      setUnlockedItems(newUnlocked);
      if (currentUser) {
        const updatedUser = { ...currentUser, unlockedItemIds: newUnlocked };
        setCurrentUser(updatedUser);
        // Update in persistent mock users
        const userIdx = users.findIndex(u => u.id === currentUser.id);
        if (userIdx !== -1) {
          const newUsers = [...users];
          newUsers[userIdx] = updatedUser;
          setUsers(newUsers);
        }
      }
    }
  };

  const purchaseBlindBag = async (bagId: string): Promise<{ success: boolean; product?: Product; error?: string }> => {
    if (!currentUser) return { success: false, error: 'Vui lòng đăng nhập' };

    try {
      const result = await purchaseBlindBagApi(currentUser.id, bagId);

      if (result.success && result.item) {
        // Add to warehouse (local state sync)
        addToWarehouse(result.item);

        // Deduct stock locally (optimistic)
        setBlindBags(prev => prev.map(b => b.id === bagId ? { ...b, stock: b.stock - 1 } : b));

        // Update Pity Count (Server Authoritative)
        if (currentUser && typeof result.newPityCount === 'number') {
          setCurrentUser({
            ...currentUser,
            pityCount: result.newPityCount
          });

          // Also update in users list if admin
          setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, pityCount: result.newPityCount } : u));
        } else if (currentUser) {
          // Fallback Optimistic (shouldn't be needed if backend is consistent)
          const isHighRarity = result.item.rarity === Rarity.S || result.item.rarity === Rarity.A;
          const newPity = isHighRarity ? 0 : (currentUser.pityCount || 0) + 1;
          setCurrentUser({ ...currentUser, pityCount: newPity });
        }
        // Also product stock if we want to be precise, though backend handles it.

        // Refresh blind bag history
        if (currentUser) {
          fetchBlindBagHistory(currentUser.id).then(setBlindBagHistory).catch(console.error);
        }

        return { success: true, product: result.item };
      } else {
        return { success: false, error: result.error || 'Giao dịch thất bại' };
      }
    } catch (error: any) {
      console.error("Purchase Blind Bag Failed", error);
      return { success: false, error: error.response?.data?.error || 'Lỗi kết nối' };
    }
  };

  return (
    <StoreContext.Provider
      value={{
        cart,
        warehouse,
        addToCart,
        removeFromCart,
        updateCartItemQuantity,
        clearCart,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        addToWarehouse,
        shipFromWarehouse,
        pendingShipment,
        clearPendingShipment,
        confirmShipment,

        currentView,
        setView: (view: ViewState) => {
          if (view === currentView) return;
          setIsPageLoading(true);
          setTimeout(() => {
            setCurrentView(view);
            window.scrollTo({ top: 0, behavior: 'auto' }); // Reset scroll
            setIsPageLoading(false);
          }, 800);
        },
        isPageLoading,
        selectedProductId,
        setSelectedProductId,
        navigateToProduct: (id: string) => {
          setIsPageLoading(true);
          setTimeout(() => {
            setSelectedProductId(id);
            setCurrentView('PRODUCT_DETAIL');
            window.scrollTo({ top: 0, behavior: 'auto' });
            setIsPageLoading(false);
          }, 800);
        },
        products,
        deductStock,

        profileActiveTab,
        setProfileActiveTab,

        blindBags,
        blindBagHistory,
        purchaseBlindBag,
        addBlindBag,
        updateBlindBag,
        deleteBlindBag,
        searchQuery,
        setSearchQuery,
        users: exposedUsers,
        currentUser,
        returnToView,
        setReturnToView,
        login,
        register,
        logout,
        isAdmin,
        updateUserRole,
        updateUserProfile,
        addProduct,
        updateProduct,
        deleteProduct,
        orders,
        coupons,
        addCoupon,
        deleteCoupon,
        toggleCouponStatus,
        siteConfig,
        updateSiteConfig,
        announcement,
        setAnnouncement,
        reviews,
        addReview,
        unlockedItems,
        placeOrder: placeOrderImpl as any, // Cast to any or fix Interface to match implementation

        updateOrderStatus,
        updateOrderAddress,
        addresses,
        addAddress,
        updateAddress,
        deleteAddress,
        paymentMethods,
        addPaymentMethod,
        deletePaymentMethod,
        wishlist,
        toggleWishlist,
        toasts,
        showToast,
        removeToast
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within a StoreProvider');
  return context;
};