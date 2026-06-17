const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const HealthPrediction = sequelize.define('HealthPrediction', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  cowId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  predictionDate: {
    type: DataTypes.DATE,
    allowNull: false
  },
  predictionType: {
    type: DataTypes.ENUM('health', 'estrus'),
    allowNull: false,
    comment: '预测类型：健康、发情'
  },
  riskLevel: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
    allowNull: false,
    comment: '风险等级'
  },
  confidence: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '预测置信度（%）'
  },
  predictedCondition: {
    type: DataTypes.STRING(100),
    comment: '预测病症/状态'
  },
  symptoms: {
    type: DataTypes.TEXT,
    comment: '症状描述（JSON）'
  },
  suggestion: {
    type: DataTypes.TEXT,
    comment: '处理建议'
  },
  suggestionType: {
    type: DataTypes.ENUM('breeding', 'isolation', 'treatment', 'monitoring', 'normal'),
    comment: '建议类型：配种、隔离、治疗、观察、正常'
  },
  basisData: {
    type: DataTypes.TEXT,
    comment: '预测依据数据（JSON）'
  },
  modelVersion: {
    type: DataTypes.STRING(50),
    comment: '预测模型版本'
  },
  vetId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '处理兽医ID'
  },
  status: {
    type: DataTypes.ENUM('pending', 'processing', 'resolved', 'ignored'),
    defaultValue: 'pending',
    comment: '处理状态'
  },
  processedAt: {
    type: DataTypes.DATE
  },
  processingResult: {
    type: DataTypes.TEXT,
    comment: '处理结果'
  },
  actualResult: {
    type: DataTypes.TEXT,
    comment: '实际结果（验证）'
  },
  isCorrect: {
    type: DataTypes.BOOLEAN,
    comment: '预测是否准确'
  }
}, {
  tableName: 'health_predictions',
  timestamps: true,
  indexes: [
    { fields: ['cowId'] },
    { fields: ['predictionDate'] },
    { fields: ['predictionType'] },
    { fields: ['riskLevel'] },
    { fields: ['status'] },
    { fields: ['suggestionType'] }
  ]
});

module.exports = HealthPrediction;
