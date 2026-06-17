const { Op } = require('sequelize');
const {
  FinanceReport,
  Farm,
  Cow,
  MilkingRecord,
  MilkBatch,
  HealthRecord,
  MedicationRecord,
  FeedRecord,
  TransportOrder,
  User
} = require('../models');
const { generateReportNo, getStartOfMonth, getEndOfMonth, round } = require('../utils');
const MessageService = require('./MessageService');

class FinanceService {
  static async generateMonthlyReport(reportDate = new Date(), farmId = null) {
    const startDate = getStartOfMonth(reportDate);
    const endDate = getEndOfMonth(reportDate);
    const reportPeriod = startDate.toISOString().slice(0, 7);
    const reportYear = startDate.getFullYear();
    const reportMonth = startDate.getMonth() + 1;

    const existingReport = await FinanceReport.findOne({
      where: { reportPeriod, farmId: farmId || null, reportType: 'monthly' }
    });

    if (existingReport) {
      return existingReport;
    }

    const farmIds = farmId ? [farmId] : (await Farm.findAll({ attributes: ['id'] })).map(f => f.id);

    const reports = [];
    for (const fid of farmIds) {
      const report = await this.calculateReportData(fid, startDate, endDate, reportPeriod, reportYear, reportMonth);
      reports.push(report);
    }

    if (!farmId && farmIds.length > 1) {
      const summaryReport = await this.generateSummaryReport(reports, reportPeriod, reportYear, reportMonth);
      reports.push(summaryReport);
    }

    for (const report of reports) {
      await MessageService.sendReportMessage(report);
    }

    return reports;
  }

