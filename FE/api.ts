

import axios from 'axios';
import { Product, BlindBag, User, Address } from './types';

// API Base URL
// Development: uses /api (proxied to localhost:3001 by Vite)
// Production: uses VITE_API_URL from environment variables
const API_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
    baseURL: API_URL,
});

export const fetchProducts = async (): Promise<Product[]> => {
    const response = await api.get('/products');
    return response.data;
};

export const fetchProductById = async (id: string): Promise<Product> => {
    const response = await api.get(`/products/${id}`);
    return response.data;
};

export const fetchBlindBags = async (): Promise<BlindBag[]> => {
    const response = await api.get('/blindbags');
    return response.data;
};

export const loginApi = async (email: string, password: string) => {
    const response = await api.post('/login', { email, password });
    return response.data;
};


export const fetchCurrentUser = async (token: string) => {
    const response = await api.get('/me', {
        headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
};

export const registerApi = async (name: string, email: string, password: string) => {
    const response = await api.post('/register', { name, email, password });
    return response.data;
};

export const updateUserApi = async (userId: string, data: Partial<User>) => {
    const response = await api.put(`/users/${userId}`, data);
    return response.data;
};

export const createOrder = async (orderData: any) => {
    const response = await api.post('/orders', orderData);
    return response.data;
};

export const fetchOrders = async (userId: string) => {
    const response = await api.get(`/orders/${userId}`);
    return response.data;
};


export const purchaseBlindBag = async (userId: string, bagId: string) => {
    const response = await api.post('/blindbags/purchase', { userId, bagId });
    return response.data;
};

// --- ADMIN APIs ---
export const addProductApi = async (product: any) => {
    const response = await api.post('/products', product);
    return response.data;
};

export const updateProductApi = async (product: any) => {
    const response = await api.put(`/products/${product.id}`, product);
    return response.data;
};

export const deleteProductApi = async (id: string) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
};

export const addBlindBagApi = async (bag: any) => {
    const response = await api.post('/blindbags', bag);
    return response.data;
};

export const updateBlindBagApi = async (bag: any) => {
    const response = await api.put(`/blindbags/${bag.id}`, bag);
    return response.data;
};

export const deleteBlindBagApi = async (id: string) => {
    const response = await api.delete(`/blindbags/${id}`);
    return response.data;
};

export const updateOrderStatusApi = async (id: string, status: string) => {
    const response = await api.put(`/orders/${id}/status`, { status });
    return response.data;
};

export const updateUserRoleApi = async (id: string, role: string) => {
    const response = await api.put(`/users/${id}/role`, { role });
    return response.data;
};

// --- Address APIs ---
export const fetchAddresses = async (userId: string): Promise<Address[]> => {
    const response = await api.get(`/users/${userId}/addresses`);
    return response.data;
};

export const addAddressApi = async (address: Omit<Address, 'id'>) => {
    const response = await api.post('/addresses', address);
    return response.data;
};

export const updateAddressApi = async (address: Address) => {
    const response = await api.put(`/addresses/${address.id}`, address);
    return response.data;
};

export const deleteAddressApi = async (id: string) => {
    const response = await api.delete(`/addresses/${id}`);
    return response.data;
};
export const fetchWishlistApi = async (userId: string): Promise<string[]> => {
    const response = await api.get(`/wishlist/${userId}`);
    return response.data;
};

export const toggleWishlistApi = async (userId: string, productId: string) => {
    const response = await api.post('/wishlist/toggle', { userId, productId });
    return response.data;
};

export const fetchCartApi = async (userId: string) => {
    const response = await api.get(`/cart/${userId}`);
    return response.data;
};

export const updateCartItemApi = async (userId: string, productId: string, quantity: number) => {
    const response = await api.post('/cart/item', { userId, productId, quantity });
    return response.data;
};

export const clearCartApi = async (userId: string) => {
    const response = await api.delete(`/cart/${userId}`);
    return response.data;
};

export const fetchInventoryApi = async (userId: string) => {
    const response = await api.get(`/inventory/${userId}`);
    return response.data;
};

// --- Admin APIs ---

export const fetchAllOrdersApi = async () => {
    const response = await api.get('/orders');
    return response.data;
};

export const fetchAllUsersApi = async () => {
    const response = await api.get('/users');
    return response.data;
};
export const updateOrderAddressApi = async (id: string, shippingAddress: Address) => {
    const response = await api.put(`/orders/${id}/address`, { shippingAddress });
    return response.data;
};

// --- Site Config APIs ---
export const fetchSiteConfigApi = async () => {
    const response = await api.get('/site-config');
    return response.data;
};

export const updateSiteConfigApi = async (config: any) => {
    const response = await api.put('/site-config', config);
    return response.data;
};

// --- Blind Bag History API ---
export const fetchBlindBagHistory = async (userId: string) => {
    const response = await api.get(`/blind-bag-history/${userId}`);
    return response.data;
};

// ---// PayOS API
export const createPaymentLinkApi = async (data: {
    orderCode: number;
    amount: number;
    description: string;
    returnUrl: string;
    cancelUrl: string;
    expiredAt?: number;
    userId?: string;
}) => {
    const response = await api.post('/create-payment-link', data);
    return response.data;
};

export const checkPaymentStatusApi = async (orderCode: number) => {
    const response = await api.get(`/payment-status/${orderCode}`);
    return response.data; // { status: string, amountPaid: number, ... }
};

export const cancelPaymentLinkApi = async (orderCode: number) => {
    const response = await api.post('/cancel-payment-link', { orderCode });
    return response.data;
};

export const fetchPaymentsHistoryApi = async (userId?: string) => {
    const response = await api.get('/payments', { params: { userId } });
    return response.data;
};

// --- Coupons API ---
export const fetchCouponsApi = async () => {
    const response = await api.get('/coupons');
    return response.data;
};

export const addCouponApi = async (couponData: any) => {
    const response = await api.post('/coupons', couponData);
    return response.data;
};

export const deleteCouponApi = async (id: string) => {
    const response = await api.delete(`/coupons/${id}`);
    return response.data;
};

export const toggleCouponApi = async (id: string) => {
    const response = await api.put(`/coupons/${id}/toggle`);
    return response.data;
};
