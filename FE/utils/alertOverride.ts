// Global alert replacement
// Import this in your main App.tsx or index.tsx to override window.alert
// NOTE: window.confirm is NOT overridden because it must be synchronous
// Use confirmDialog() from utils/confirmDialog.ts instead

import { notify } from './notify';

// Override window.alert globally
if (typeof window !== 'undefined') {
    window.alert = function (message?: any) {
        const msg = String(message || '');

        // Determine type based on message content
        if (msg.toLowerCase().includes('thành công') || msg.toLowerCase().includes('đã')) {
            notify.success(msg);
        } else if (msg.toLowerCase().includes('lỗi') || msg.toLowerCase().includes('thất bại') || msg.toLowerCase().includes('failed') || msg.toLowerCase().includes('error')) {
            notify.error(msg);
        } else if (msg.toLowerCase().includes('vui lòng') || msg.toLowerCase().includes('please')) {
            notify.warning(msg);
        } else {
            notify.info(msg);
        }
    };
}

export { };