  static async calculateReportData(farmId, startDate, endDate, reportPeriod, reportYear, reportMonth) {
    const farm = await Farm.findByPk(farmId);
    if (!farm) throw new Error('牧场不存在');

    const reportData = {
      reportNo: generateReportNo(),
      reportType: 'monthly',
      reportPeriod,
      reportYear,
      reportMonth,
      farmId,
      farmIds: JSON.stringify([farmId]),
      generatedAt: new Date(),
      status: 'final'
    };

    const dateRange = { [Op.between]: [startDate, endDate] };

    const cows = await Cow.findAll({ where: { farmId, status: 'active' } });
    reportData.totalCows = cows.length;
    reportData.avgCows = cows.length;

    const newCows = await Cow.count({
      where: { farmId, inBarnDate: dateRange }
    });
    reportData.newCows = newCows;

    const soldCows = await Cow.count({
      where: { farmId, status: 'sold', outBarnDate: dateRange }
    });
    reportData.soldCows = soldCows;

    const deadCows = await Cow.count({
      where: { farmId, status: 'dead', outBarnDate: dateRange }
    });
    reportData.deadCows = deadCows;

    const eliminatedCows = await Cow.count({
      where: { farmId, status: 'eliminated', outBarnDate: dateRange }
    });
    reportData.eliminatedCows = eliminatedCows;

    reportData.eliminationRate = reportData.avgCows > 0
      ? round(eliminatedCows / reportData.avgCows, 4)
      : 0;
    reportData.deathRate = reportData.avgCows > 0
      ? round(deadCows / reportData.avgCows, 4)
      : 0;

    const milkingRecords = await MilkingRecord.findAll({
      where: { farmId, milkingDate: dateRange, isDiscarded: false }
    });

    const milkingCowIds = [...new Set(milkingRecords.map(r => r.cowId))];
    reportData.milkingCows = milkingCowIds.length;
    reportData.totalMilkWeight = round(
      milkingRecords.reduce((sum, r) => sum + (r.milkWeight || 0), 0),
      2
    );

    const daysInMonth = (endDate - startDate) / (1000 * 60 * 60 * 24) + 1;
    reportData.avgDailyMilkPerCow = reportData.milkingCows > 0
      ? round(reportData.totalMilkWeight / reportData.milkingCows / daysInMonth, 2)
      : 0;
    reportData.avgMilkPerCow = reportData.milkingCows > 0
      ? round(reportData.totalMilkWeight / reportData.milkingCows, 2)
      : 0;

    const validRecords = milkingRecords.filter(r => r.fatContent !== null);
    if (validRecords.length > 0) {
      reportData.milkFatAvg = round(
        validRecords.reduce((sum, r) => sum + r.fatContent, 0) / validRecords.length,
        2
      );
      reportData.milkProteinAvg = round(
        validRecords.reduce((sum, r) => sum + r.proteinContent, 0) / validRecords.length,
        2
      );
    }

    const premiumCount = milkingRecords.filter(r => r.qualityGrade === 'premium').length;
    const gradeACount = milkingRecords.filter(r => r.qualityGrade === 'grade_a').length;
    reportData.premiumMilkRatio = milkingRecords.length > 0
      ? round(premiumCount / milkingRecords.length, 4)
      : 0;
    reportData.gradeAMilkRatio = milkingRecords.length > 0
      ? round((premiumCount + gradeACount) / milkingRecords.length, 4)
      : 0;

    const rejectedRecords = milkingRecords.filter(r => r.qualityGrade === 'rejected');
    reportData.rejectedMilkWeight = round(
      rejectedRecords.reduce((sum, r) => sum + r.milkWeight, 0),
      2
    );
    reportData.rejectionRate = reportData.totalMilkWeight > 0
      ? round(reportData.rejectedMilkWeight / (reportData.totalMilkWeight + reportData.rejectedMilkWeight), 4)
      : 0;

    const healthRecords = await HealthRecord.findAll({
      where: { farmId, recordDate: dateRange }
    });

    const sickCowIds = [...new Set(healthRecords.filter(r => 
      r.recordType === 'treatment' || r.recordType === 'checkup'
    ).map(r => r.cowId))];
    reportData.sickCows = sickCowIds.length;
    reportData.sickCases = healthRecords.filter(r => r.recordType === 'treatment').length;
    reportData.incidenceRate = reportData.avgCows > 0
      ? round(sickCowIds.length / reportData.avgCows, 4)
      : 0;

    const medications = await MedicationRecord.findAll({
      where: { farmId, medicationDate: dateRange }
    });
    reportData.treatmentCost = round(
      medications.filter(m => m.medicationType === 'treatment')
        .reduce((sum, m) => sum + (m.cost || 0), 0),
      2
    );
    reportData.vaccineCost = round(
      medications.filter(m => m.medicationType === 'vaccine' || m.medicationType === 'preventive')
        .reduce((sum, m) => sum + (m.cost || 0), 0),
      2
    );
    reportData.totalMedicalCost = round(reportData.treatmentCost + reportData.vaccineCost, 2);

    reportData.diseaseLossRate = reportData.totalMedicalCost > 0
      ? round((reportData.totalMedicalCost + reportData.rejectedMilkWeight * 4) / 10000, 4)
      : 0;
    reportData.diseaseLossAmount = round(
      reportData.totalMedicalCost + reportData.rejectedMilkWeight * 4,
      2
    );

    const deliveredBatches = await MilkBatch.findAll({
      where: { farmId, status: 'delivered', updatedAt: dateRange }
    });
    reportData.milkIncome = round(
      deliveredBatches.reduce((sum, b) => sum + (b.totalAmount || 0), 0),
      2
    );

    reportData.calfIncome = 0;
    reportData.eliminatedCowIncome = round(eliminatedCows * 8000, 2);
    reportData.subsidyIncome = 0;
    reportData.otherIncome = 0;
    reportData.totalIncome = round(
      reportData.milkIncome + reportData.calfIncome +
      reportData.eliminatedCowIncome + reportData.subsidyIncome +
      reportData.otherIncome, 2
    );

    const feedRecords = await FeedRecord.findAll({
      where: { farmId, feedDate: dateRange }
    });
    reportData.feedCost = round(
      feedRecords.reduce((sum, f) => sum + (f.cost || 0), 0),
      2
    );

    reportData.laborCost = round(reportData.avgCows * 150, 2);
    reportData.energyCost = round(reportData.avgCows * 50, 2);
    reportData.equipmentCost = round(reportData.avgCows * 30, 2);

    const transportOrders = await TransportOrder.findAll({
      where: { farmId, createdAt: dateRange }
    });
    reportData.transportCost = round(
      transportOrders.reduce((sum, t) => sum + (t.transportCost || 0), 0),
      2
    );

    reportData.otherCost = round(reportData.avgCows * 20, 2);
    reportData.totalCost = round(
      reportData.feedCost + reportData.laborCost + reportData.energyCost +
      reportData.equipmentCost + reportData.transportCost + reportData.otherCost +
      reportData.totalMedicalCost, 2
    );

    reportData.netProfit = round(reportData.totalIncome - reportData.totalCost, 2);
    reportData.profitPerCow = reportData.avgCows > 0
      ? round(reportData.netProfit / reportData.avgCows, 2)
      : 0;
    reportData.profitMargin = reportData.totalIncome > 0
      ? round(reportData.netProfit / reportData.totalIncome, 4)
      : 0;

    const qualifiedMilk = milkingRecords.filter(r => 
      r.qualityGrade === 'premium' || r.qualityGrade === 'grade_a' || r.qualityGrade === 'grade_b'
    );
    reportData.milkPriceAvg = qualifiedMilk.length > 0 && reportData.milkIncome > 0
      ? round(reportData.milkIncome / reportData.totalMilkWeight, 2)
      : 4.0;

    reportData.feedCostPerCow = reportData.avgCows > 0
      ? round(reportData.feedCost / reportData.avgCows, 2)
      : 0;
    reportData.costPerKgMilk = reportData.totalMilkWeight > 0
      ? round(reportData.totalCost / reportData.totalMilkWeight, 2)
      : 0;

    reportData.analysis = this.generateAnalysis(reportData);
    reportData.recommendations = this.generateRecommendations(reportData);

    return await FinanceReport.create(reportData);
  }

