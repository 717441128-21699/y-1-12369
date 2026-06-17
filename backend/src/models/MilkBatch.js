const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MilkBatch = sequelize.define('MilkBatch', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  batchNo: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '批次编号'
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  barnId: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  batchDate: {
    type: DataTypes.DATE,
    allowNull: false
  },
  milkingSession: {
    type: DataTypes.ENUM('morning', 'afternoon', 'evening', 'combined'),
    comment: '挤奶时段'
  },
  totalWeight: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    comment: '总重量（kg）'
  },
  cowCount: {
    type: DataTypes.INTEGER,
    comment: '涉及牛只数量'
  },
  avgFat: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '平均乳脂率'
  },
  avgProtein: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '平均蛋白率'
  },
  avgLactose: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '平均乳糖率'
  },
  avgSomaticCell: {
    type: DataTypes.INTEGER,
    comment: '平均体细胞数'
  },
  avgBacteria: {
    type: DataTypes.INTEGER,
    comment: '平均细菌数'
  },
  temperature: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '储存温度'
  },
  storageTank: {
    type: DataTypes.STRING(50),
    comment: '储存罐编号'
  },
  qualityGrade: {
    type: DataTypes.ENUM('premium', 'grade_a', 'grade_b', 'rejected'),
    comment: '质量等级'
  },
  isLocked: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否锁定'
  },
  lockReason: {
    type: DataTypes.STRING(255),
    comment: '锁定原因'
  },
  status: {
    type: DataTypes.ENUM('stored', 'transporting', 'delivered', 'rejected', 'returned'),
    defaultValue: 'stored',
    comment: '状态：已入库、运输中、已送达、已拒收、已退回'
  },
  inspectionStatus: {
    type: DataTypes.ENUM('pending', 'qualified', 'unqualified'),
    defaultValue: 'pending',
    comment: '检测状态'
  },
  inspectionReport: {
    type: DataTypes.STRING(255),
    comment: '检测报告'
  },
  traceabilityCode: {
    type: DataTypes.STRING(100),
    unique: true,
    comment: '溯源码'
  },
  qrcodeImage: {
    type: DataTypes.STRING(255),
    comment: '二维码图片路径'
  },
  processorId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '接收加工厂ID'
  },
  receivedAt: {
    type: DataTypes.DATE,
    comment: '接收时间'
  },
  receivedWeight: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '接收重量'
  },
  pricePerKg: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '单价（元/kg）'
  },
  totalAmount: {
    type: DataTypes.DECIMAL(15, 2),
    comment: '总金额'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'milk_batches',
  timestamps: true,
  indexes: [
    { fields: ['batchNo'], unique: true },
    { fields: ['farmId'] },
    { fields: ['batchDate'] },
    { fields: ['status'] },
    { fields: ['qualityGrade'] },
    { fields: ['traceabilityCode'], unique: true },
    { fields: ['processorId'] }
  ]
});

module.exports = MilkBatch;
