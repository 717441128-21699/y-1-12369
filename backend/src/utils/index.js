module.exports = {
  ...require('./response'),
  ...require('./date'),
  ...require('./generator'),
  
  calculateDistance: (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  },

  round: (num, decimals = 2) => {
    return Number(Math.round(num + 'e' + decimals) + 'e-' + decimals);
  },

  parseJSON: (str, defaultValue = null) => {
    try {
      return JSON.parse(str);
    } catch (e) {
      return defaultValue;
    }
  },

  stringifyJSON: (obj) => {
    return JSON.stringify(obj);
  },

  maskPhone: (phone) => {
    if (!phone || phone.length < 7) return phone;
    return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
  },

  getPaginationParams: (query) => {
    const page = parseInt(query.page) || 1;
    const pageSize = parseInt(query.pageSize) || 10;
    const offset = (page - 1) * pageSize;
    return { page, pageSize, offset, limit: pageSize };
  },

  buildWhereClause: (filters, operators = {}) => {
    const where = {};
    Object.keys(filters).forEach(key => {
      if (filters[key] !== undefined && filters[key] !== null && filters[key] !== '') {
        if (operators[key]) {
          where[key] = operators[key];
        } else {
          where[key] = filters[key];
        }
      }
    });
    return where;
  }
};
