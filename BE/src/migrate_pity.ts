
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

        // Check if column exists or just add it (ignoring if exists via safe query or just try/catch)
        // Simple approach: Try to add it, if error print it.
        console.log("Adding pity_count column to users table...");
        try {
            await connection.query("ALTER TABLE users ADD COLUMN pity_count INT DEFAULT 0");
            console.log("Column 'pity_count' added successfully.");
        } catch (e: any) {
            if (e.code === 'ER_DUP_FIELDNAME') {
                console.log("Column 'pity_count' already exists.");
            } else {
                console.error("Error adding column:", e);
            }
        }

        console.log("Migration complete.");
        await connection.end();
    } catch (err) {
        console.error("Error connecting or migrating:", err);
    }
};

run();
