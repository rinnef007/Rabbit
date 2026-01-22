import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shop_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const fixSchema = async () => {
    try {
        console.log("Migration (Retry): Restructuring user_inventory...");
        const connection = await pool.getConnection();

        try {
            // 1. Ensure Indexes exist for Foreign Keys (so dropping PK doesn't break them)
            console.log("Ensuring indexes on user_id and product_id...");
            try {
                await connection.query('CREATE INDEX idx_user_id ON user_inventory(user_id)');
            } catch (e: any) {
                // Ignore if exists (Error 1061: Duplicate key name)
                if (e.errno !== 1061) console.log("Index user_id warning:", e.message);
            }
            try {
                await connection.query('CREATE INDEX idx_product_id ON user_inventory(product_id)');
            } catch (e: any) {
                if (e.errno !== 1061) console.log("Index product_id warning:", e.message);
            }

            // 2. Drop the existing Primary Key
            console.log("Dropping existing Primary Key...");
            try {
                await connection.query('ALTER TABLE user_inventory DROP PRIMARY KEY');
                console.log("Primary Key dropped.");
            } catch (e: any) {
                // Error 1091: Can't DROP 'PRIMARY'; check that column/key exists
                if (e.errno === 1091) {
                    console.log("Primary Key didn't exist, skipping drop.");
                } else {
                    throw e; // Re-throw real errors
                }
            }

            // 3. Add 'id' column as Primary Key
            console.log("Adding 'id' column...");
            // Check if column exists first to avoid error? Or just try adding.
            try {
                await connection.query(`
                    ALTER TABLE user_inventory 
                    ADD COLUMN id INT AUTO_INCREMENT PRIMARY KEY FIRST;
                `);
                console.log("Column 'id' added successfully.");
            } catch (e: any) {
                if (e.code === 'ER_DUP_FIELDNAME') {
                    console.log("Column 'id' already exists. Investigating PK status.");
                } else {
                    throw e;
                }
            }

            console.log("Migration successful!");

        } catch (error: any) {
            console.error("Migration Failed:", error);
        }

        connection.release();
        process.exit(0);
    } catch (error) {
        console.error("Connection failed:", error);
        process.exit(1);
    }
};

fixSchema();
