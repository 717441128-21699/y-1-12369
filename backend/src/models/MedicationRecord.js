const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MedicationRecord = sequelize.define('MedicationRecord', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  cowId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  healthRecordId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '关联健康记录ID'
  },
  medicationDate: {
    type: DataTypes.DATE,
    allowNull: false
  },
  medicationType: {
    type: DataTypes.ENUM('treatment', 'preventive', 'vaccine', 'deworming', 'other'),
    comment: '用药类型'
  },
  medicineName: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  medicineCategory: {
    type: DataTypes.STRING(50),
    comment: '药物分类：抗生素、解热镇痛等'
  },
  medicineBatch: {
    type: DataTypes.STRING(50),
    comment: '药品批号'
  },
  specification: {
    type: DataTypes.STRING(100),
    comment: '规格'
  },
  dosage: {
    type: DataTypes.DECIMAL(10, 4),
    comment: '用量'
  },
  unit: {
    type: DataTypes.STRING(20),
    comment: '单位：mg, ml, 片等'
  },
  administrationRoute: {
    type: DataTypes.ENUM('oral', 'injection', 'topical', 'infusion', 'other'),
    comment: '给药途径'
  },
  frequency: {
    type: DataTypes.STRING(50),
    comment: '给药频率'
  },
  treatmentDays: {
    type: DataTypes.INTEGER,
    comment: '治疗天数'
  },
  startDate: {
    type: DataTypes.DATE
  },
  endDate: {
    type: DataTypes.DATE
  },
  withdrawalPeriod: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '休药期（天）'
  },
  milkWithholdDays: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '弃奶期（天）'
  },
  supplier: {
    type: DataTypes.STRING(100),
    comment: '供应商'
  },
  manufacturer: {
    type: DataTypes.STRING(100),
    comment: '生产厂家'
  },
  productionDate: {
    type: DataTypes.DATE,
    comment: '生产日期'
  },
  expirationDate: {
    type: DataTypes.DATE,
    comment: '有效期至'
  },
  approvalNo: {
    type: DataTypes.STRING(50),
    comment: '批准文号'
  },
  prescriptionNo: {
    type: DataTypes.STRING(50),
    comment: '处方号'
  },
  vetId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '开具兽医ID'
  },
  operatorId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '执行人员ID'
  },
  cost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '费用'
  },
  isAntibiotic: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否抗生素'
  },
  isHormone: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否激素'
  },
  adverseReaction: {
    type: DataTypes.STRING(500),
    comment: '不良反应'
  },
  effect: {
    type: DataTypes.ENUM('excellent', 'good', 'normal', 'poor', 'none'),
    comment: '治疗效果'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'medication_records',
  timestamps: true,
  indexes: [
    { fields: ['farmId'] },
    { fields: ['cowId'] },
    { fields: ['medicationDate'] },
    { fields: ['medicineBatch'] },
    { fields: ['vetId'] }
  ]
});

module.exports = MedicationRecord;
