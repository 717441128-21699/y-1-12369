const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MilkRequirement = sequelize.define('MilkRequirement', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  requirementNo: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false
  },
  processorId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    comment: '需求方（加工厂）ID'
  },
  requiredWeight: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    comment: '需求重量（kg）'
  },
  minWeight: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '最小重量'
  },
  maxWeight: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '最大重量'
  },
  qualityRequirement: {
    type: DataTypes.ENUM('premium', 'grade_a', 'grade_b', 'any'),
    defaultValue: 'any',
    comment: '质量要求'
  },
  minFat: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '最低乳脂率'
  },
  minProtein: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '最低蛋白率'
  },
  maxSomaticCell: {
    type: DataTypes.INTEGER,
    comment: '最高体细胞数'
  },
  maxBacteria: {
    type: DataTypes.INTEGER,
    comment: '最高细菌数'
  },
  requiredDeliveryDate: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '要求送达日期'
  },
  earliestDeliveryDate: {
    type: DataTypes.DATE,
    comment: '最早送达日期'
  },
  latestDeliveryDate: {
    type: DataTypes.DATE,
    comment: '最晚送达日期'
  },
  preferredFarmIds: {
    type: DataTypes.TEXT,
    comment: '偏好牧场ID列表（JSON）'
  },
  excludedFarmIds: {
    type: DataTypes.TEXT,
    comment: '排除牧场ID列表（JSON）'
  },
  maxDistance: {
    type: DataTypes.INTEGER,
    comment: '最大运输距离（公里）'
  },
  preferredVehicleType: {
    type: DataTypes.STRING(50),
    comment: '偏好车辆类型'
  },
  temperatureRequirement: {
    type: DataTypes.STRING(50),
    comment: '温度要求'
  },
  priority: {
    type: DataTypes.TINYINT,
    defaultValue: 5,
    comment: '优先级 1-10'
  },
  specialInstructions: {
    type: DataTypes.TEXT,
    comment: '特殊说明'
  },
  status: {
    type: DataTypes.ENUM('pending', 'processing', 'allocated', 'partial_allocated', 'completed', 'cancelled', 'expired'),
    defaultValue: 'pending',
    comment: '状态'
  },
  allocatedWeight: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
    comment: '已分配重量'
  },
  allocatedOrders: {
    type: DataTypes.TEXT,
    comment: '已分配调拨单ID列表（JSON）'
  },
  pricePerKg: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '协商单价'
  },
  totalAmount: {
    type: DataTypes.DECIMAL(15, 2),
    comment: '总金额'
  },
  createdBy: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '创建人ID'
  },
  approvedBy: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '审批人ID'
  },
  approvedAt: {
    type: DataTypes.DATE
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'milk_requirements',
  timestamps: true,
  indexes: [
    { fields: ['requirementNo'], unique: true },
    { fields: ['processorId'] },
    { fields: ['status'] },
    { fields: ['requiredDeliveryDate'] },
    { fields: ['priority'] }
  ]
});

module.exports = MilkRequirement;
