
import mysql from 'mysql2/promise';

async function migrateAvatar() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'shop_db'
    });

    try {
        console.log('Adding avatar column to users table...');

        // Check if column exists, but easier to just try ADD COLUMN and catch/ignore if "Duplicate column"
        // Or better: use IF NOT EXISTS if MySQL version supports it (8.0.29+), otherwise catch error.

        // We want LONGTEXT to store base64 images
        try {
            await connection.query('ALTER TABLE users ADD COLUMN avatar LONGTEXT');
            console.log('Avatar column added successfully.');
        } catch (error: any) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('Avatar column already exists. Modifying to LONGTEXT...');
                await connection.query('ALTER TABLE users MODIFY COLUMN avatar LONGTEXT');
                console.log('Avatar column modified to LONGTEXT.');
            } else {
                throw error;
            }
        }

    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await connection.end();
    }
}

migrateAvatar();
