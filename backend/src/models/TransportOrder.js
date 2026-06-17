const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const TransportOrder = sequelize.define('TransportOrder', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  orderNo: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false
  },
  processorId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    comment: '需求加工厂ID'
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    comment: '供货牧场ID'
  },
  batchId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '关联批次ID'
  },
  vehicleId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '分配车辆ID'
  },
  requirementId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '关联需求单ID'
  },
  requiredWeight: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    comment: '需求重量（kg）'
  },
  actualWeight: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '实际运输重量'
  },
  qualityRequirement: {
    type: DataTypes.ENUM('premium', 'grade_a', 'grade_b', 'any'),
    defaultValue: 'any',
    comment: '质量要求'
  },
  requiredDeliveryDate: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '要求送达日期'
  },
  estimatedDepartureTime: {
    type: DataTypes.DATE,
    comment: '预计发车时间'
  },
  actualDepartureTime: {
    type: DataTypes.DATE,
    comment: '实际发车时间'
  },
  estimatedArrivalTime: {
    type: DataTypes.DATE,
    comment: '预计到达时间'
  },
  actualArrivalTime: {
    type: DataTypes.DATE,
    comment: '实际到达时间'
  },
  estimatedDistance: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '预估距离（公里）'
  },
  actualDistance: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '实际距离（公里）'
  },
  route: {
    type: DataTypes.TEXT,
    comment: '运输路线（JSON）'
  },
  temperatureLog: {
    type: DataTypes.TEXT,
    comment: '温度记录（JSON）'
  },
  gpsLog: {
    type: DataTypes.TEXT,
    comment: 'GPS轨迹（JSON）'
  },
  transportCost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '运输费用'
  },
  allocationAlgorithm: {
    type: DataTypes.STRING(50),
    comment: '分配算法'
  },
  allocationScore: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '分配评分'
  },
  allocationReason: {
    type: DataTypes.STRING(255),
    comment: '分配理由'
  },
  status: {
    type: DataTypes.ENUM('pending', 'allocated', 'loading', 'departed', 'in_transit', 'arrived', 'unloaded', 'completed', 'cancelled'),
    defaultValue: 'pending',
    comment: '状态'
  },
  statusUpdatedAt: {
    type: DataTypes.DATE
  },
  signatory: {
    type: DataTypes.STRING(50),
    comment: '签收人'
  },
  signTime: {
    type: DataTypes.DATE
  },
  signImage: {
    type: DataTypes.STRING(255),
    comment: '签收凭证'
  },
  receiptVoucher: {
    type: DataTypes.STRING(255),
    comment: '收货凭证路径'
  },
  invoiceNo: {
    type: DataTypes.STRING(50),
    comment: '发票号'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'transport_orders',
  timestamps: true,
  indexes: [
    { fields: ['orderNo'], unique: true },
    { fields: ['processorId'] },
    { fields: ['farmId'] },
    { fields: ['batchId'] },
    { fields: ['vehicleId'] },
    { fields: ['status'] },
    { fields: ['requiredDeliveryDate'] }
  ]
});

module.exports = TransportOrder;
