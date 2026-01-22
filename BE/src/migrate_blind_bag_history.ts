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

async function migrate() {
    const connection = await pool.getConnection();

    try {
        console.log('Creating blind_bag_history table...');

        await connection.query(`
            CREATE TABLE IF NOT EXISTS blind_bag_history (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                bag_id VARCHAR(255) NOT NULL,
                bag_name VARCHAR(255) NOT NULL,
                product_id VARCHAR(255) NOT NULL,
                product_name VARCHAR(255) NOT NULL,
                product_image TEXT,
                rarity VARCHAR(50),
                opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_user_opened (user_id, opened_at DESC)
            )
        `);

        console.log('✓ blind_bag_history table created successfully');

        // Verify table structure
        const [rows] = await connection.query('DESCRIBE blind_bag_history');
        console.log('\nTable structure:');
        console.table(rows);

    } catch (error) {
        console.error('Migration failed:', error);
        throw error;
    } finally {
        connection.release();
        await pool.end();
    }
}

migrate().then(() => {
    console.log('\n✓ Migration completed successfully');
    process.exit(0);
}).catch(err => {
    console.error('\n✗ Migration failed:', err);
    process.exit(1);
});
