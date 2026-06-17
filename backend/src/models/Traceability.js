const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Traceability = sequelize.define('Traceability', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  traceCode: {
    type: DataTypes.STRING(100),
    unique: true,
    allowNull: false,
    comment: '溯源码'
  },
  qrcodeImage: {
    type: DataTypes.STRING(255),
    comment: '二维码图片路径'
  },
  productType: {
    type: DataTypes.ENUM('raw_milk', 'pasteurized_milk', 'yogurt', 'cheese', 'milk_powder', 'other'),
    defaultValue: 'raw_milk',
    comment: '产品类型'
  },
  productName: {
    type: DataTypes.STRING(100),
    comment: '产品名称'
  },
  productNo: {
    type: DataTypes.STRING(50),
    comment: '产品编号'
  },
  productionDate: {
    type: DataTypes.DATE,
    comment: '生产日期'
  },
  expirationDate: {
    type: DataTypes.DATE,
    comment: '保质期至'
  },
  batchId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '原料奶批次ID'
  },
  batchNo: {
    type: DataTypes.STRING(50),
    comment: '原料奶批次号'
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  farmName: {
    type: DataTypes.STRING(100)
  },
  processorId: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  processorName: {
    type: DataTypes.STRING(100)
  },
  cowIds: {
    type: DataTypes.TEXT,
    comment: '涉及牛只ID列表（JSON）'
  },
  cowCount: {
    type: DataTypes.INTEGER,
    comment: '涉及牛只数量'
  },
  milkingStartDate: {
    type: DataTypes.DATE,
    comment: '挤奶开始日期'
  },
  milkingEndDate: {
    type: DataTypes.DATE,
    comment: '挤奶结束日期'
  },
  milkWeight: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '对应奶量'
  },
  milkQuality: {
    type: DataTypes.TEXT,
    comment: '奶质指标（JSON）'
  },
  feedInfo: {
    type: DataTypes.TEXT,
    comment: '饲料信息（JSON）'
  },
  medicationInfo: {
    type: DataTypes.TEXT,
    comment: '用药信息（JSON）'
  },
  healthInfo: {
    type: DataTypes.TEXT,
    comment: '健康信息（JSON）'
  },
  environmentInfo: {
    type: DataTypes.TEXT,
    comment: '环境信息（JSON）'
  },
  transportInfo: {
    type: DataTypes.TEXT,
    comment: '运输信息（JSON）'
  },
  processingInfo: {
    type: DataTypes.TEXT,
    comment: '加工信息（JSON）'
  },
  inspectionInfo: {
    type: DataTypes.TEXT,
    comment: '检测信息（JSON）'
  },
  certificationInfo: {
    type: DataTypes.TEXT,
    comment: '认证信息（JSON）'
  },
  fullChain: {
    type: DataTypes.TEXT,
    comment: '全链路数据（JSON）'
  },
  queryCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '查询次数'
  },
  lastQueryAt: {
    type: DataTypes.DATE
  },
  lastQueryIp: {
    type: DataTypes.STRING(50)
  },
  status: {
    type: DataTypes.ENUM('active', 'expired', 'recalled', 'frozen'),
    defaultValue: 'active'
  },
  recallReason: {
    type: DataTypes.STRING(255),
    comment: '召回原因'
  },
  recalledAt: {
    type: DataTypes.DATE
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'traceability',
  timestamps: true,
  indexes: [
    { fields: ['traceCode'], unique: true },
    { fields: ['batchId'] },
    { fields: ['farmId'] },
    { fields: ['productType'] },
    { fields: ['status'] },
    { fields: ['productionDate'] }
  ]
});

module.exports = Traceability;
