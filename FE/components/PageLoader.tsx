import React from 'react';
import { Loader2 } from 'lucide-react';

export const PageLoader = ({ message = "Đang tải..." }: { message?: string }) => {
    return (
        <div className="fixed inset-0 z-[100] bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">
            <div className="relative">
                <div className="absolute inset-0 bg-brand-200 rounded-full blur-xl opacity-50 animate-pulse"></div>
                <div className="bg-white p-4 rounded-full shadow-xl relative ring-1 ring-slate-100">
                    <Loader2 className="w-12 h-12 text-brand-600 animate-spin" />
                </div>
            </div>
            <h2 className="mt-8 text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand-600 to-brand-400 animate-pulse">
                Embemehoa
            </h2>
            <p className="mt-2 text-slate-400 text-sm font-medium">{message}</p>
        </div>
    );
};
