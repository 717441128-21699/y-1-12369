const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MilkingRecord = sequelize.define('MilkingRecord', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  barnId: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  cowId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  batchId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '所属批次ID'
  },
  milkingDate: {
    type: DataTypes.DATE,
    allowNull: false
  },
  milkingTime: {
    type: DataTypes.ENUM('morning', 'afternoon', 'evening'),
    allowNull: false,
    comment: '挤奶时段：早班、中班、晚班'
  },
  milkerId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '挤奶员ID'
  },
  milkingMachine: {
    type: DataTypes.STRING(50),
    comment: '挤奶机编号'
  },
  milkWeight: {
    type: DataTypes.DECIMAL(8, 2),
    allowNull: false,
    comment: '产奶量（kg）'
  },
  flowRate: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '流速（kg/min）'
  },
  milkingDuration: {
    type: DataTypes.INTEGER,
    comment: '挤奶时长（秒）'
  },
  fatContent: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '乳脂率（%）'
  },
  proteinContent: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '蛋白率（%）'
  },
  lactoseContent: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '乳糖率（%）'
  },
  somaticCellCount: {
    type: DataTypes.INTEGER,
    comment: '体细胞数（个/毫升）'
  },
  bacteriaCount: {
    type: DataTypes.INTEGER,
    comment: '细菌数（个/毫升）'
  },
  conductivity: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '电导率'
  },
  phValue: {
    type: DataTypes.DECIMAL(4, 2),
    comment: 'pH值'
  },
  temperature: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '奶温（℃）'
  },
  isAbnormal: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否异常'
  },
  abnormalType: {
    type: DataTypes.STRING(100),
    comment: '异常类型'
  },
  isLocked: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否锁定（异常批次）'
  },
  lockReason: {
    type: DataTypes.STRING(255),
    comment: '锁定原因'
  },
  lockedBy: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  lockedAt: {
    type: DataTypes.DATE
  },
  isDiscarded: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否废弃'
  },
  discardReason: {
    type: DataTypes.STRING(255),
    comment: '废弃原因'
  },
  qualityGrade: {
    type: DataTypes.ENUM('premium', 'grade_a', 'grade_b', 'rejected'),
    comment: '质量等级：特级、A级、B级、不合格'
  },
  alertSent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否已发送预警'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'milking_records',
  timestamps: true,
  indexes: [
    { fields: ['farmId'] },
    { fields: ['cowId'] },
    { fields: ['batchId'] },
    { fields: ['milkingDate'] },
    { fields: ['milkingTime'] },
    { fields: ['isAbnormal'] },
    { fields: ['isLocked'] },
    { fields: ['qualityGrade'] }
  ]
});

module.exports = MilkingRecord;
