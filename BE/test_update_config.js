
const axios = require('axios');

async function testUpdate() {
    try {
        console.log('Sending update request...');
        const response = await axios.put('http://localhost:3001/api/site-config', {
            bannerImages: [
                "https://via.placeholder.com/150",
                "https://via.placeholder.com/200"
            ]
        });
        console.log('Response:', response.data);
    } catch (error) {
        console.error('Error:', error.response ? error.response.data : error.message);
    }
}

testUpdate();
