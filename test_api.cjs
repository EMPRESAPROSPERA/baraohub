
const axios = require('axios');

async function testApi() {
    const companyId = 'f7e8d9c0-1234-5678-9abc-def012345678';
    try {
        const response = await axios.get('http://localhost:3000/v1/sales', {
            params: {
                companyId: companyId,
                type: 'furniture'
            }
        });
        console.log('API Response:', JSON.stringify(response.data, null, 2));
    } catch (error) {
        console.error('API Error:', error.response?.data || error.message);
    }
}

testApi();
