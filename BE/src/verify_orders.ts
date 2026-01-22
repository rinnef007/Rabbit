
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const run = async () => {
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'shop_db'
        });

        console.log("Connected to MySQL.");

        // Check orders for the user from the logs
        const userId = 'ipunmatx8';
        const [orders]: any = await connection.query('SELECT * FROM orders WHERE user_id = ?', [userId]);

        console.log(`Found ${orders.length} orders for user ${userId}`);
        if (orders.length > 0) {
            console.log("First order:", orders[0]);
        } else {
            // Check all orders to see if any exist at all
            const [allOrders]: any = await connection.query('SELECT * FROM orders LIMIT 5');
            console.log(`Total orders in DB (limit 5): ${allOrders.length}`);
            if (allOrders.length > 0) console.log("Sample order:", allOrders[0]);
        }

        await connection.end();
    } catch (err) {
        console.error("Error verifying orders:", err);
    }
};

run();
