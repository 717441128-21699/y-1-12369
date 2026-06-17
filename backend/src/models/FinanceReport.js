const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const FinanceReport = sequelize.define('FinanceReport', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  reportNo: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false
  },
  reportType: {
    type: DataTypes.ENUM('monthly', 'quarterly', 'yearly', 'custom'),
    defaultValue: 'monthly',
    comment: '报表类型'
  },
  reportPeriod: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: '报告期间：2024-01'
  },
  reportYear: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  reportMonth: {
    type: DataTypes.INTEGER
  },
  reportQuarter: {
    type: DataTypes.INTEGER
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '牧场ID，为空表示汇总报表'
  },
  farmIds: {
    type: DataTypes.TEXT,
    comment: '包含的牧场ID列表（JSON）'
  },
  generatedBy: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '生成人ID，系统生成为NULL'
  },
  generatedAt: {
    type: DataTypes.DATE
  },
  status: {
    type: DataTypes.ENUM('draft', 'final', 'archived'),
    defaultValue: 'final'
  },
  
  totalCows: {
    type: DataTypes.INTEGER,
    comment: '期末存栏数'
  },
  avgCows: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '平均存栏数'
  },
  newCows: {
    type: DataTypes.INTEGER,
    comment: '本期新增'
  },
  soldCows: {
    type: DataTypes.INTEGER,
    comment: '本期售出'
  },
  deadCows: {
    type: DataTypes.INTEGER,
    comment: '本期死亡'
  },
  eliminatedCows: {
    type: DataTypes.INTEGER,
    comment: '本期淘汰'
  },
  eliminationRate: {
    type: DataTypes.DECIMAL(8, 4),
    comment: '淘汰率'
  },
  deathRate: {
    type: DataTypes.DECIMAL(8, 4),
    comment: '死亡率'
  },
  
  milkingCows: {
    type: DataTypes.INTEGER,
    comment: '泌乳牛头数'
  },
  totalMilkWeight: {
    type: DataTypes.DECIMAL(15, 2),
    comment: '总产奶量（kg）'
  },
  avgDailyMilkPerCow: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '日均单产（kg/头）'
  },
  avgMilkPerCow: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '平均单产（kg/头/期）'
  },
  milkFatAvg: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '平均乳脂率'
  },
  milkProteinAvg: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '平均蛋白率'
  },
  premiumMilkRatio: {
    type: DataTypes.DECIMAL(8, 4),
    comment: '特级奶比率'
  },
  gradeAMilkRatio: {
    type: DataTypes.DECIMAL(8, 4),
    comment: 'A级奶比率'
  },
  rejectedMilkWeight: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '不合格奶量（kg）'
  },
  rejectionRate: {
    type: DataTypes.DECIMAL(8, 4),
    comment: '不合格率'
  },
  
  sickCows: {
    type: DataTypes.INTEGER,
    comment: '患病牛头数'
  },
  sickCases: {
    type: DataTypes.INTEGER,
    comment: '发病次数'
  },
  incidenceRate: {
    type: DataTypes.DECIMAL(8, 4),
    comment: '发病率'
  },
  treatmentCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '治疗费用'
  },
  vaccineCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '疫苗费用'
  },
  totalMedicalCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '总医疗费用'
  },
  diseaseLossRate: {
    type: DataTypes.DECIMAL(8, 4),
    comment: '疾病损耗率'
  },
  diseaseLossAmount: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '疾病损失金额'
  },
  
  milkIncome: {
    type: DataTypes.DECIMAL(15, 2),
    comment: '鲜奶销售收入'
  },
  calfIncome: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '犊牛销售收入'
  },
  eliminatedCowIncome: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '淘汰牛销售收入'
  },
  subsidyIncome: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '补贴收入'
  },
  otherIncome: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '其他收入'
  },
  totalIncome: {
    type: DataTypes.DECIMAL(15, 2),
    comment: '总收入'
  },
  
  feedCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '饲料费用'
  },
  laborCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '人工成本'
  },
  energyCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '能源费用'
  },
  equipmentCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '设备折旧与维修'
  },
  transportCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '运输费用'
  },
  otherCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '其他费用'
  },
  totalCost: {
    type: DataTypes.DECIMAL(15, 2),
    comment: '总成本'
  },
  
  netProfit: {
    type: DataTypes.DECIMAL(15, 2),
    comment: '净利润'
  },
  profitPerCow: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '单头利润'
  },
  profitMargin: {
    type: DataTypes.DECIMAL(8, 4),
    comment: '利润率'
  },
  
  milkPriceAvg: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '平均奶价（元/kg）'
  },
  feedCostPerCow: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '单头饲料成本'
  },
  costPerKgMilk: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '每公斤奶成本'
  },
  
  comparisonData: {
    type: DataTypes.TEXT,
    comment: '对比数据（JSON）'
  },
  indicators: {
    type: DataTypes.TEXT,
    comment: '各项指标详情（JSON）'
  },
  analysis: {
    type: DataTypes.TEXT,
    comment: '分析说明'
  },
  recommendations: {
    type: DataTypes.TEXT,
    comment: '改进建议'
  },
  
  pushStatus: {
    type: DataTypes.ENUM('pending', 'success', 'partial', 'failed'),
    defaultValue: 'pending'
  },
  pushedAt: {
    type: DataTypes.DATE
  },
  pushReceivers: {
    type: DataTypes.TEXT,
    comment: '推送接收人（JSON）'
  },
  
  fileUrl: {
    type: DataTypes.STRING(255),
    comment: '报表文件下载地址'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'finance_reports',
  timestamps: true,
  indexes: [
    { fields: ['reportNo'], unique: true },
    { fields: ['reportType'] },
    { fields: ['reportPeriod'] },
    { fields: ['farmId'] },
    { fields: ['reportYear', 'reportMonth'] },
    { fields: ['status'] }
  ]
});

module.exports = FinanceReport;
