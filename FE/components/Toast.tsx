import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastProps {
    toast: ToastMessage;
    onClose: (id: string) => void;
}

const ToastItem: React.FC<ToastProps> = ({ toast, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose(toast.id);
        }, 3000); // Auto dismiss after 3 seconds

        return () => clearTimeout(timer);
    }, [toast.id, onClose]);

    const bgColors = {
        SUCCESS: 'bg-white border-l-4 border-green-500',
        ERROR: 'bg-white border-l-4 border-red-500',
        INFO: 'bg-white border-l-4 border-blue-500',
    };

    const icons = {
        SUCCESS: <CheckCircle className="w-5 h-5 text-green-500" />,
        ERROR: <AlertCircle className="w-5 h-5 text-red-500" />,
        INFO: <Info className="w-5 h-5 text-blue-500" />,
    };

    return (
        <div className={`flex items-start p-4 rounded-lg shadow-lg border border-slate-100 min-w-[300px] animate-in slide-in-from-right fade-in duration-300 ${bgColors[toast.type]}`}>
            <div className="flex-shrink-0 mr-3">
                {icons[toast.type]}
            </div>
            <div className="flex-1 mr-2">
                <p className="text-sm font-medium text-slate-800">{toast.message}</p>
            </div>
            <button onClick={() => onClose(toast.id)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
            </button>
        </div>
    );
};

export const ToastContainer = ({ toasts, removeToast }: { toasts: ToastMessage[], removeToast: (id: string) => void }) => {
    return (
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3">
            {toasts.map(toast => (
                <ToastItem key={toast.id} toast={toast} onClose={removeToast} />
            ))}
        </div>
    );
};
