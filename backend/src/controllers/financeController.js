const { Op } = require('sequelize');
const PDFDocument = require('pdfkit');
const {
  FinanceReport,
  Farm,
  User
} = require('../models');
const FinanceService = require('../services/FinanceService');
const MessageService = require('../services/MessageService');
const {
  success,
  error,
  paginate,
  getPaginationParams,
  buildWhereClause,
  parseJSON,
  formatDate,
  round,
  getStartOfMonth,
  getEndOfMonth
} = require('../utils');

const getFinanceReports = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { reportNo, reportType, reportPeriod, status, farmId, startDate, endDate } = req.query;

    const filters = { reportType, status, farmId };
    const operators = {};

    if (reportNo) {
      operators.reportNo = { [Op.like]: `%${reportNo}%` };
    }

    if (reportPeriod) {
      operators.reportPeriod = { [Op.like]: `%${reportPeriod}%` };
    }

    if (startDate && endDate) {
      operators.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await FinanceReport.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name']
        },
        {
          model: User,
          as: 'generator',
          attributes: ['id', 'realName']
        }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取财务报表列表成功');
  } catch (err) {
    error(res, '获取财务报表列表失败: ' + err.message, 500);
  }
};

const getReportById = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await FinanceReport.findByPk(id, {
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name', 'address']
        },
        {
          model: User,
          as: 'generator',
          attributes: ['id', 'realName']
        }
      ]
    });

    if (!report) {
      return error(res, '报表不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && report.farmId && report.farmId !== req.user.farmId) {
      return error(res, '无权查看其他牧场的报表', 403);
    }

    const reportData = report.toJSON();
    reportData.farmIds = parseJSON(report.farmIds);
    reportData.comparisonData = parseJSON(report.comparisonData);
    reportData.indicators = parseJSON(report.indicators);
    reportData.pushReceivers = parseJSON(report.pushReceivers);

    success(res, reportData, '获取报表详情成功');
  } catch (err) {
    error(res, '获取报表详情失败: ' + err.message, 500);
  }
};

const generateMonthlyReport = async (req, res) => {
  try {
    const { reportDate, farmId } = req.body;

    if (!reportDate) {
      return error(res, '报表日期为必填项', 400);
    }

    let targetFarmId = farmId;
    if (req.user.role !== 'admin' && req.user.farmId) {
      targetFarmId = req.user.farmId;
    }

    const report = await FinanceService.generateMonthlyReport(new Date(reportDate), targetFarmId);

    success(res, report, '生成月度报表成功', 201);
  } catch (err) {
    error(res, '生成月度报表失败: ' + err.message, 500);
  }
};

const generateAllMonthlyReports = async (req, res) => {
  try {
    const { reportDate } = req.body;

    if (!reportDate) {
      return error(res, '报表日期为必填项', 400);
    }

    if (req.user.role !== 'admin') {
      return error(res, '只有管理员可以为所有牧场生成报表', 403);
    }

    const reports = await FinanceService.generateMonthlyReport(new Date(reportDate), null);

    success(res, reports, '为所有牧场生成月度报表成功', 201);
  } catch (err) {
    error(res, '为所有牧场生成月度报表失败: ' + err.message, 500);
  }
};