  static generateAnalysis(data) {
    const points = [];
    
    if (data.totalMilkWeight > 0) {
      points.push(`本月总产奶量 ${data.totalMilkWeight}kg，日均单产 ${data.avgDailyMilkPerCow}kg/头`);
    }
    
    if (data.premiumMilkRatio > 0.3) {
      points.push(`特级奶比率 ${(data.premiumMilkRatio * 100).toFixed(1)}%，质量表现优秀`);
    } else if (data.premiumMilkRatio < 0.1) {
      points.push(`特级奶比率偏低，仅 ${(data.premiumMilkRatio * 100).toFixed(1)}%，建议改进饲养管理`);
    }

    if (data.incidenceRate > 0.1) {
      points.push(`本月发病率 ${(data.incidenceRate * 100).toFixed(1)}%，高于正常水平，建议加强防疫`);
    }

    if (data.netProfit > 0) {
      points.push(`本月盈利 ¥${data.netProfit.toLocaleString()}，经营状况良好`);
    } else {
      points.push(`本月亏损 ¥${Math.abs(data.netProfit).toLocaleString()}，建议分析原因并采取措施`);
    }

    return points.join('; ');
  }

  static generateRecommendations(data) {
    const recommendations = [];

    if (data.avgDailyMilkPerCow < 25) {
      recommendations.push('单产水平偏低，建议优化饲料配方，提高营养水平');
    }

    if (data.milkFatAvg < 3.8) {
      recommendations.push('乳脂率偏低，建议增加优质粗饲料比例');
    }

    if (data.incidenceRate > 0.05) {
      recommendations.push('发病率较高，建议加强环境消毒和疫苗接种工作');
    }

    if (data.rejectionRate > 0.02) {
      recommendations.push('不合格奶比率偏高，建议加强挤奶过程卫生管理');
    }

    if (data.eliminationRate > 0.03) {
      recommendations.push('淘汰率偏高，建议优化牛群结构，减少非必要淘汰');
    }

    if (data.feedCostPerCow > 2000) {
      recommendations.push('单头饲料成本偏高，建议优化采购渠道和饲喂方案');
    }

    if (recommendations.length === 0) {
      recommendations.push('各项指标表现良好，建议继续保持现有管理水平');
    }

    return recommendations.join('; ');
  }

  static async generateSummaryReport(farmReports, reportPeriod, reportYear, reportMonth) {
    const summary = {
      reportNo: generateReportNo(),
      reportType: 'monthly',
      reportPeriod,
      reportYear,
      reportMonth,
      farmId: null,
      farmIds: JSON.stringify(farmReports.map(r => r.farmId)),
      generatedAt: new Date(),
      status: 'final',
      comparisonData: JSON.stringify(farmReports.map(r => ({
        farmId: r.farmId,
        totalCows: r.totalCows,
        totalMilkWeight: r.totalMilkWeight,
        avgDailyMilkPerCow: r.avgDailyMilkPerCow,
        premiumMilkRatio: r.premiumMilkRatio,
        incidenceRate: r.incidenceRate,
        totalIncome: r.totalIncome,
        totalCost: r.totalCost,
        netProfit: r.netProfit,
        profitPerCow: r.profitPerCow
      })))
    };

    summary.totalCows = farmReports.reduce((sum, r) => sum + r.totalCows, 0);
    summary.totalMilkWeight = round(farmReports.reduce((sum, r) => sum + r.totalMilkWeight, 0), 2);
    summary.totalIncome = round(farmReports.reduce((sum, r) => sum + r.totalIncome, 0), 2);
    summary.totalCost = round(farmReports.reduce((sum, r) => sum + r.totalCost, 0), 2);
    summary.netProfit = round(farmReports.reduce((sum, r) => sum + r.netProfit, 0), 2);
    summary.avgDailyMilkPerCow = summary.totalCows > 0
      ? round(summary.totalMilkWeight / summary.totalCows / 30, 2)
      : 0;

    const bestFarm = farmReports.reduce((best, current) => 
      current.profitPerCow > best.profitPerCow ? current : best
    );
    summary.analysis = `汇总${farmReports.length}个牧场数据，总存栏${summary.totalCows}头，总产奶${summary.totalMilkWeight}kg，总盈利¥${summary.netProfit.toLocaleString()}。${bestFarm.farmId}号牧场单头利润最高，达¥${bestFarm.profitPerCow}/头`;

    return await FinanceReport.create(summary);
  }

