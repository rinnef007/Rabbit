
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { Product, SkinType, Address } from './types';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'your-secret-key'; // In prod, use .env

dotenv.config();

const app = express();
const PORT = 3001;

// PayOS Client
import payOS from './payos';

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Database Connection Pool
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // Default XAMPP user
    password: '', // Default XAMPP password is empty
    database: 'shop_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Initialize Database Tables
const initDb = async () => {
    try {
        const connection = await pool.getConnection();

        await connection.query(`
            CREATE TABLE IF NOT EXISTS site_config (
                config_key VARCHAR(255) PRIMARY KEY,
                config_value LONGTEXT
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS user_wishlist (
                user_id VARCHAR(255) NOT NULL,
                product_id VARCHAR(255) NOT NULL,
                added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, product_id)
            )
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS user_cart (
                user_id VARCHAR(255) NOT NULL,
                product_id VARCHAR(255) NOT NULL,
                quantity INT NOT NULL DEFAULT 1,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, product_id)
            )
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS user_inventory (
                user_id VARCHAR(255) NOT NULL,
                product_id VARCHAR(255) NOT NULL,
                obtained_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, product_id)
            )
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS payments (
                orderCode BIGINT PRIMARY KEY,
                amount INT NOT NULL,
                description VARCHAR(255),
                status VARCHAR(50) NOT NULL,
                user_id VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        connection.release();
        console.log('Database tables initialized');
    } catch (error) {
        console.error('Failed to initialize database tables:', error);
    }
};

initDb();

// TYPES
interface User {
    id: string;
    name: string;
    email: string;
    role: 'ADMIN' | 'USER';
    wallet_balance: number;
    avatar?: string;
}

// AUTH ENDPOINTS

// Register
app.post('/api/register', async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        const [existing]: any = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const userId = Math.random().toString(36).substr(2, 9);

        await pool.query(
            'INSERT INTO users (id, name, email, password, role, wallet_balance) VALUES (?, ?, ?, ?, ?, ?)',
            [userId, name, email, hashedPassword, 'USER', 0]
        );

        const token = jwt.sign({ id: userId, email, role: 'USER' }, JWT_SECRET, { expiresIn: '24h' });

        res.status(201).json({
            token,
            user: { id: userId, name, email, role: 'USER', walletBalance: 0, pityCount: 0 }
        });

    } catch (error) {
        console.error("Register Error:", error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const [rows]: any = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (rows.length === 0) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                walletBalance: Number(user.wallet_balance),
                avatar: user.avatar,
                pityCount: user.pity_count
            }
        });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ error: 'Server error' });
    }
});


// Get Current User (Session Persistence)
app.get('/api/me', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token provided' });

    const token = authHeader.split(' ')[1];

    try {
        const decoded: any = jwt.verify(token, JWT_SECRET);
        const [rows]: any = await pool.query('SELECT * FROM users WHERE id = ?', [decoded.id]);

        if (rows.length === 0) return res.status(404).json({ error: 'User not found' });

        const user = rows[0];

        // Fetch user inventory/unlocked items
        const [inventoryRows]: any = await pool.query('SELECT product_id FROM user_inventory WHERE user_id = ?', [user.id]);
        const unlockedItemIds = inventoryRows.map((row: any) => row.product_id);

        res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                walletBalance: Number(user.wallet_balance),
                avatar: user.avatar,
                unlockedItemIds,
                pityCount: user.pity_count
            }
        });
    } catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
    }
});

// Update User Profile
app.put('/api/users/:id', async (req, res) => {
    const { id } = req.params;
    const { name, email, avatar, role } = req.body;

    // TODO: Add proper auth middleware here to ensure user is updating themselves or is ADMIN

    try {
        const fieldsToUpdate = [];
        const values = [];

        if (name) { fieldsToUpdate.push('name = ?'); values.push(name); }
        if (email) { fieldsToUpdate.push('email = ?'); values.push(email); }
        if (avatar) { fieldsToUpdate.push('avatar = ?'); values.push(avatar); }
        if (role) { fieldsToUpdate.push('role = ?'); values.push(role); }

        const { password } = req.body;
        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);
            fieldsToUpdate.push('password = ?');
            values.push(hashedPassword);
        }

        if (fieldsToUpdate.length === 0) return res.json({ message: 'No changes' });

        values.push(id);

        await pool.query(
            `UPDATE users SET ${fieldsToUpdate.join(', ')} WHERE id = ?`,
            values
        );

        res.json({ success: true });
    } catch (error) {
        console.error("Update User Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Helper to map DB row to Product Interface
const mapProductFromDb = (row: any, skinTypes: string[], ingredients: any[]): any => {
    return {
        id: row.id,
        name: row.name,
        brand: row.brand || '',
        price: Number(row.price),
        originalPrice: row.original_price ? Number(row.original_price) : undefined,
        category: row.category,
        skinType: skinTypes, // Array of strings
        image: row.image,
        rating: Number(row.rating),
        reviews: row.reviews,
        description: row.description,
        ingredients: ingredients, // TODO: Fetch ingredients
        rarity: row.rarity,
        stock: row.stock,
        lowStockThreshold: row.low_stock_threshold
    };
};

// API: Get All Products
app.get('/api/products', async (req, res) => {
    try {
        const [productsRows]: any = await pool.query('SELECT * FROM products');

        // For a real app, optimize this N+1 query. For now, it's fine for small data.
        const productsWithDetails = await Promise.all(productsRows.map(async (product: any) => {
            const [skinRows]: any = await pool.query('SELECT skin_type FROM product_skin_types WHERE product_id = ?', [product.id]);
            const skinTypes = skinRows.map((r: any) => r.skin_type);

            // Mock ingredients for now or fetch if table exists
            const ingredients = [{ name: 'Active Ingredient', description: 'Good for skin' }];

            return mapProductFromDb(product, skinTypes, ingredients);
        }));

        res.json(productsWithDetails);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Database error' });
    }
});

// API: Get Single Product
app.get('/api/products/:id', async (req, res) => {
    try {
        const [rows]: any = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Not found' });

        const product = rows[0];
        const [skinRows]: any = await pool.query('SELECT skin_type FROM product_skin_types WHERE product_id = ?', [product.id]);
        const skinTypes = skinRows.map((r: any) => r.skin_type);

        res.json(mapProductFromDb(product, skinTypes, []));
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});

// API: Get Blind Bags
app.get('/api/blindbags', async (req, res) => {
    try {
        const [rows]: any = await pool.query('SELECT * FROM blind_bags');

        // Fetch all product IDs to show as potential items
        const [productRows]: any = await pool.query('SELECT id FROM products');
        const allProductIds = productRows.map((p: any) => p.id);

        const bags = rows.map((row: any) => ({
            ...row,
            price: Number(row.price),
            stock: row.stock,
            potentialItems: allProductIds,
            dropRates: {
                'Huyền Thoại': 1,
                'Sử Thi': 9,
                'Hiếm': 30,
                'Thường': 60
            }
        }));
        res.json(bags);
    } catch (error) {
        console.error("Get Blind Bags Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});


// API: Get Orders by User ID
app.get('/api/orders/:userId', async (req, res) => {
    try {
        const [ordersRows]: any = await pool.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [req.params.userId]);

        const orders = await Promise.all(ordersRows.map(async (order: any) => {
            const [itemsRows]: any = await pool.query(`
                SELECT oi.*, p.name, p.image, p.brand, p.price as original_product_price 
                FROM order_items oi 
                LEFT JOIN products p ON oi.product_id = p.id 
                WHERE oi.order_id = ?
            `, [order.id]);

            return {
                ...order,
                total: Number(order.total),
                items: itemsRows.map((item: any) => ({
                    id: item.product_id,
                    name: item.name || 'Unknown Product',
                    price: Number(item.price),
                    quantity: item.quantity,
                    image: item.image,
                    brand: item.brand
                })),
                date: order.created_at ? new Date(order.created_at).toISOString() : new Date().toISOString(),
                shippingAddress: order.shipping_address ? JSON.parse(order.shipping_address) : undefined,
                shippingMethod: order.shipping_method,
                type: order.type,
                userId: order.user_id // Map snake_case to camelCase
            };
        }));

        res.json(orders);
    } catch (error) {
        console.error("Get Orders Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

// API: Create Order
app.post('/api/orders', async (req, res) => {
    const { userId, items, total, shippingAddress, type = 'PURCHASE' } = req.body; // Basic structure

    if (!userId || !items || items.length === 0) {
        return res.status(400).json({ error: 'Invalid order data' });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const orderId = Math.random().toString(36).substr(2, 9).toUpperCase();

        await connection.query(
            'INSERT INTO orders (id, user_id, total, status, shipping_address, shipping_method, type, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
            [orderId, userId, total, 'Processing', JSON.stringify(shippingAddress), req.body.shippingMethod || 'STANDARD', type]
        );

        for (const item of items) {
            await connection.query(
                'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
                [orderId, item.id, item.quantity, item.price]
            );

            // Deduct stock if it's a product (checking if item.id exists in products)
            // For Blind Bags, we might need separate logic, but assuming products for simplicity first.
            // If type is WAREHOUSE_SHIP, maybe we don't deduct stock again?
            if (type === 'PURCHASE') {
                await connection.query('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.id]);
                await connection.query('UPDATE blind_bags SET stock = stock - ? WHERE id = ?', [item.quantity, item.id]);
            } else if (type === 'WAREHOUSE_SHIP' && item.inventoryId) {
                // If shipping from warehouse, remove from user_inventory
                console.log(`Removing from inventory: ${item.inventoryId}`);
                await connection.query('DELETE FROM user_inventory WHERE id = ?', [item.inventoryId]);
            }
        }

        await connection.commit();
        res.status(201).json({ success: true, orderId });

    } catch (error) {
        await connection.rollback();
        console.error("Create Order Error:", error);
        res.status(500).json({ error: 'Order creation failed' });
    } finally {
        connection.release();
    }
});



// --- ADMIN ENDPOINTS (Mock Authentication for Demo) ---
// In a real app, add middleware: const isAdmin = (req, res, next) => { ... }

// 1. PRODUCTS CRUD
app.post('/api/products', async (req, res) => {
    const p = req.body;
    try {
        await pool.query(
            'INSERT INTO products (id, name, brand, price, stock, category, image, description, rarity, low_stock_threshold) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [p.id, p.name, p.brand, p.price, p.stock, p.category, p.image, p.description, p.rarity, p.lowStockThreshold]
        );
        // Note: Skin types and ingredients would be separate tables/inserts
        res.status(201).json({ success: true, product: p });
    } catch (error) {
        console.error("Add Product Error:", error);
        res.status(500).json({ error: 'Failed to add product' });
    }
});

app.put('/api/products/:id', async (req, res) => {
    const p = req.body;
    try {
        await pool.query(
            'UPDATE products SET name=?, brand=?, price=?, stock=?, category=?, image=?, description=?, rarity=?, low_stock_threshold=? WHERE id=?',
            [p.name, p.brand, p.price, p.stock, p.category, p.image, p.description, p.rarity, p.lowStockThreshold, req.params.id]
        );
        res.json({ success: true, product: p });
    } catch (error) {
        console.error("Update Product Error:", error);
        res.status(500).json({ error: 'Failed to update product' });
    }
});

app.delete('/api/products/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

// 2. BLIND BAGS CRUD
app.post('/api/blindbags', async (req, res) => {
    const b = req.body;
    try {
        await pool.query(
            'INSERT INTO blind_bags (id, name, description, price, stock, image) VALUES (?, ?, ?, ?, ?, ?)',
            [b.id, b.name, b.description, b.price, b.stock, b.image]
        );
        res.status(201).json({ success: true, bag: b });
    } catch (error) {
        console.error("Add BlindBag Error:", error);
        res.status(500).json({ error: 'Failed to add blind bag' });
    }
});

app.put('/api/blindbags/:id', async (req, res) => {
    const b = req.body;
    try {
        await pool.query(
            'UPDATE blind_bags SET name=?, description=?, price=?, stock=?, image=? WHERE id=?',
            [b.name, b.description, b.price, b.stock, b.image, req.params.id]
        );
        res.json({ success: true, bag: b });
    } catch (error) {
        console.error("Update BlindBag Error:", error);
        res.status(500).json({ error: 'Failed to update blind bag' });
    }
});

app.delete('/api/blindbags/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM blind_bags WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete blind bag' });
    }
});

// 3. ORDER STATUS
app.put('/api/orders/:id/status', async (req, res) => {
    const { status } = req.body;
    try {
        await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
        res.json({ success: true, status });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update order status' });
    }
});

app.put('/api/orders/:id/address', async (req, res) => {
    const { shippingAddress } = req.body;
    try {
        await pool.query('UPDATE orders SET shipping_address = ? WHERE id = ?', [JSON.stringify(shippingAddress), req.params.id]);
        res.json({ success: true, shippingAddress });
    } catch (error) {
        console.error("Update Order Address Error:", error);
        res.status(500).json({ error: 'Failed to update order address' });
    }
});

// 4. USER ROLE
// 4. USER ROLE
app.put('/api/users/:id/role', async (req, res) => {
    const { role } = req.body;
    try {
        await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
        res.json({ success: true, role });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update user role' });
    }
});

// 5. ADDRESSES CRUD
app.get('/api/users/:userId/addresses', async (req, res) => {
    try {
        const [rows]: any = await pool.query('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', [req.params.userId]);
        const addresses = rows.map((row: any) => ({
            id: row.id,
            userId: row.user_id,
            label: row.label,
            recipientName: row.recipient_name,
            phone: row.phone,
            street: row.street,
            city: row.city,
            isDefault: Boolean(row.is_default)
        }));
        res.json(addresses);
    } catch (error) {
        console.error("Get Addresses Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/api/addresses', async (req, res) => {
    const { userId, label, recipientName, phone, street, city, isDefault } = req.body;

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        // If setting as default, unset others
        if (isDefault) {
            await connection.query('UPDATE addresses SET is_default = FALSE WHERE user_id = ?', [userId]);
        }

        const id = Math.random().toString(36).substr(2, 9); // Simple ID gen
        await connection.query(
            'INSERT INTO addresses (id, user_id, label, recipient_name, phone, street, city, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [id, userId, label, recipientName, phone, street, city, isDefault]
        );

        await connection.commit();
        res.status(201).json({ success: true, id });
    } catch (error) {
        await connection.rollback();
        console.error("Add Address Error:", error);
        res.status(500).json({ error: 'Failed to add address' });
    } finally {
        connection.release();
    }
});

app.put('/api/addresses/:id', async (req, res) => {
    const { userId, label, recipientName, phone, street, city, isDefault } = req.body;

    console.log(`Updating address ${req.params.id} for user ${userId}`, req.body);

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        if (isDefault) {
            await connection.query('UPDATE addresses SET is_default = FALSE WHERE user_id = ?', [userId]);
        }

        const [result] = await connection.query(
            'UPDATE addresses SET label=?, recipient_name=?, phone=?, street=?, city=?, is_default=? WHERE id=?',
            [label, recipientName, phone, street, city, isDefault ? 1 : 0, req.params.id]
        );
        console.log('Update result:', result);

        await connection.commit();
        res.json({ success: true });
    } catch (error) {
        await connection.rollback();
        console.error("Update Address Error:", error);
        res.status(500).json({ error: 'Failed to update address' });
    } finally {
        connection.release();
    }
});

app.delete('/api/addresses/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM addresses WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete address' });
    }
});

// --- SITE CONFIG ENDPOINTS ---

// Get Site Config
app.get('/api/site-config', async (req, res) => {
    try {
        const [rows]: any = await pool.query('SELECT * FROM site_config');
        const config: any = {};

        rows.forEach((row: any) => {
            try {
                config[row.config_key] = JSON.parse(row.config_value);
            } catch {
                config[row.config_key] = row.config_value;
            }
        });

        res.json(config);
    } catch (error) {
        console.error("Get Site Config Error:", error);
        res.status(500).json({ error: 'Failed to get site config' });
    }
});

// Get User Inventory
app.get('/api/inventory/:userId', async (req, res) => {
    try {
        const [rows]: any = await pool.query(
            `SELECT ui.id as inventory_id, ui.obtained_at, p.* 
             FROM user_inventory ui 
             JOIN products p ON ui.product_id = p.id 
             WHERE ui.user_id = ? 
             ORDER BY ui.obtained_at DESC`,
            [req.params.userId]
        );
        res.json(rows);
    } catch (error) {
        console.error("Get Inventory Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Update Site Config
app.put('/api/site-config', async (req, res) => {
    const updates = req.body; // { shippingConfig: {...}, bannerImages: [...], etc }
    console.log("Received site-config updates:", JSON.stringify(updates, null, 2));

    try {
        for (const [key, value] of Object.entries(updates)) {
            console.log(`Updating config key: ${key}`);
            const jsonValue = JSON.stringify(value);
            // console.log(`Value length for ${key}: ${jsonValue.length}`); 

            await pool.query(`
                INSERT INTO site_config (config_key, config_value)
                VALUES (?, ?)
                ON DUPLICATE KEY UPDATE config_value = ?
            `, [key, jsonValue, jsonValue]);
        }

        console.log("Site config updated successfully");
        res.json({ success: true });
    } catch (error) {
        console.error("Update Site Config Error:", error);
        res.status(500).json({ error: 'Failed to update site config' });
    }
});

// --- PAYOS PAYMENT ENDPOINTS ---

const YOUR_DOMAIN = 'http://localhost:3000'; // Frontend URL

app.post('/api/create-payment-link', async (req, res) => {
    const { amount, description, returnUrl, cancelUrl, userId } = req.body;

    if (!amount || !description || !returnUrl || !cancelUrl) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    // Ensure orderCode is numeric and within range.
    const orderCode = Number(String(Date.now()).slice(-6) + Math.floor(Math.random() * 1000));

    const body = {
        orderCode: orderCode, // Unique order code
        amount: amount,
        description: `${orderCode}`, // Use orderCode as description for clean transfer content
        returnUrl: returnUrl,
        cancelUrl: cancelUrl,
        expiredAt: Math.floor(Date.now() / 1000) + (10 * 60) // Expire in 10 minutes
    };

    try {
        // Save initial pending payment to DB
        await pool.query(
            'INSERT INTO payments (orderCode, amount, description, status, user_id) VALUES (?, ?, ?, ?, ?)',
            [orderCode, amount, description, 'PENDING', userId || null]
        );

        const paymentLinkResponse = await payOS.paymentRequests.create(body);

        res.json({
            checkoutUrl: paymentLinkResponse.checkoutUrl,
            qrCode: paymentLinkResponse.qrCode,
            orderCode: orderCode
        });
    } catch (error: any) {
        console.error("PayOS Create Link Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// --- Coupons API ---

app.get('/api/coupons', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM coupons');
        // Convert isActive to boolean explicitly if needed, though mysql2 usually handles 1/0
        const coupons = (rows as any[]).map(c => ({
            ...c,
            isActive: !!c.isActive
        }));
        res.json(coupons);
    } catch (error) {
        console.error("Fetch Coupons Error:", error);
        res.status(500).json({ error: 'Failed to fetch coupons' });
    }
});

app.post('/api/coupons', async (req, res) => {
    const { code, discount, type } = req.body;
    if (!code || discount === undefined || !type) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const id = Math.random().toString(36).substr(2, 9);

    try {
        await pool.query(
            'INSERT INTO coupons (id, code, discount, type, isActive, usageCount) VALUES (?, ?, ?, ?, ?, ?)',
            [id, code, discount, type, true, 0]
        );
        res.json({ success: true, coupon: { id, code, discount, type, isActive: true, usageCount: 0 } });
    } catch (error: any) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Coupon code already exists' });
        }
        console.error("Add Coupon Error:", error);
        res.status(500).json({ error: 'Failed to add coupon' });
    }
});

app.delete('/api/coupons/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM coupons WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        console.error("Delete Coupon Error:", error);
        res.status(500).json({ error: 'Failed to delete coupon' });
    }
});

app.put('/api/coupons/:id/toggle', async (req, res) => {
    try {
        // Toggle isActive status
        await pool.query(
            'UPDATE coupons SET isActive = NOT isActive WHERE id = ?',
            [req.params.id]
        );
        res.json({ success: true });
    } catch (error) {
        console.error("Toggle Coupon Error:", error);
        res.status(500).json({ error: 'Failed to toggle coupon' });
    }
});

app.post('/api/cancel-payment-link', async (req, res) => {
    try {
        const { orderCode } = req.body;
        if (!orderCode) return res.status(400).json({ error: "Missing orderCode" });

        const cancelledPaymentLink = await payOS.paymentRequests.cancel(orderCode);
        res.json(cancelledPaymentLink);
    } catch (error: any) {
        console.error("Cancel Payment Error:", error);
        res.status(500).json({ error: error.message || 'Failed to cancel payment' });
    }
});

app.get('/api/payment-status/:orderCode', async (req, res) => {
    try {
        const { orderCode } = req.params;
        if (!orderCode) return res.status(400).json({ error: "Missing orderCode" });

        const paymentLinkInfo = await payOS.paymentRequests.get(Number(orderCode));

        res.json({
            status: paymentLinkInfo.status, // PENDING, PAID, CANCELLED, etc.
            amountPaid: paymentLinkInfo.amountPaid,
            amountRemaining: paymentLinkInfo.amountRemaining
        });

        // Sync DB status
        await pool.query('UPDATE payments SET status = ? WHERE orderCode = ?', [paymentLinkInfo.status, orderCode]);
    } catch (error: any) {
        console.error("Get Payment Status Error:", error);
        res.status(500).json({ error: error.message || 'Failed to check status' });
    }
});

app.post('/api/payment-webhook', async (req, res) => {
    console.log("Webhook received:", req.body);
    // Handle success logic here (update order status, etc.)
    res.json({ success: true });
});

// --- ADMIN API: Get All Payments ---
app.get('/api/payments', async (req, res) => {
    try {
        const { userId } = req.query;
        let query = `
            SELECT p.*, u.name as userName, u.email as userEmail 
            FROM payments p
            LEFT JOIN users u ON p.user_id = u.id
        `;
        const params: any[] = [];

        if (userId) {
            query += ' WHERE p.user_id = ?';
            params.push(userId);
        }

        query += ' ORDER BY p.created_at DESC';

        const [rows]: any = await pool.query(query, params);
        res.json(rows);
    } catch (error) {
        console.error("GET All Payments Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.listen(PORT, () => {
    console.log(`Backend Server running on http://localhost:${PORT}`);
});


// API: Purchase & Open Blind Bag
app.post('/api/blindbags/purchase', async (req, res) => {
    const { userId, bagId } = req.body;

    if (!userId || !bagId) return res.status(400).json({ error: 'Missing data' });

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        // 1. Get Bag Info & Price
        const [bagRows]: any = await connection.query('SELECT * FROM blind_bags WHERE id = ?', [bagId]);
        if (bagRows.length === 0) throw new Error('Bag not found');
        const bag = bagRows[0];

        // 2. Check User Balance & Pity Count
        // In production, uncomment the wallet validation logic below.
        const [userRows]: any = await connection.query('SELECT wallet_balance, pity_count FROM users WHERE id = ?', [userId]);
        if (userRows.length === 0) throw new Error('User not found');
        const user = userRows[0];
        let currentPity = user.pity_count || 0;
        const PITY_LIMIT = 50;

        // DEMO: Skip balance check to allow free purchases
        // if (Number(user.wallet_balance) < Number(bag.price)) {
        //     return res.status(400).json({ error: 'Insufficient funds' });
        // }

        // 3. Deduct Stock (DEMO: Not deducting balance)
        // await connection.query('UPDATE users SET wallet_balance = wallet_balance - ? WHERE id = ?', [bag.price, userId]);
        await connection.query('UPDATE blind_bags SET stock = stock - 1 WHERE id = ?', [bagId]);

        // 4. Randomize Item 
        // Fetch all potential products (in real app, use bag-specific drop tables)
        const [allProducts]: any = await connection.query('SELECT id, name, rarity, image FROM products WHERE stock > 0');

        if (allProducts.length === 0) throw new Error('No products available');

        // Weighted Random Logic
        const rarityWeights: any = { 'Thường': 60, 'Hiếm': 30, 'Sử Thi': 9, 'Huyền Thoại': 1 };
        let weightedProducts: any[] = [];

        // PITY CHECK: If pity reached, filter only high tier items
        let isPityHit = false;
        if (currentPity + 1 >= PITY_LIMIT) {
            isPityHit = true;
            // Force Epic or Legend
            // Filter products to only 'Sử Thi' and 'Huyền Thoại'
            const highTierProducts = allProducts.filter((p: any) => p.rarity === 'Sử Thi' || p.rarity === 'Huyền Thoại');

            if (highTierProducts.length > 0) {
                // Use these products for the pool
                highTierProducts.forEach((p: any) => {
                    // Weight doesn't matter much if we force equality or keep relative weights
                    const weight = rarityWeights[p.rarity] || 10;
                    for (let i = 0; i < weight; i++) weightedProducts.push(p);
                });
            } else {
                // Fallback if no high tier items (should not happen in prod)
                allProducts.forEach((p: any) => weightedProducts.push(p));
            }
        } else {
            // Normal pool
            allProducts.forEach((p: any) => {
                const weight = rarityWeights[p.rarity] || 10;
                for (let i = 0; i < weight; i++) weightedProducts.push(p);
            });
        }

        const selectedProduct = weightedProducts[Math.floor(Math.random() * weightedProducts.length)];

        // Update Pity Count
        // Reset if gets S (Huyền Thoại) or A (Sử Thi)
        // Note: Logic says "Guaranteed EPIC+ at 50".
        // If they get it naturally before 50, valid to reset? Usually yes.
        // Let's reset if Rarity is S or A.
        let newPityCount = currentPity + 1;
        if (selectedProduct.rarity === 'Huyền Thoại' || selectedProduct.rarity === 'Sử Thi') {
            newPityCount = 0;
        }

        // Update User Pity
        await connection.query('UPDATE users SET pity_count = ? WHERE id = ?', [newPityCount, userId]);

        // 5. Grant Item (Add to Inventory)
        // Changed to INSERT (dropping IGNORE to allow duplicates) as per previous session fixes
        await connection.query(
            'INSERT INTO user_inventory (user_id, product_id) VALUES (?, ?)',
            [userId, selectedProduct.id]
        );

        // 6. Save to Blind Bag History
        const historyId = Math.random().toString(36).substr(2, 9);
        await connection.query(
            'INSERT INTO blind_bag_history (id, user_id, bag_id, bag_name, product_id, product_name, product_image, rarity, opened_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())',
            [historyId, userId, bagId, bag.name, selectedProduct.id, selectedProduct.name, selectedProduct.image, selectedProduct.rarity]
        );

        await connection.commit();

        res.json({
            success: true,
            item: selectedProduct,
            product: selectedProduct, // Frontend expects 'product' in result sometimes
            remainingBalance: Number(user.wallet_balance), // - price if we deducted
            newPityCount: newPityCount
        });

    } catch (error: any) {
        await connection.rollback();
        console.error("Blind Bag Error:", error);
        res.status(500).json({ error: error.message || 'Purchase failed' });
    } finally {
        connection.release();
    }
});

