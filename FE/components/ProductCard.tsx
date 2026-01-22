
import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';

interface ProductCardProps {
    product: Product;
    animationDelay?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, animationDelay }) => {
    const { navigateToProduct } = useStore();
    const [currentImage, setCurrentImage] = useState(product.image);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
        let interval: any;
        if (isHovered && product.images && product.images.length > 1) {
            let index = 0;
            // Cycle through images every 1.5s
            interval = setInterval(() => {
                index = (index + 1) % product.images!.length;
                setCurrentImage(product.images![index]);
            }, 1200);
        } else {
            setCurrentImage(product.image);
        }
        return () => clearInterval(interval);
    }, [isHovered, product.image, product.images]);

    return (
        <div
            className="group relative bg-white rounded-lg shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer hover-lift animate-slide-up"
            style={{ animationDelay: animationDelay || '0ms' }}
            onClick={() => navigateToProduct(product.id)}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="aspect-w-1 aspect-h-1 w-full overflow-hidden bg-gray-200 h-64 relative">
                <img
                    src={currentImage}
                    alt={product.name}
                    className={`h-full w-full object-contain object-center bg-white transition-transform duration-700 ${isHovered ? 'scale-110' : 'scale-100'}`}
                />
                {product.stock < 10 && (
                    <div className="absolute bottom-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded shadow-sm animate-pulse">
                        Sắp Cháy Hàng
                    </div>
                )}
            </div>
            <div className="p-4">
                <h3 className="text-lg font-medium text-slate-900 truncate group-hover:text-brand-600 transition-colors">
                    {product.name}
                </h3>
                <p className="mt-1 text-sm text-slate-500">{product.brand}</p>
                <div className="mt-2 flex items-center justify-between">
                    <span className="text-brand-600 font-bold">{product.price.toLocaleString()} đ</span>
                    <div className="flex items-center text-yellow-400 text-sm">
                        <Star className="w-4 h-4 fill-current" />
                        <span className="ml-1 text-slate-600">{product.rating}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};
