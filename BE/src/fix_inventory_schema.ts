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
        console.log("Checking user_inventory table...");
        const connection = await pool.getConnection();

        try {
            // Check if column exists (naive check by trying to select it, or just ALTER IGNORE?)
            // MySQL doesn't have ALTER TABLE IF NOT EXISTS for columns easily.
            // We'll try to add it. If it fails, it might exist.

            console.log("Attempting to add column 'obtained_at'...");
            await connection.query(`
                ALTER TABLE user_inventory 
                ADD COLUMN obtained_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
            `);
            console.log("Column 'obtained_at' added successfully.");
        } catch (error: any) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log("Column 'obtained_at' already exists.");
            } else {
                console.error("Error altering table:", error);
            }
        }

        connection.release();
        process.exit(0);
    } catch (error) {
        console.error("Migration failed:", error);
        process.exit(1);
    }
};

fixSchema();
