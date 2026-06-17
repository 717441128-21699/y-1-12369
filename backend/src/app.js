const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { connectDB, syncDB } = require('./models');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/requestLogger');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const cowRoutes = require('./routes/cows');
const earTagRoutes = require('./routes/earTags');
const milkingRoutes = require('./routes/milking');
const transportRoutes = require('./routes/transport');
const traceabilityRoutes = require('./routes/traceability');
const environmentRoutes = require('./routes/environment');
const financeRoutes = require('./routes/finance');
const alertRoutes = require('./routes/alerts');
const messageRoutes = require('./routes/messages');
const farmRoutes = require('./routes/farms');
const barnRoutes = require('./routes/barns');
const sensorRoutes = require('./routes/sensors');

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use(requestLogger);

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/public', express.static(path.join(__dirname, '../public')));

app.get('/api/health', (req, res) => {
  res.json({
    code: 200,
    message: 'success',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0'
    }
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cows', cowRoutes);
app.use('/api/ear-tags', earTagRoutes);
app.use('/api/milking', milkingRoutes);
app.use('/api/transport', transportRoutes);
app.use('/api/traceability', traceabilityRoutes);
app.use('/api/environment', environmentRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/farms', farmRoutes);
app.use('/api/barns', barnRoutes);
app.use('/api/sensors', sensorRoutes);

app.get('/api', (req, res) => {
  res.json({
    code: 200,
    message: 'success',
    data: {
      name: '大型奶牛牧场智慧养殖与乳品质量追溯平台 API',
      version: '1.0.0',
      docs: '/api/docs',
      endpoints: {
        auth: '/api/auth',
        users: '/api/users',
        cows: '/api/cows',
        earTags: '/api/ear-tags',
        milking: '/api/milking',
        transport: '/api/transport',
        traceability: '/api/traceability',
        environment: '/api/environment',
        finance: '/api/finance',
        alerts: '/api/alerts',
        messages: '/api/messages'
      }
    }
  });
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDB();
    console.log('✅ 数据库连接成功');

    await syncDB({ alter: process.env.DB_SYNC === 'true' });
    console.log('✅ 数据库同步完成');

    const server = app.listen(PORT, () => {
      console.log(`🚀 服务器运行在端口 ${PORT}`);
      console.log(`📍 健康检查: http://localhost:${PORT}/api/health`);
      console.log(`📍 API文档: http://localhost:${PORT}/api`);
    });

    const io = require('socket.io')(server, {
      cors: {
        origin: process.env.CORS_ORIGIN || '*',
        methods: ['GET', 'POST'],
        credentials: true
      }
    });

    const { setupSocket } = require('./config/socket');
    setupSocket(io);

    app.set('io', io);

    if (process.env.SCHEDULED_TASKS !== 'false') {
      const { startScheduledTasks } = require('./services/SchedulerService');
      startScheduledTasks(io);
      console.log('⏰ 定时任务已启动');
    }

    return server;
  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
module.exports = { app, startServer };