  static async generateReport(report) {
    const PDFDocument = require('pdfkit');
    const fs = require('fs');
    const path = require('path');

    const uploadDir = './uploads/reports';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, `${report.reportNo}.pdf`);
    const doc = new PDFDocument();
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.fontSize(20).text('奶牛牧场运营月报', { align: 'center' });
    doc.moveDown();

    doc.fontSize(14).text(`报告期间: ${report.reportPeriod}`);
    doc.text(`生成时间: ${report.generatedAt?.toLocaleString() || new Date().toLocaleString()}`);
    doc.moveDown();

    doc.fontSize(16).text('一、牛群情况');
    doc.fontSize(12);
    doc.text(`期末存栏: ${report.totalCows} 头`);
    doc.text(`本期新增: ${report.newCows} 头`);
    doc.text(`本期死亡: ${report.deadCows} 头`);
    doc.text(`本期淘汰: ${report.eliminatedCows} 头`);
    doc.text(`死亡率: ${(report.deathRate * 100).toFixed(2)}%`);
    doc.text(`淘汰率: ${(report.eliminationRate * 100).toFixed(2)}%`);
    doc.moveDown();

    doc.fontSize(16).text('二、生产情况');
    doc.fontSize(12);
    doc.text(`泌乳牛头数: ${report.milkingCows} 头`);
    doc.text(`总产奶量: ${report.totalMilkWeight} kg`);
    doc.text(`日均单产: ${report.avgDailyMilkPerCow} kg/头`);
    doc.text(`平均乳脂率: ${report.milkFatAvg || '-'}%`);
    doc.text(`平均蛋白率: ${report.milkProteinAvg || '-'}%`);
    doc.text(`特级奶比率: ${(report.premiumMilkRatio * 100).toFixed(2)}%`);
    doc.text(`不合格奶量: ${report.rejectedMilkWeight} kg`);
    doc.moveDown();

    doc.fontSize(16).text('三、健康情况');
    doc.fontSize(12);
    doc.text(`发病牛头数: ${report.sickCows} 头`);
    doc.text(`发病次数: ${report.sickCases} 次`);
    doc.text(`发病率: ${(report.incidenceRate * 100).toFixed(2)}%`);
    doc.text(`治疗费用: ¥${report.treatmentCost}`);
    doc.text(`疫苗费用: ¥${report.vaccineCost}`);
    doc.text(`疾病损失率: ${(report.diseaseLossRate * 100).toFixed(2)}%`);
    doc.moveDown();

    doc.fontSize(16).text('四、财务情况');
    doc.fontSize(12);
    doc.text(`鲜奶收入: ¥${report.milkIncome?.toLocaleString() || 0}`);
    doc.text(`淘汰牛收入: ¥${report.eliminatedCowIncome?.toLocaleString() || 0}`);
    doc.text(`总收入: ¥${report.totalIncome?.toLocaleString() || 0}`);
    doc.moveDown();
    doc.text(`饲料费用: ¥${report.feedCost?.toLocaleString() || 0}`);
    doc.text(`人工成本: ¥${report.laborCost?.toLocaleString() || 0}`);
    doc.text(`医疗费用: ¥${report.totalMedicalCost?.toLocaleString() || 0}`);
    doc.text(`总成本: ¥${report.totalCost?.toLocaleString() || 0}`);
    doc.moveDown();
    doc.text(`净利润: ¥${report.netProfit?.toLocaleString() || 0}`);
    doc.text(`单头利润: ¥${report.profitPerCow || 0}`);
    doc.text(`利润率: ${((report.profitMargin || 0) * 100).toFixed(2)}%`);
    doc.moveDown();

    if (report.analysis) {
      doc.fontSize(16).text('五、分析说明');
      doc.fontSize(12).text(report.analysis);
      doc.moveDown();
    }

    if (report.recommendations) {
      doc.fontSize(16).text('六、改进建议');
      doc.fontSize(12).text(report.recommendations);
    }

    doc.end();

    await new Promise((resolve, reject) => {
      stream.on('finish', resolve);
      stream.on('error', reject);
    });

    await report.update({
      fileUrl: `/uploads/reports/${report.reportNo}.pdf`
    });

    return filePath;
  }

  static async checkAndGenerateMonthlyReports() {
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    if (now.getDate() === 1) {
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return await this.generateMonthlyReport(lastMonth);
    }
    
    return null;
  }
}

module.exports = FinanceService;
