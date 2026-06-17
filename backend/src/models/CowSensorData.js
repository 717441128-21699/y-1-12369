const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CowSensorData = sequelize.define('CowSensorData', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  cowId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  earTagId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  temperature: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '体温（℃）'
  },
  activity: {
    type: DataTypes.INTEGER,
    comment: '活动量（步数/小时）'
  },
  activityLevel: {
    type: DataTypes.ENUM('low', 'normal', 'high'),
    comment: '活动水平'
  },
  ruminationTime: {
    type: DataTypes.INTEGER,
    comment: '反刍时间（分钟）'
  },
  eatingTime: {
    type: DataTypes.INTEGER,
    comment: '采食时间（分钟）'
  },
  lyingTime: {
    type: DataTypes.INTEGER,
    comment: '躺卧时间（分钟）'
  },
  standingTime: {
    type: DataTypes.INTEGER,
    comment: '站立时间（分钟）'
  },
  walkingDistance: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '行走距离（米）'
  },
  heartRate: {
    type: DataTypes.INTEGER,
    comment: '心率（次/分）'
  },
  respiratoryRate: {
    type: DataTypes.INTEGER,
    comment: '呼吸频率（次/分）'
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '数据采集时间'
  },
  collectionInterval: {
    type: DataTypes.INTEGER,
    defaultValue: 60,
    comment: '采集间隔（分钟）'
  },
  signalStrength: {
    type: DataTypes.INTEGER,
    comment: '信号强度'
  },
  isAbnormal: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否异常'
  }
}, {
  tableName: 'cow_sensor_data',
  timestamps: false,
  indexes: [
    { fields: ['cowId'] },
    { fields: ['earTagId'] },
    { fields: ['timestamp'] },
    { fields: ['cowId', 'timestamp'] },
    { fields: ['isAbnormal'] }
  ]
});

module.exports = CowSensorData;
