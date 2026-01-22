import React from 'react';
import { useStore } from '../context/StoreContext';
import { Rarity, SkinType } from '../types';
import { Lock, Check, Star, Award, Sparkles, Box } from 'lucide-react';

export const Collection = () => {
    const { products, unlockedItems, setView } = useStore();

    // Group products by rarity
    const rarityGroups = [
        { type: Rarity.S, label: 'Huyền Thoại (Legendary)', color: 'text-yellow-500', bg: 'bg-yellow-50', border: 'border-yellow-200', icon: Star },
        { type: Rarity.A, label: 'Sử Thi (Epic)', color: 'text-purple-500', bg: 'bg-purple-50', border: 'border-purple-200', icon: Award },
        { type: Rarity.B, label: 'Hiếm (Rare)', color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-200', icon: Sparkles },
        { type: Rarity.C, label: 'Thường (Common)', color: 'text-slate-500', bg: 'bg-slate-50', border: 'border-slate-200', icon: Box },
    ];

    const calculateProgress = (rarity: Rarity) => {
        const total = products.filter(p => p.rarity === rarity).length;
        const unlocked = products.filter(p => p.rarity === rarity && unlockedItems.includes(p.id)).length;
        const percent = total === 0 ? 0 : Math.round((unlocked / total) * 100);
        return { total, unlocked, percent };
    };

    const overallProgress = Math.round((unlockedItems.length / products.length) * 100);

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header */}
            <div className="bg-white shadow-sm border-b border-slate-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Bộ Sưu Tập</h1>
                    <p className="text-slate-500">
                        Theo dõi hành trình khám phá thế giới mỹ phẩm của bạn. Mở khóa vật phẩm bằng cách mua hàng hoặc tham gia Túi Mù!
                    </p>

                    {/* Overall Progress Bar */}
                    <div className="mt-6 flex items-center">
                        <div className="flex-1 bg-slate-200 rounded-full h-3 overflow-hidden mr-4">
                            <div className="bg-brand-600 h-full rounded-full transition-all duration-1000" style={{ width: `${overallProgress}%` }}></div>
                        </div>
                        <span className="text-sm font-bold text-slate-700">{unlockedItems.length}/{products.length} ({overallProgress}%)</span>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
                {rarityGroups.map(group => {
                    const groupProducts = products.filter(p => p.rarity === group.type);
                    const stats = calculateProgress(group.type);
                    const Icon = group.icon;

                    if (groupProducts.length === 0) return null;

                    return (
                        <div key={group.type}>
                            <div className="flex items-center mb-6">
                                <div className={`p-2 rounded-lg ${group.bg} mr-3`}>
                                    <Icon className={`w-6 h-6 ${group.color}`} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-800">{group.label}</h2>
                                    <p className="text-xs text-slate-500 font-medium">Đã mở: {stats.unlocked}/{stats.total}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                                {groupProducts.map(product => {
                                    const isUnlocked = unlockedItems.includes(product.id);
                                    return (
                                        <div
                                            key={product.id}
                                            className={`relative aspect-[4/5] rounded-xl overflow-hidden shadow-sm border transaction-all duration-300 ${isUnlocked ? 'bg-white border-slate-200 hover:shadow-md' : 'bg-slate-100 border-slate-200/50'}`}
                                        >
                                            <div className="h-2/3 w-full relative">
                                                <img
                                                    src={product.image}
                                                    alt={product.name}
                                                    className={`w-full h-full object-cover transition-all ${isUnlocked ? '' : 'grayscale opacity-50 blur-[1px]'}`}
                                                />
                                                {!isUnlocked && (
                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                        <Lock className="w-8 h-8 text-slate-400 opacity-80" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="p-3">
                                                <h3 className={`font-medium text-sm line-clamp-2 mb-1 ${isUnlocked ? 'text-slate-800' : 'text-slate-400'}`}>{product.name}</h3>
                                                {isUnlocked ? (
                                                    <p className={`text-xs font-bold ${group.color}`}>{product.price.toLocaleString()} đ</p>
                                                ) : (
                                                    <p className="text-xs text-slate-400">Chưa mở khóa</p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
