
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

        // Update Products Table
        console.log("Modifying products table...");
        await connection.query("ALTER TABLE products MODIFY COLUMN image LONGTEXT");

        // Update Blind Bags Table
        console.log("Modifying blind_bags table...");
        await connection.query("ALTER TABLE blind_bags MODIFY COLUMN image LONGTEXT");

        console.log("Migration complete: Image columns updated to LONGTEXT.");
        await connection.end();
    } catch (err) {
        console.error("Error migrating:", err);
    }
};

run();
