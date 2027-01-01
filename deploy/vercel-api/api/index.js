process.env.FLOWGATE_SERVERLESS = '1';
module.exports = require('../apps/api/dist/serverless.js').handle;
