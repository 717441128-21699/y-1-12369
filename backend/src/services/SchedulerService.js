const moment = require('moment');
const FinanceService = require('./FinanceService');
const PredictionService = require('./PredictionService');
const EnvironmentService = require('./EnvironmentService');
const MessageService = require('./MessageService');
const { Cow, EarTag, CowSensorData } = require('../models');

let healthCheckInterval = null;
let estrusCheckInterval = null;

const startScheduledTasks = (io) => {
  if (healthCheckInterval) clearInterval(healthCheckInterval);
  if (estrusCheckInterval) clearInterval(estrusCheckInterval);

  healthCheckInterval = setInterval(async () => {
    try {
      console.log('⏰ 执行健康检查定时任务:', new Date().toISOString());
      await runHealthCheck();
    } catch (error) {
      console.error('❌ 健康检查任务失败:', error);
    }
  }, 30 * 60 * 1000);

  estrusCheckInterval = setInterval(async () => {
    try {
      console.log('⏰ 执行发情检测定时任务:', new Date().toISOString());
      await runEstrusCheck();
    } catch (error) {
      console.error('❌ 发情检测任务失败:', error);
    }
  }, 60 * 60 * 1000);

  const now = new Date();
  const target = new Date(now);
  target.setHours(8, 0, 0, 0);
  
  let delay = target.getTime() - now.getTime();
  if (delay < 0) delay += 24 * 60 * 60 * 1000;

  setTimeout(async () => {
    await checkAndGenerateMonthlyReports();
    setInterval(checkAndGenerateMonthlyReports, 24 * 60 * 60 * 1000);
  }, delay);

  console.log('✅ 所有定时任务已启动');
};

const runHealthCheck = async () => {
  const cows = await Cow.findAll({
    where: { status: 'active' },
    include: [
      { association: 'earTag', where: { status: 'active' }, required: false }
    ]
  });

  for (const cow of cows) {
    try {
      const sensorData = await CowSensorData.findAll({
        where: { cowId: cow.id },
        order: [['timestamp', 'DESC']],
        limit: 10
      });

      if (sensorData.length > 0) {
        const prediction = await PredictionService.analyzeCowHealth(cow.id);
        if (prediction && prediction.riskLevel === 'high') {
          console.log(`🐄 牛只 ${cow.cowNo} 健康风险: ${prediction.predictedCondition}`);
        }
      }
    } catch (error) {
      console.error(`健康检查失败 - 牛只 ${cow.cowNo}:`, error.message);
    }
  }

  console.log(`✅ 健康检查完成，共检查 ${cows.length} 头牛只`);
};

const runEstrusCheck = async () => {
  const cows = await Cow.findAll({
    where: {
      status: 'active',
      reproductionStatus: { in: ['empty', 'lactating'] }
    },
    include: [
      { association: 'earTag', where: { status: 'active' }, required: false }
    ]
  });

  let detectedCount = 0;
  for (const cow of cows) {
    try {
      const prediction = await PredictionService.analyzeCowHealth(cow.id);
      if (prediction && prediction.predictionType === 'estrus' && prediction.confidence >= 70) {
        detectedCount++;
        console.log(`💕 牛只 ${cow.cowNo} 发情预测置信度: ${prediction.confidence}%`);
      }
    } catch (error) {
      console.error(`发情检测失败 - 牛只 ${cow.cowNo}:`, error.message);
    }
  }

  console.log(`✅ 发情检测完成，共检测 ${cows.length} 头牛只，疑似发情 ${detectedCount} 头`);
};

const checkAndGenerateMonthlyReports = async () => {
  const today = new Date();
  const dayOfMonth = today.getDate();
  
  console.log(`⏰ 检查月度报表生成: 每月第1天，今天是第${dayOfMonth}天`);

  if (dayOfMonth === 1 || process.env.FORCE_MONTHLY_REPORT === 'true') {
    try {
      console.log('📊 开始生成月度报表...');
      const results = await FinanceService.checkAndGenerateMonthlyReports();
      
      console.log(`✅ 月度报表生成完成: 成功 ${results.successCount} 个，失败 ${results.failCount} 个`);

      await MessageService.sendSystemMessage({
        type: 'report',
        title: '月度报表已生成',
        content: `本月运营报表已生成，共 ${results.successCount} 个牧场的报表可供查看`,
        targetRole: 'admin',
        actionUrl: '/finance/reports'
      });
    } catch (error) {
      console.error('❌ 月度报表生成失败:', error);
    }
  }
};

const stopScheduledTasks = () => {
  if (healthCheckInterval) {
    clearInterval(healthCheckInterval);
    healthCheckInterval = null;
  }
  if (estrusCheckInterval) {
    clearInterval(estrusCheckInterval);
    estrusCheckInterval = null;
  }
  console.log('⏹️ 所有定时任务已停止');
};

module.exports = {
  startScheduledTasks,
  stopScheduledTasks,
  runHealthCheck,
  runEstrusCheck,
  checkAndGenerateMonthlyReports
};
