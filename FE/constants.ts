import { BlindBag, Product, ProductCategory, Rarity, SkinType } from './types';

export const PRODUCTS: Product[] = [
  // Skincare
  {
    id: 'p1',
    name: 'Kem Gel Cấp Ẩm Hydra-Boost',
    brand: 'AquaPure',
    price: 450000,
    category: ProductCategory.SKINCARE,
    skinType: [SkinType.OILY, SkinType.COMBINATION],
    image: 'https://picsum.photos/400/400?random=1',
    rating: 4.8,
    reviews: 124,
    description: 'Kem gel mỏng nhẹ giúp cấp ẩm tức thì mà không gây bít tắc lỗ chân lông.',
    ingredients: [{ name: 'Hyaluronic Acid', description: 'Cấp ẩm sâu' }],
    rarity: Rarity.B,
    stock: 100,
    lowStockThreshold: 15
  },
  {
    id: 'p2',
    name: 'Serum Trẻ Hóa Retinol',
    brand: 'DermaLab',
    price: 890000,
    category: ProductCategory.SKINCARE,
    skinType: [SkinType.DRY, SkinType.MATURE], // Mature mapped to dry for simplicity
    image: 'https://picsum.photos/400/400?random=2',
    rating: 4.9,
    reviews: 89,
    description: 'Công thức retinol tiên tiến giúp giảm nếp nhăn và cải thiện kết cấu da.',
    ingredients: [{ name: 'Retinol 0.5%', description: 'Chống lão hóa' }],
    rarity: Rarity.A,
    stock: 50,
    lowStockThreshold: 10
  },
  {
    id: 'p3',
    name: 'Nước Hoa Hồng Làm Dịu Cica',
    brand: 'GreenLeaf',
    price: 320000,
    category: ProductCategory.SKINCARE,
    skinType: [SkinType.SENSITIVE, SkinType.ALL],
    image: 'https://picsum.photos/400/400?random=3',
    rating: 4.5,
    reviews: 210,
    description: 'Nước hoa hồng làm dịu với chiết xuất Rau Má giúp giảm mẩn đỏ.',
    ingredients: [{ name: 'Centella Asiatica', description: 'Làm dịu' }],
    rarity: Rarity.C,
    stock: 200,
    lowStockThreshold: 20
  },

  // Makeup
  {
    id: 'p4',
    name: 'Son Lì Velvet - Màu Ruby',
    brand: 'LuxeBeauty',
    price: 550000,
    category: ProductCategory.MAKEUP,
    skinType: [SkinType.ALL],
    image: 'https://picsum.photos/400/400?random=4',
    rating: 4.7,
    reviews: 340,
    description: 'Son lì lâu trôi với lớp finish thoải mái.',
    ingredients: [{ name: 'Vitamin E', description: 'Dưỡng ẩm' }],
    rarity: Rarity.B,
    stock: 150,
    lowStockThreshold: 10
  },
  {
    id: 'p5',
    name: 'Phấn Bắt Sáng Golden Hour',
    brand: 'GlowUp',
    price: 420000,
    category: ProductCategory.MAKEUP,
    skinType: [SkinType.ALL],
    image: 'https://picsum.photos/400/400?random=5',
    rating: 4.6,
    reviews: 112,
    description: 'Tạo hiệu ứng căng bóng rạng rỡ với phấn bắt sáng mịn màng.',
    ingredients: [],
    rarity: Rarity.C,
    stock: 80,
    lowStockThreshold: 10
  },

  // High Value / Rare
  {
    id: 'p6',
    name: 'Máy Rửa Mặt Sóng Âm',
    brand: 'TechSkin',
    price: 3500000,
    category: ProductCategory.TOOLS,
    skinType: [SkinType.ALL],
    image: 'https://picsum.photos/400/400?random=6',
    rating: 5.0,
    reviews: 45,
    description: 'Thiết bị rửa mặt sóng âm cao cấp giúp làm sạch sâu lỗ chân lông.',
    ingredients: [],
    rarity: Rarity.S,
    stock: 10,
    lowStockThreshold: 5
  }
];

export const BLIND_BAGS: BlindBag[] = [
  {
    id: 'bag_basic',
    name: 'Túi Khám Phá',
    description: 'Hoàn hảo cho người mới bắt đầu. Chứa chủ yếu các sản phẩm size du lịch và được yêu thích.',
    price: 199000,
    image: 'https://picsum.photos/400/400?random=10',
    stock: 200,
    potentialItems: ['p3', 'p5', 'p1'],
    dropRates: {
      [Rarity.S]: 0.5,
      [Rarity.A]: 5,
      [Rarity.B]: 40,
      [Rarity.C]: 54.5
    }
  },
  {
    id: 'bag_luxury',
    name: 'Hộp Bí Ẩn Sang Trọng',
    description: 'Chỉ gồm các sản phẩm cao cấp. Cơ hội trúng Máy Rửa Mặt!',
    price: 999000,
    image: 'https://picsum.photos/400/400?random=11',
    stock: 50,
    potentialItems: ['p2', 'p4', 'p6'],
    dropRates: {
      [Rarity.S]: 1, // Higher chance for luxury bag
      [Rarity.A]: 10,
      [Rarity.B]: 50,
      [Rarity.C]: 39
    }
  }
];