// --- BLIND BAG HISTORY ENDPOINT ---

// Get Blind Bag History
app.get('/api/blind-bag-history/:userId', async (req, res) => {
    try {
        const [rows]: any = await pool.query(
            'SELECT * FROM blind_bag_history WHERE user_id = ? ORDER BY opened_at DESC',
            [req.params.userId]
        );

        const history = rows.map((row: any) => ({
            id: row.id,
            bagName: row.bag_name,
            productName: row.product_name,
            productImage: row.product_image,
            rarity: row.rarity,
            openedAt: row.opened_at ? new Date(row.opened_at).toISOString() : new Date().toISOString()
        }));

        res.json(history);
    } catch (error) {
        console.error("Get Blind Bag History Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});


// --- WISHLIST ENDPOINTS ---

// Get Wishlist
app.get('/api/wishlist/:userId', async (req, res) => {
    console.log(`[GET] Wishlist for user: ${req.params.userId}`);
    try {
        const [rows]: any = await pool.query('SELECT product_id FROM user_wishlist WHERE user_id = ?', [req.params.userId]);
        const productIds = rows.map((r: any) => r.product_id);
        console.log(`[GET] Found items: ${productIds.length}`);
        res.json(productIds);
    } catch (error) {
        console.error("GET Wishlist Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Toggle Wishlist Item
app.post('/api/wishlist/toggle', async (req, res) => {
    const { userId, productId } = req.body;
    console.log(`[POST] Toggle Wishlist User: ${userId}, Product: ${productId}`);
    try {
        const [existing]: any = await pool.query('SELECT * FROM user_wishlist WHERE user_id = ? AND product_id = ?', [userId, productId]);

        if (existing.length > 0) {
            // Remove
            await pool.query('DELETE FROM user_wishlist WHERE user_id = ? AND product_id = ?', [userId, productId]);
            console.log(`[POST] Removed item`);
            res.json({ action: 'removed' });
        } else {
            // Add
            await pool.query('INSERT INTO user_wishlist (user_id, product_id) VALUES (?, ?)', [userId, productId]);
            console.log(`[POST] Added item`);
            res.json({ action: 'added' });
        }
    } catch (error) {
        console.error("POST Wishlist Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});



// --- CART ENDPOINTS ---

// Get Cart
app.get('/api/cart/:userId', async (req, res) => {
    try {
        const [rows]: any = await pool.query('SELECT product_id, quantity FROM user_cart WHERE user_id = ?', [req.params.userId]);
        // We only store ID and Qty. We need to fetch full product details to return to FE,
        // OR FE can allow just ID/Qty and map it to products it already has?
        // FE logic in StoreContext matches IDs to known products.
        // So sending back [{id, quantity}] is sufficient for FE to reconstruct if it has the product list.
        // However, StoreContext expects `CartItem` which is Product + quantity.
        // Let's send basic info and let FE map it, OR map it here.
        // FE `loadData` fetches all products. So FE can map.
        // Let's return the list of { productId, quantity }.
        res.json(rows.map((r: any) => ({
            id: r.product_id,
            quantity: r.quantity
        })));
    } catch (error) {
        console.error("GET Cart Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Update Cart Item (Add/Update)
app.post('/api/cart/item', async (req, res) => {
    const { userId, productId, quantity } = req.body;
    try {
        if (quantity > 0) {
            await pool.query(
                `INSERT INTO user_cart (user_id, product_id, quantity) 
                 VALUES (?, ?, ?) 
                 ON DUPLICATE KEY UPDATE quantity = ?`,
                [userId, productId, quantity, quantity]
            );
        } else {
            await pool.query('DELETE FROM user_cart WHERE user_id = ? AND product_id = ?', [userId, productId]);
        }
        res.json({ success: true });
    } catch (error) {
        console.error("Update Cart Item Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

// --- ADMIN API: Get All Orders ---
app.get('/api/orders', async (req, res) => {
    try {
        const [orders]: any = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');

        // Fetch items and user info for each order
        for (const order of orders) {
            const [items]: any = await pool.query(
                `SELECT oi.*, p.name, p.image, p.category 
                 FROM order_items oi 
                 JOIN products p ON oi.product_id = p.id 
                 WHERE oi.order_id = ?`,
                [order.id]
            );
            order.items = items;

            // Fetch User Basic Info
            const [userRows]: any = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [order.user_id]);
            if (userRows.length > 0) {
                order.userId = order.user_id; // Map for FE
                order.userName = userRows[0].name;
                order.userEmail = userRows[0].email;
            }

            // Parse shipping address
            try {
                if (typeof order.shipping_address === 'string') {
                    order.shippingAddress = JSON.parse(order.shipping_address);
                }
            } catch (e) {
                console.error("Error parsing shipping address", e);
            }

            // Convert date to ISO format
            if (order.created_at) {
                order.date = new Date(order.created_at).toISOString();
            }
        }
        res.json(orders);
    } catch (error) {
        console.error("GET All Orders Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

// --- ADMIN API: Get All Users ---
app.get('/api/users', async (req, res) => {
    try {
        const [users]: any = await pool.query('SELECT id, name, email, role, wallet_balance, avatar FROM users');
        res.json(users);
    } catch (error) {
        console.error("GET All Users Error:", error);
        res.status(500).json({ error: 'Database error' });
    }
});

// Clear Cart
app.delete('/api/cart/:userId', async (req, res) => {
    try {
        await pool.query('DELETE FROM user_cart WHERE user_id = ?', [req.params.userId]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});



