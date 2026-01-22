const mysql = require('mysql2/promise');

async function createTable() {
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'shop_db'
        });

        const sql = `
            CREATE TABLE IF NOT EXISTS coupons (
                id VARCHAR(50) PRIMARY KEY,
                code VARCHAR(50) NOT NULL UNIQUE,
                discount DECIMAL(10,2) NOT NULL,
                type ENUM('percent', 'fixed') NOT NULL,
                isActive BOOLEAN DEFAULT TRUE,
                usageCount INT DEFAULT 0
            )
        `;

        await connection.query(sql);
        console.log('Coupons table created successfully');
        await connection.end();
    } catch (error) {
        console.error('Error creating table:', error);
    }
}

createTable();
