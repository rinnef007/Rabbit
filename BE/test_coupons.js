const axios = require('axios');

async function testCoupons() {
    const API_URL = 'http://localhost:3001/api/coupons';
    let couponId;

    try {
        console.log('1. Testing ADD Coupon...');
        const addRes = await axios.post(API_URL, {
            code: 'TESTCODE123',
            discount: 10,
            type: 'percent'
        });
        console.log('ADD Response:', addRes.data);
        if (addRes.data.success && addRes.data.coupon) {
            couponId = addRes.data.coupon.id;
            console.log('Coupon created with ID:', couponId);
        } else {
            throw new Error('Failed to create coupon');
        }

        console.log('\n2. Testing GET Coupons...');
        const getRes = await axios.get(API_URL);
        console.log('GET Response count:', getRes.data.length);
        const createdCoupon = getRes.data.find(c => c.id === couponId);
        if (createdCoupon) {
            console.log('Found created coupon:', createdCoupon);
        } else {
            throw new Error('Created coupon not found in list');
        }

        console.log('\n3. Testing TOGGLE Coupon...');
        await axios.put(`${API_URL}/${couponId}/toggle`);
        const getRes2 = await axios.get(API_URL);
        const toggledCoupon = getRes2.data.find(c => c.id === couponId);
        console.log('Toggled active status:', toggledCoupon.isActive);

        console.log('\n4. Testing DELETE Coupon...');
        await axios.delete(`${API_URL}/${couponId}`);
        const getRes3 = await axios.get(API_URL);
        const deletedCoupon = getRes3.data.find(c => c.id === couponId);
        if (!deletedCoupon) {
            console.log('Coupon successfully deleted');
        } else {
            throw new Error('Coupon still exists after delete');
        }

        console.log('\nALL TESTS PASSED');

    } catch (error) {
        console.error('Test Failed:', error.response ? error.response.data : error.message);
    }
}

testCoupons();
