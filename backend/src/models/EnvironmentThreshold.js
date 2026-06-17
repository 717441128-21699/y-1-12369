const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const EnvironmentThreshold = sequelize.define('EnvironmentThreshold', {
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
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '牛舍ID，为空表示全牧场默认'
  },
  barnType: {
    type: DataTypes.ENUM('cow', 'calf', 'bull', 'sick', 'milking'),
    comment: '牛舍类型，为空表示所有类型'
  },
  tempMin: {
    type: DataTypes.DECIMAL(6, 2),
    defaultValue: 5,
    comment: '温度下限'
  },
  tempMax: {
    type: DataTypes.DECIMAL(6, 2),
    defaultValue: 28,
    comment: '温度上限'
  },
  humidityMin: {
    type: DataTypes.DECIMAL(6, 2),
    defaultValue: 40,
    comment: '湿度下限'
  },
  humidityMax: {
    type: DataTypes.DECIMAL(6, 2),
    defaultValue: 80,
    comment: '湿度上限'
  },
  ammoniaMax: {
    type: DataTypes.DECIMAL(8, 2),
    defaultValue: 20,
    comment: '氨气上限'
  },
  hydrogenSulfideMax: {
    type: DataTypes.DECIMAL(8, 2),
    defaultValue: 10,
    comment: '硫化氢上限'
  },
  carbonDioxideMax: {
    type: DataTypes.DECIMAL(8, 2),
    defaultValue: 3000,
    comment: '二氧化碳上限'
  },
  pm25Max: {
    type: DataTypes.DECIMAL(8, 2),
    defaultValue: 75,
    comment: 'PM2.5上限'
  },
  autoControlEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: '是否启用自动控制'
  },
  coolingDeviceIds: {
    type: DataTypes.TEXT,
    comment: '降温设备ID列表（JSON）'
  },
  heatingDeviceIds: {
    type: DataTypes.TEXT,
    comment: '加热设备ID列表（JSON）'
  },
  ventilationDeviceIds: {
    type: DataTypes.TEXT,
    comment: '通风设备ID列表（JSON）'
  },
  humidifyingDeviceIds: {
    type: DataTypes.TEXT,
    comment: '加湿设备ID列表（JSON）'
  },
  dehumidifyingDeviceIds: {
    type: DataTypes.TEXT,
    comment: '除湿设备ID列表（JSON）'
  },
  alertEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: '是否启用告警'
  },
  alertLevel: {
    type: DataTypes.ENUM('info', 'warning', 'danger'),
    defaultValue: 'warning'
  },
  alertInterval: {
    type: DataTypes.INTEGER,
    defaultValue: 30,
    comment: '告警间隔（分钟）'
  },
  lastAlertAt: {
    type: DataTypes.DATE
  },
  setBy: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '设置人ID'
  },
  status: {
    type: DataTypes.TINYINT,
    defaultValue: 1
  }
}, {
  tableName: 'environment_thresholds',
  timestamps: true,
  indexes: [
    { fields: ['farmId'] },
    { fields: ['barnId'] },
    { fields: ['barnType'] }
  ]
});

module.exports = EnvironmentThreshold;
