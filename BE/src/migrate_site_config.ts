import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'shop_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function migrateSiteConfig() {
    const connection = await pool.getConnection();
    try {
        console.log('Creating site_config table...');

        await connection.query(`
            CREATE TABLE IF NOT EXISTS site_config (
                id INT PRIMARY KEY AUTO_INCREMENT,
                config_key VARCHAR(255) UNIQUE NOT NULL,
                config_value TEXT NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        console.log('✅ site_config table created');

        // Insert default shipping config
        const defaultShippingConfig = {
            cartStandardFee: 30000,
            cartExpressFee: 70000,
            freeShippingThreshold: 500000,
            warehouseStandardFee: 30000,
            warehouseExpressFee: 50000,
            warehouseFreeShippingThreshold: 5
        };

        await connection.query(`
            INSERT INTO site_config (config_key, config_value)
            VALUES ('shippingConfig', ?)
            ON DUPLICATE KEY UPDATE config_value = ?
        `, [JSON.stringify(defaultShippingConfig), JSON.stringify(defaultShippingConfig)]);

        console.log('✅ Default shipping config inserted');

        connection.release();
        console.log('Migration completed successfully!');
        process.exit(0);
    } catch (error) {
        connection.release();
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrateSiteConfig();
