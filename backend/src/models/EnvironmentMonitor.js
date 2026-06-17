const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const EnvironmentMonitor = sequelize.define('EnvironmentMonitor', {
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
    allowNull: false
  },
  deviceId: {
    type: DataTypes.STRING(50),
    comment: '设备编号'
  },
  temperature: {
    type: DataTypes.DECIMAL(6, 2),
    comment: '温度（℃）'
  },
  humidity: {
    type: DataTypes.DECIMAL(6, 2),
    comment: '湿度（%）'
  },
  ammonia: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '氨气浓度（ppm）'
  },
  hydrogenSulfide: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '硫化氢浓度（ppm）'
  },
  carbonDioxide: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '二氧化碳浓度（ppm）'
  },
  pm25: {
    type: DataTypes.DECIMAL(8, 2),
    comment: 'PM2.5（μg/m³）'
  },
  pm10: {
    type: DataTypes.DECIMAL(8, 2),
    comment: 'PM10（μg/m³）'
  },
  windSpeed: {
    type: DataTypes.DECIMAL(6, 2),
    comment: '风速（m/s）'
  },
  windDirection: {
    type: DataTypes.STRING(10),
    comment: '风向'
  },
  lightIntensity: {
    type: DataTypes.INTEGER,
    comment: '光照强度（lux）'
  },
  noise: {
    type: DataTypes.DECIMAL(6, 2),
    comment: '噪音（dB）'
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false
  },
  isTempNormal: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  isHumidityNormal: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  isAirNormal: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  isAbnormal: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  abnormalType: {
    type: DataTypes.STRING(100),
    comment: '异常类型'
  },
  alertSent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  deviceStatus: {
    type: DataTypes.ENUM('online', 'offline', 'error'),
    defaultValue: 'online'
  },
  signalStrength: {
    type: DataTypes.INTEGER
  },
  batteryLevel: {
    type: DataTypes.DECIMAL(5, 2)
  }
}, {
  tableName: 'environment_monitors',
  timestamps: false,
  indexes: [
    { fields: ['farmId'] },
    { fields: ['barnId'] },
    { fields: ['timestamp'] },
    { fields: ['barnId', 'timestamp'] },
    { fields: ['isAbnormal'] }
  ]
});

module.exports = EnvironmentMonitor;
