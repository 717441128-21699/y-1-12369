const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const FeedRecord = sequelize.define('FeedRecord', {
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
    comment: '牛只ID，为空表示整舍饲喂'
  },
  feedDate: {
    type: DataTypes.DATE,
    allowNull: false
  },
  feedTime: {
    type: DataTypes.ENUM('morning', 'afternoon', 'evening'),
    comment: '饲喂时段'
  },
  feedType: {
    type: DataTypes.STRING(50),
    comment: '饲料类型：青贮、精料、干草等'
  },
  feedName: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  feedBatch: {
    type: DataTypes.STRING(50),
    comment: '饲料批次号'
  },
  quantity: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '饲喂量（kg）'
  },
  unit: {
    type: DataTypes.STRING(10),
    defaultValue: 'kg'
  },
  nutritionInfo: {
    type: DataTypes.TEXT,
    comment: '营养成分（JSON）'
  },
  ingredientInfo: {
    type: DataTypes.TEXT,
    comment: '原料成分（JSON）'
  },
  supplier: {
    type: DataTypes.STRING(100),
    comment: '供应商'
  },
  productionDate: {
    type: DataTypes.DATE,
    comment: '生产日期'
  },
  expirationDate: {
    type: DataTypes.DATE,
    comment: '保质期至'
  },
  qualityInspection: {
    type: DataTypes.TEXT,
    comment: '质检信息（JSON）'
  },
  cost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '费用'
  },
  operatorId: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  cowCount: {
    type: DataTypes.INTEGER,
    comment: '饲喂牛只数量'
  },
  leftovers: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '剩料量（kg）'
  },
  intakeRate: {
    type: DataTypes.DECIMAL(8, 4),
    comment: '采食率'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'feed_records',
  timestamps: true,
  indexes: [
    { fields: ['farmId'] },
    { fields: ['cowId'] },
    { fields: ['feedDate'] },
    { fields: ['feedBatch'] }
  ]
});

module.exports = FeedRecord;
