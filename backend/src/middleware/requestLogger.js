const requestLogger = (req, res, next) => {
  const now = new Date();
  const method = req.method;
  const url = req.originalUrl;
  const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'] || '';
  const userId = req.user?.id || 'unauthenticated';

  console.log(`[${now.toISOString()}] ${method} ${url} - IP: ${ip} - User: ${userId}`);

  res.on('finish', () => {
    const duration = Date.now() - now.getTime();
    const statusCode = res.statusCode;
    console.log(`[${now.toISOString()}] ${method} ${url} - Status: ${statusCode} - Duration: ${duration}ms`);
  });

  next();
};

module.exports = { requestLogger };
