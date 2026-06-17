const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const EarTag = sequelize.define('EarTag', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  tagNo: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '耳标编号'
  },
  type: {
    type: DataTypes.ENUM('rfid', 'nfc', 'ble'),
    defaultValue: 'rfid',
    comment: '耳标类型'
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  cowId: {
    type: DataTypes.BIGINT.UNSIGNED,
    unique: true,
    comment: '绑定牛只ID'
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'lost', 'damaged'),
    defaultValue: 'active',
    comment: '状态'
  },
  activationDate: {
    type: DataTypes.DATE
  },
  expirationDate: {
    type: DataTypes.DATE
  },
  batteryLevel: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 100,
    comment: '电量百分比'
  },
  lastSignalAt: {
    type: DataTypes.DATE
  },
  firmwareVersion: {
    type: DataTypes.STRING(50)
  },
  manufacturer: {
    type: DataTypes.STRING(100)
  }
}, {
  tableName: 'ear_tags',
  timestamps: true,
  indexes: [
    { fields: ['tagNo'], unique: true },
    { fields: ['farmId'] },
    { fields: ['cowId'], unique: true },
    { fields: ['status'] }
  ]
});

module.exports = EarTag;
