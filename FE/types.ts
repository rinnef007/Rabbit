export enum SkinType {
  ALL = 'Mọi Loại Da',
  OILY = 'Da Dầu',
  DRY = 'Da Khô',
  COMBINATION = 'Da Hỗn Hợp',
  SENSITIVE = 'Da Nhạy Cảm',
  MATURE = 'Da Lão Hóa'
}

export enum ProductCategory {
  SKINCARE = 'Chăm Sóc Da',
  MAKEUP = 'Trang Điểm',
  BODY = 'Chăm Sóc Cơ Thể',
  TOOLS = 'Dụng Cụ'
}

export enum Rarity {
  S = 'Huyền Thoại', // 0.5%
  A = 'Sử Thi',      // 5%
  B = 'Hiếm',        // 40%
  C = 'Thường'       // 54.5%
}

export interface Ingredient {
  name: string;
  description: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  originalPrice?: number;
  category: ProductCategory;
  skinType: SkinType[];
  image: string;
  rating: number;
  reviews: number;
  description: string;
  ingredients: Ingredient[];
  rarity?: Rarity; // For blind bag logic
  stock: number;
  lowStockThreshold?: number; // Alert when stock falls below this number
  images?: string[]; // Array of image URLs for gallery/slideshow
}

export interface BlindBag {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  stock: number; // Total quantity available for this bag type
  potentialItems: string[]; // Product IDs
  dropRates: Record<Rarity, number>; // Percentage (0-100)
}

export interface CartItem extends Product {
  quantity: number;
}

export type OrderType = 'PURCHASE' | 'BLIND_BAG' | 'WAREHOUSE_SHIP';
export type ShippingMethod = 'STANDARD' | 'EXPRESS';

export interface Order {
  id: string;
  userId: string;
  date: string;
  items: CartItem[];
  total: number;
  status: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  shippingAddress?: Address;
  type: OrderType;
  shippingMethod: ShippingMethod;
}

export interface WarehouseItem {
  id: string; // Unique instance ID
  product: Product;
  obtainedDate: string;
  source: 'BlindBag';
}

export type UserRole = 'ADMIN' | 'USER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
  address?: string; // Single string for simplicity or Address object
  walletBalance?: number;
  password?: string; // Optional for type safety in UI, but used in mock logic
  unlockedItemIds?: string[]; // For Collection/Pokedex feature
  pityCount?: number;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string; // e.g. "Home", "Office"
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  isDefault: boolean;
}

export interface PaymentMethod {
  id: string;
  userId: string;
  provider: 'Visa' | 'Mastercard';
  last4: string;
  expiry: string;
  holderName: string;
}

export type ViewState = 'HOME' | 'SHOP' | 'PRODUCT_DETAIL' | 'BLIND_BAG' | 'CART' | 'WAREHOUSE' | 'WAREHOUSE_CHECKOUT' | 'LOGIN' | 'REGISTER' | 'ADMIN_DASHBOARD' | 'PROFILE' | 'COLLECTION';

export interface FilterState {
  search: string;
  category: ProductCategory | 'ALL';
  skinType: SkinType | 'ALL';
  minPrice: number;
  maxPrice: number;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  expiryDate: string;
  isActive: boolean;
  usageCount: number;
}

export interface SiteConfig {
  bannerImages: string[];
  heroTitle: string;
  heroSubtitle: string;
  shippingConfig: {
    // Cart/Checkout shipping fees
    cartStandardFee: number;
    cartExpressFee: number;
    freeShippingThreshold: number; // For cart value (e.g. 500k)

    // Warehouse shipping fees
    warehouseStandardFee: number;
    warehouseExpressFee: number;
    warehouseFreeShippingThreshold: number; // For items count (e.g. 5 items)
  };
  pitySystem: {
    maxPity: number;
    guaranteedRarity: Rarity;
  };
}

export interface Announcement {
  id: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS';
  isActive: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'SUCCESS' | 'ERROR' | 'INFO';
}

export interface BlindBagHistory {
  id: string;
  bagName: string;
  productName: string;
  productImage: string;
  rarity: Rarity;
  openedAt: string;
}