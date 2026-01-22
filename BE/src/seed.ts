
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const run = async () => {
    try {
        // Connect without database selected first to create it if needed
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            multipleStatements: true
        });

        console.log("Connected to MySQL.");

        const schemaPath = path.join(__dirname, 'schema.sql');
        const sql = fs.readFileSync(schemaPath, 'utf8');

        console.log("Executing schema.sql...");
        await connection.query(sql);

        console.log("Database setup complete!");
        await connection.end();
    } catch (err) {
        console.error("Error setting up database:", err);
    }
};

run();
