
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const run = async () => {
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'shop_db',
            multipleStatements: true
        });

        console.log("Connected to MySQL.");

        // Add columns if they don't exist
        const sql = `
            ALTER TABLE orders
            ADD COLUMN IF NOT EXISTS shipping_address JSON,
            ADD COLUMN IF NOT EXISTS shipping_method VARCHAR(50) DEFAULT 'STANDARD',
            ADD COLUMN IF NOT EXISTS type VARCHAR(50) DEFAULT 'PURCHASE';
        `;

        console.log("Updating Orders table schema...");
        await connection.query(sql);

        console.log("Migration complete!");
        await connection.end();
    } catch (err) {
        console.error("Error migrating:", err);
    }
};

run();
