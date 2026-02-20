const axios = require('axios');

axios.get("http://localhost:3000/logs/by-reg/TN99K7022").then((res)=>{
    console.log(res.data);
}).catch((e)=>{
    console.log(e);
})