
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
    rarity?: Rarity;
    stock: number;
    lowStockThreshold?: number;
    images?: string[];
}

export interface Address {
    id: string;
    userId: string;
    label: string; // 'Home', 'Office', etc.
    recipientName: string;
    phone: string;
    street: string;
    city: string;
    isDefault: boolean;
}
