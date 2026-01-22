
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

        const sql = `
            CREATE TABLE IF NOT EXISTS user_inventory (
                user_id VARCHAR(50),
                product_id VARCHAR(50),
                acquired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, product_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            );
        `;

        console.log("Migrating User Inventory table...");
        await connection.query(sql);

        console.log("Migration complete!");
        await connection.end();
    } catch (err) {
        console.error("Error migrating:", err);
    }
};

run();
