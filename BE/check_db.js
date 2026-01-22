
const mysql = require('mysql2/promise');

async function checkConfig() {
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'shop_db'
        });

        const [rows] = await connection.query('SELECT * FROM site_config WHERE config_key = "bannerImages"');
        console.log('Current bannerImages in DB:', rows);

        await connection.end();
    } catch (err) {
        console.error('Error:', err);
    }
}

checkConfig();