const downloadReportPDF = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await FinanceReport.findByPk(id, {
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name', 'address']
        }
      ]
    });

    if (!report) {
      return error(res, '报表不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && report.farmId && report.farmId !== req.user.farmId) {
      return error(res, '无权下载其他牧场的报表', 403);
    }

    const reportData = report.toJSON();
    reportData.farmIds = parseJSON(report.farmIds);
    reportData.comparisonData = parseJSON(report.comparisonData);

    const doc = new PDFDocument({
      size: 'A4',
      margin: 50
    });

    const filename = `财务报表_${report.reportNo}_${report.reportPeriod}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    doc.pipe(res);

    doc.fontSize(20).text('奶牛牧场运营月报', { align: 'center' });
    doc.moveDown();

    doc.fontSize(12).text(`报表编号: ${report.reportNo}`, { align: 'left' });
    doc.text(`报告期间: ${report.reportPeriod}`);
    doc.text(`生成时间: ${formatDate(report.generatedAt || report.createdAt)}`);
    if (report.farm) {
      doc.text(`牧场名称: ${report.farm.name}`);
    }
    doc.moveDown();

    doc.fontSize(14).text('一、牛群情况', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    doc.text(`期末存栏: ${report.totalCows || 0} 头`);
    doc.text(`本期新增: ${report.newCows || 0} 头`);
    doc.text(`本期死亡: ${report.deadCows || 0} 头`);
    doc.text(`本期淘汰: ${report.eliminatedCows || 0} 头`);
    doc.text(`死亡率: ${((report.deathRate || 0) * 100).toFixed(2)}%`);
    doc.text(`淘汰率: ${((report.eliminationRate || 0) * 100).toFixed(2)}%`);
    doc.moveDown();

    doc.fontSize(14).text('二、生产情况', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    doc.text(`泌乳牛头数: ${report.milkingCows || 0} 头`);
    doc.text(`总产奶量: ${report.totalMilkWeight || 0} kg`);
    doc.text(`日均单产: ${report.avgDailyMilkPerCow || 0} kg/头`);
    doc.text(`平均乳脂率: ${report.milkFatAvg || '-'}%`);
    doc.text(`平均蛋白率: ${report.milkProteinAvg || '-'}%`);
    doc.text(`特级奶比率: ${((report.premiumMilkRatio || 0) * 100).toFixed(2)}%`);
    doc.text(`不合格奶量: ${report.rejectedMilkWeight || 0} kg`);
    doc.moveDown();

    doc.fontSize(14).text('三、健康情况', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    doc.text(`发病牛头数: ${report.sickCows || 0} 头`);
    doc.text(`发病次数: ${report.sickCases || 0} 次`);
    doc.text(`发病率: ${((report.incidenceRate || 0) * 100).toFixed(2)}%`);
    doc.text(`治疗费用: ¥${report.treatmentCost || 0}`);
    doc.text(`疫苗费用: ¥${report.vaccineCost || 0}`);
    doc.text(`疾病损失率: ${((report.diseaseLossRate || 0) * 100).toFixed(2)}%`);
    doc.moveDown();

    doc.fontSize(14).text('四、财务情况', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    doc.text(`鲜奶收入: ¥${(report.milkIncome || 0).toLocaleString()}`);
    doc.text(`淘汰牛收入: ¥${(report.eliminatedCowIncome || 0).toLocaleString()}`);
    doc.text(`总收入: ¥${(report.totalIncome || 0).toLocaleString()}`);
    doc.moveDown(0.5);
    doc.text(`饲料费用: ¥${(report.feedCost || 0).toLocaleString()}`);
    doc.text(`人工成本: ¥${(report.laborCost || 0).toLocaleString()}`);
    doc.text(`医疗费用: ¥${(report.totalMedicalCost || 0).toLocaleString()}`);
    doc.text(`运输费用: ¥${(report.transportCost || 0).toLocaleString()}`);
    doc.text(`总成本: ¥${(report.totalCost || 0).toLocaleString()}`);
    doc.moveDown(0.5);
    doc.text(`净利润: ¥${(report.netProfit || 0).toLocaleString()}`);
    doc.text(`单头利润: ¥${report.profitPerCow || 0}`);
    doc.text(`利润率: ${((report.profitMargin || 0) * 100).toFixed(2)}%`);
    doc.moveDown();

    if (report.analysis) {
      doc.fontSize(14).text('五、分析说明', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12).text(report.analysis);
      doc.moveDown();
    }

    if (report.recommendations) {
      doc.fontSize(14).text('六、改进建议', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12).text(report.recommendations);
      doc.moveDown();
    }

    if (reportData.comparisonData && reportData.comparisonData.length > 0) {
      doc.fontSize(14).text('七、牧场对比', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12);
      reportData.comparisonData.forEach((item, index) => {
        doc.text(`${index + 1}. 牧场${item.farmId}: 单头利润 ¥${item.profitPerCow || 0}`);
      });
    }

    doc.end();
  } catch (err) {
    error(res, '下载报表PDF失败: ' + err.message, 500);
  }
};

const getReportStatistics = async (req, res) => {
  try {
    const { period, farmId } = req.query;

    let where = {};

    if (period) {
      where.reportPeriod = period;
    }

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    } else if (farmId) {
      where.farmId = farmId;
    }

    const reports = await FinanceReport.findAll({
      where,
      order: [['reportPeriod', 'DESC']],
      attributes: [
        'reportPeriod', 'totalCows', 'totalMilkWeight', 'avgDailyMilkPerCow',
        'totalIncome', 'totalCost', 'netProfit', 'profitPerCow', 'profitMargin',
        'incidenceRate', 'premiumMilkRatio'
      ]
    });

    const statistics = {
      totalReports: reports.length,
      latestReport: reports[0] || null,
      avgTotalCows: round(reports.reduce((sum, r) => sum + (r.totalCows || 0), 0) / (reports.length || 1), 0),
      avgTotalMilkWeight: round(reports.reduce((sum, r) => sum + (r.totalMilkWeight || 0), 0) / (reports.length || 1), 2),
      avgNetProfit: round(reports.reduce((sum, r) => sum + (r.netProfit || 0), 0) / (reports.length || 1), 2),
      avgProfitPerCow: round(reports.reduce((sum, r) => sum + (r.profitPerCow || 0), 0) / (reports.length || 1), 2),
      trend: reports.slice(0, 12).reverse()
    };

    success(res, statistics, '获取报表统计指标成功');
  } catch (err) {
    error(res, '获取报表统计指标失败: ' + err.message, 500);
  }
};

const getComparisonAnalysis = async (req, res) => {
  try {
    const { period, farmIds } = req.query;

    if (!period) {
      return error(res, '报告期间为必填项', 400);
    }

    let where = {
      reportPeriod: period,
      reportType: 'monthly'
    };

    if (farmIds) {
      const farmIdArray = Array.isArray(farmIds) ? farmIds : farmIds.split(',');
      where.farmId = { [Op.in]: farmIdArray };
    }

    const reports = await FinanceReport.findAll({
      where,
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name']
        }
      ]
    });

    const comparisonData = reports.map(report => ({
      farmId: report.farmId,
      farmName: report.farm?.name,
      totalCows: report.totalCows,
      totalMilkWeight: report.totalMilkWeight,
      avgDailyMilkPerCow: report.avgDailyMilkPerCow,
      premiumMilkRatio: report.premiumMilkRatio,
      incidenceRate: report.incidenceRate,
      totalIncome: report.totalIncome,
      totalCost: report.totalCost,
      netProfit: report.netProfit,
      profitPerCow: report.profitPerCow,
      profitMargin: report.profitMargin,
      feedCostPerCow: report.feedCostPerCow,
      costPerKgMilk: report.costPerKgMilk
    }));

    const summary = {
      period,
      farmCount: comparisonData.length,
      bestProfitFarm: comparisonData.reduce((best, current) =>
        (current.profitPerCow || 0) > (best.profitPerCow || 0) ? current : best),
      bestMilkFarm: comparisonData.reduce((best, current) =>
        (current.avgDailyMilkPerCow || 0) > (best.avgDailyMilkPerCow || 0) ? current : best),
      avgMetrics: {
        totalCows: round(comparisonData.reduce((sum, d) => sum + (d.totalCows || 0), 0) / (comparisonData.length || 1), 0),
        avgDailyMilkPerCow: round(comparisonData.reduce((sum, d) => sum + (d.avgDailyMilkPerCow || 0), 0) / (comparisonData.length || 1), 2),
        netProfit: round(comparisonData.reduce((sum, d) => sum + (d.netProfit || 0), 0) / (comparisonData.length || 1), 2),
        profitPerCow: round(comparisonData.reduce((sum, d) => sum + (d.profitPerCow || 0), 0) / (comparisonData.length || 1), 2)
      }
    };

    success(res, { comparisonData, summary }, '获取多牧场运营对比分析成功');
  } catch (err) {
    error(res, '获取多牧场运营对比分析失败: ' + err.message, 500);
  }
};

const getMetricsTrend = async (req, res) => {
  try {
    const { startPeriod, endPeriod, farmId, metrics } = req.query;

    if (!startPeriod || !endPeriod) {
      return error(res, '开始和结束期间为必填项', 400);
    }

    let where = {
      reportPeriod: {
        [Op.between]: [startPeriod, endPeriod]
      },
      reportType: 'monthly'
    };

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    } else if (farmId) {
      where.farmId = farmId;
    }

    const reports = await FinanceReport.findAll({
      where,
      order: [['reportPeriod', 'ASC']]
    });

    const metricList = metrics ? metrics.split(',') : [
      'totalCows', 'totalMilkWeight', 'avgDailyMilkPerCow',
      'totalIncome', 'totalCost', 'netProfit',
      'profitPerCow', 'incidenceRate', 'premiumMilkRatio'
    ];

    const trendData = reports.map(report => {
      const item = { period: report.reportPeriod };
      metricList.forEach(metric => {
        item[metric] = report[metric];
      });
      return item;
    });

    success(res, { trendData, metrics: metricList }, '获取指标趋势分析成功');
  } catch (err) {
    error(res, '获取指标趋势分析失败: ' + err.message, 500);
  }
};

const getDashboardData = async (req, res) => {
  try {
    const now = new Date();
    const currentPeriod = now.toISOString().slice(0, 7);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 7);

    let where = {
      reportPeriod: { [Op.in]: [currentPeriod, lastMonth] }
    };

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const reports = await FinanceReport.findAll({
      where,
      order: [['reportPeriod', 'DESC']]
    });

    const currentReport = reports.find(r => r.reportPeriod === currentPeriod);
    const lastReport = reports.find(r => r.reportPeriod === lastMonth);

    const calculateChange = (current, last) => {
      if (!last || last === 0) return null;
      return round(((current - last) / last) * 100, 2);
    };

    const dashboard = {
      currentPeriod,
      lastPeriod: lastMonth,
      keyMetrics: {
        totalCows: {
          current: currentReport?.totalCows || 0,
          last: lastReport?.totalCows || 0,
          change: calculateChange(currentReport?.totalCows, lastReport?.totalCows)
        },
        totalMilkWeight: {
          current: currentReport?.totalMilkWeight || 0,
          last: lastReport?.totalMilkWeight || 0,
          change: calculateChange(currentReport?.totalMilkWeight, lastReport?.totalMilkWeight)
        },
        totalIncome: {
          current: currentReport?.totalIncome || 0,
          last: lastReport?.totalIncome || 0,
          change: calculateChange(currentReport?.totalIncome, lastReport?.totalIncome)
        },
        netProfit: {
          current: currentReport?.netProfit || 0,
          last: lastReport?.netProfit || 0,
          change: calculateChange(currentReport?.netProfit, lastReport?.netProfit)
        },
        profitPerCow: {
          current: currentReport?.profitPerCow || 0,
          last: lastReport?.profitPerCow || 0,
          change: calculateChange(currentReport?.profitPerCow, lastReport?.profitPerCow)
        }
      },
      costBreakdown: currentReport ? {
        feedCost: currentReport.feedCost || 0,
        laborCost: currentReport.laborCost || 0,
        medicalCost: currentReport.totalMedicalCost || 0,
        transportCost: currentReport.transportCost || 0,
        otherCost: currentReport.otherCost || 0,
        totalCost: currentReport.totalCost || 0
      } : null,
      incomeBreakdown: currentReport ? {
        milkIncome: currentReport.milkIncome || 0,
        eliminatedCowIncome: currentReport.eliminatedCowIncome || 0,
        otherIncome: currentReport.otherIncome || 0,
        totalIncome: currentReport.totalIncome || 0
      } : null,
      qualityMetrics: {
        avgDailyMilkPerCow: currentReport?.avgDailyMilkPerCow || 0,
        premiumMilkRatio: currentReport?.premiumMilkRatio || 0,
        incidenceRate: currentReport?.incidenceRate || 0,
        rejectionRate: currentReport?.rejectionRate || 0
      },
      latestAnalysis: currentReport?.analysis || '',
      recommendations: currentReport?.recommendations || ''
    };

    success(res, dashboard, '获取管理层仪表盘数据成功');
  } catch (err) {
    error(res, '获取管理层仪表盘数据失败: ' + err.message, 500);
  }
};

const sendReportNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const { receiverIds } = req.body;

    const report = await FinanceReport.findByPk(id);

    if (!report) {
      return error(res, '报表不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && report.farmId && report.farmId !== req.user.farmId) {
      return error(res, '无权推送其他牧场的报表通知', 403);
    }

    const messages = await MessageService.sendReportMessage(report);

    await report.update({
      pushStatus: 'success',
      pushedAt: new Date(),
      pushReceivers: JSON.stringify(messages.map(m => ({
        id: m.receiverId,
        role: m.receiverRole,
        messageId: m.id
      })))
    });

    success(res, { messages, count: messages.length }, '推送报表通知成功');
  } catch (err) {
    error(res, '推送报表通知失败: ' + err.message, 500);
  }
};

const checkAndGenerateMonthlyReports = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return error(res, '只有管理员可以执行此操作', 403);
    }

    const result = await FinanceService.checkAndGenerateMonthlyReports();

    if (result) {
      success(res, { reports: result, generated: true }, '检查并自动生成月报成功');
    } else {
      success(res, { reports: [], generated: false }, '无需生成月报');
    }
  } catch (err) {
    error(res, '检查并自动生成月报失败: ' + err.message, 500);
  }
};

const getCostAnalysis = async (req, res) => {
  try {
    const { startPeriod, endPeriod, farmId } = req.query;

    if (!startPeriod || !endPeriod) {
      return error(res, '开始和结束期间为必填项', 400);
    }

    let where = {
      reportPeriod: {
        [Op.between]: [startPeriod, endPeriod]
      },
      reportType: 'monthly'
    };

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    } else if (farmId) {
      where.farmId = farmId;
    }

    const reports = await FinanceReport.findAll({
      where,
      order: [['reportPeriod', 'ASC']]
    });

    const totalCostSum = reports.reduce((sum, r) => sum + (r.totalCost || 0), 0);

    const costAnalysis = {
      periodRange: `${startPeriod} ~ ${endPeriod}`,
      totalPeriods: reports.length,
      costSummary: {
        totalFeedCost: round(reports.reduce((sum, r) => sum + (r.feedCost || 0), 0), 2),
        totalLaborCost: round(reports.reduce((sum, r) => sum + (r.laborCost || 0), 0), 2),
        totalMedicalCost: round(reports.reduce((sum, r) => sum + (r.totalMedicalCost || 0), 0), 2),
        totalEnergyCost: round(reports.reduce((sum, r) => sum + (r.energyCost || 0), 0), 2),
        totalEquipmentCost: round(reports.reduce((sum, r) => sum + (r.equipmentCost || 0), 0), 2),
        totalTransportCost: round(reports.reduce((sum, r) => sum + (r.transportCost || 0), 0), 2),
        totalOtherCost: round(reports.reduce((sum, r) => sum + (r.otherCost || 0), 0), 2),
        totalCost: round(totalCostSum, 2)
      },
      costStructure: {
        feedCostRatio: totalCostSum > 0
          ? round((reports.reduce((sum, r) => sum + (r.feedCost || 0), 0) / totalCostSum) * 100, 2)
          : 0,
        laborCostRatio: totalCostSum > 0
          ? round((reports.reduce((sum, r) => sum + (r.laborCost || 0), 0) / totalCostSum) * 100, 2)
          : 0,
        medicalCostRatio: totalCostSum > 0
          ? round((reports.reduce((sum, r) => sum + (r.totalMedicalCost || 0), 0) / totalCostSum) * 100, 2)
          : 0
      },
      perUnitMetrics: {
        avgFeedCostPerCow: round(reports.reduce((sum, r) => sum + (r.feedCostPerCow || 0), 0) / (reports.length || 1), 2),
        avgCostPerKgMilk: round(reports.reduce((sum, r) => sum + (r.costPerKgMilk || 0), 0) / (reports.length || 1), 2),
        avgProfitPerCow: round(reports.reduce((sum, r) => sum + (r.profitPerCow || 0), 0) / (reports.length || 1), 2)
      },
      trend: reports.map(r => ({
        period: r.reportPeriod,
        feedCost: r.feedCost,
        laborCost: r.laborCost,
        totalCost: r.totalCost,
        netProfit: r.netProfit
      }))
    };

    success(res, costAnalysis, '获取成本分析报告成功');
  } catch (err) {
    error(res, '获取成本分析报告失败: ' + err.message, 500);
  }
};

module.exports = {
  getFinanceReports,
  getReportById,
  generateMonthlyReport,
  generateAllMonthlyReports,
  downloadReportPDF,
  getReportStatistics,
  getComparisonAnalysis,
  getMetricsTrend,
  getDashboardData,
  sendReportNotification,
  checkAndGenerateMonthlyReports,
  getCostAnalysis
};
