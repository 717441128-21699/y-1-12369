const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Alert = sequelize.define('Alert', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  alertNo: {
    type: DataTypes.STRING(50),
    unique: true
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  barnId: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  cowId: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  batchId: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  alertType: {
    type: DataTypes.ENUM('health', 'estrus', 'milk_quality', 'environment', 'equipment', 'system', 'transport'),
    allowNull: false,
    comment: '预警类型'
  },
  alertSubType: {
    type: DataTypes.STRING(50),
    comment: '预警子类型'
  },
  alertLevel: {
    type: DataTypes.ENUM('info', 'warning', 'danger', 'critical'),
    defaultValue: 'warning',
    comment: '预警级别'
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  metricName: {
    type: DataTypes.STRING(50),
    comment: '指标名称'
  },
  metricValue: {
    type: DataTypes.STRING(50),
    comment: '指标值'
  },
  thresholdValue: {
    type: DataTypes.STRING(50),
    comment: '阈值'
  },
  deviation: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '偏差值'
  },
  relatedData: {
    type: DataTypes.TEXT,
    comment: '相关数据（JSON）'
  },
  suggestion: {
    type: DataTypes.TEXT,
    comment: '处理建议'
  },
  assigneeRole: {
    type: DataTypes.ENUM('admin', 'vet', 'farmer', 'processor'),
    comment: '指派角色'
  },
  assigneeId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '指派人ID'
  },
  status: {
    type: DataTypes.ENUM('pending', 'viewed', 'processing', 'resolved', 'closed', 'ignored'),
    defaultValue: 'pending',
    comment: '处理状态'
  },
  viewedAt: {
    type: DataTypes.DATE
  },
  viewedBy: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  processedAt: {
    type: DataTypes.DATE
  },
  processedBy: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  processingResult: {
    type: DataTypes.TEXT,
    comment: '处理结果'
  },
  closedAt: {
    type: DataTypes.DATE
  },
  closedBy: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  closeReason: {
    type: DataTypes.STRING(255),
    comment: '关闭原因'
  },
  pushChannels: {
    type: DataTypes.TEXT,
    comment: '推送渠道（JSON数组）'
  },
  pushStatus: {
    type: DataTypes.ENUM('pending', 'success', 'partial', 'failed'),
    defaultValue: 'pending'
  },
  pushedAt: {
    type: DataTypes.DATE
  },
  pushResult: {
    type: DataTypes.TEXT,
    comment: '推送结果'
  },
  sourceDevice: {
    type: DataTypes.STRING(50),
    comment: '来源设备'
  },
  sourceModule: {
    type: DataTypes.STRING(50),
    comment: '来源模块'
  },
  occurrenceCount: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: '发生次数'
  },
  firstOccurrenceAt: {
    type: DataTypes.DATE
  },
  lastOccurrenceAt: {
    type: DataTypes.DATE
  },
  attachment: {
    type: DataTypes.STRING(255),
    comment: '附件路径'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'alerts',
  timestamps: true,
  indexes: [
    { fields: ['alertNo'], unique: true },
    { fields: ['farmId'] },
    { fields: ['cowId'] },
    { fields: ['batchId'] },
    { fields: ['alertType'] },
    { fields: ['alertLevel'] },
    { fields: ['status'] },
    { fields: ['assigneeId'] },
    { fields: ['createdAt'] }
  ]
});

module.exports = Alert;
