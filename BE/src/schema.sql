-- Create Database
CREATE DATABASE IF NOT EXISTS shop_db;
USE shop_db;

-- Products Table
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    brand VARCHAR(100),
    price DECIMAL(10, 2) NOT NULL,
    original_price DECIMAL(10, 2),
    category VARCHAR(50),
    image LONGTEXT,
    rating DECIMAL(2, 1) DEFAULT 0,
    reviews INT DEFAULT 0,
    description TEXT,
    rarity VARCHAR(20),
    stock INT DEFAULT 0,
    low_stock_threshold INT DEFAULT 10,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Product Ingredients (Many-to-Many or One-to-Many JSON simplified for now, or separate table)
-- For simplicity, storing as JSON if MySQL version supports it, else separate table. 
-- Let's use a separate table for cleaner SQL.
CREATE TABLE IF NOT EXISTS product_ingredients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id VARCHAR(50),
    name VARCHAR(100),
    description TEXT,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Product Skin Types (Many-to-Many)
CREATE TABLE IF NOT EXISTS product_skin_types (
    product_id VARCHAR(50),
    skin_type VARCHAR(50),
    PRIMARY KEY (product_id, skin_type),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Blind Bags Table
CREATE TABLE IF NOT EXISTS blind_bags (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image LONGTEXT,
    stock INT DEFAULT 0
);


-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255), -- In real app, hash this!
    role VARCHAR(20) DEFAULT 'USER',
    wallet_balance DECIMAL(15, 2) DEFAULT 0,
    pity_count INT DEFAULT 0,
    avatar LONGTEXT
);

-- Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50),
    total DECIMAL(15, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'Processing',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(50),
    product_id VARCHAR(50),
    quantity INT DEFAULT 1,
    price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);


-- Initial Mock Data Injection

-- Products
INSERT INTO products (id, name, brand, price, category, image, rating, reviews, description, rarity, stock) VALUES
('p1', 'Kem Gel Cấp Ẩm Hydra-Boost', 'AquaPure', 450000, 'Chăm Sóc Da', 'https://picsum.photos/400/400?random=1', 4.8, 124, 'Kem gel mỏng nhẹ giúp cấp ẩm tức thì mà không gây bít tắc lỗ chân lông.', 'Hiếm', 100),
('p2', 'Serum Trẻ Hóa Retinol', 'DermaLab', 890000, 'Chăm Sóc Da', 'https://picsum.photos/400/400?random=2', 4.9, 89, 'Công thức retinol tiên tiến giúp giảm nếp nhăn và cải thiện kết cấu da.', 'Sử Thi', 50),
('p3', 'Nước Hoa Hồng Làm Dịu Cica', 'GreenLeaf', 320000, 'Chăm Sóc Da', 'https://picsum.photos/400/400?random=3', 4.5, 210, 'Nước hoa hồng làm dịu với chiết xuất Rau Má giúp giảm mẩn đỏ.', 'Thường', 200),
('p4', 'Son Lì Velvet - Màu Ruby', 'LuxeBeauty', 550000, 'Trang Điểm', 'https://picsum.photos/400/400?random=4', 4.7, 340, 'Son lì lâu trôi với lớp finish thoải mái.', 'Hiếm', 150),
('p5', 'Phấn Bắt Sáng Golden Hour', 'GlowUp', 420000, 'Trang Điểm', 'https://picsum.photos/400/400?random=5', 4.6, 112, 'Tạo hiệu ứng căng bóng rạng rỡ với phấn bắt sáng mịn màng.', 'Thường', 80),
('p6', 'Máy Rửa Mặt Sóng Âm', 'TechSkin', 3500000, 'Dụng Cụ', 'https://picsum.photos/400/400?random=6', 5.0, 45, 'Thiết bị rửa mặt sóng âm cao cấp giúp làm sạch sâu lỗ chân lông.', 'Huyền Thoại', 10)
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Skin Types Mapping
INSERT IGNORE INTO product_skin_types (product_id, skin_type) VALUES
('p1', 'Da Dầu'), ('p1', 'Da Hỗn Hợp'),
('p2', 'Da Khô'), ('p2', 'Da Lão Hóa'),
('p3', 'Da Nhạy Cảm'), ('p3', 'Mọi Loại Da'),
('p4', 'Mọi Loại Da'),
('p5', 'Mọi Loại Da'),
('p6', 'Mọi Loại Da');

-- Blind Bags
INSERT INTO blind_bags (id, name, description, price, image, stock) VALUES
('bag_basic', 'Túi Khám Phá', 'Hoàn hảo cho người mới bắt đầu. Chứa chủ yếu các sản phẩm size du lịch và được yêu thích.', 199000, 'https://picsum.photos/400/400?random=10', 200),
('bag_luxury', 'Hộp Bí Ẩn Sang Trọng', 'Chỉ gồm các sản phẩm cao cấp. Cơ hội trúng Máy Rửa Mặt!', 999000, 'https://picsum.photos/400/400?random=11', 50)
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Initial Admin User
INSERT INTO users (id, name, email, password, role, wallet_balance) VALUES
('admin1', 'Admin User', 'admin@example.com', 'password123', 'ADMIN', 0),
('user1', 'Test User', 'user@example.com', 'password123', 'USER', 5000000)
ON DUPLICATE KEY UPDATE name=VALUES(name);
