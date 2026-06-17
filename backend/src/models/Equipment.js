const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Equipment = sequelize.define('Equipment', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  equipmentNo: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  category: {
    type: DataTypes.ENUM('cooling', 'heating', 'ventilation', 'humidifying', 'dehumidifying', 'milking', 'feeding', 'monitoring', 'other'),
    comment: '设备类别'
  },
  type: {
    type: DataTypes.STRING(50),
    comment: '设备类型'
  },
  model: {
    type: DataTypes.STRING(100),
    comment: '设备型号'
  },
  brand: {
    type: DataTypes.STRING(100),
    comment: '品牌'
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  barnId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '安装位置-牛舍'
  },
  location: {
    type: DataTypes.STRING(255),
    comment: '安装位置描述'
  },
  manufacturer: {
    type: DataTypes.STRING(100)
  },
  supplier: {
    type: DataTypes.STRING(100)
  },
  purchaseDate: {
    type: DataTypes.DATE
  },
  installationDate: {
    type: DataTypes.DATE
  },
  warrantyEndDate: {
    type: DataTypes.DATE
  },
  power: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '功率（kW）'
  },
  capacity: {
    type: DataTypes.STRING(50),
    comment: '容量/能力'
  },
  controlMode: {
    type: DataTypes.ENUM('manual', 'auto', 'remote', 'both'),
    defaultValue: 'both',
    comment: '控制方式'
  },
  hasRemoteControl: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  ipAddress: {
    type: DataTypes.STRING(50),
    comment: 'IP地址'
  },
  port: {
    type: DataTypes.INTEGER
  },
  protocol: {
    type: DataTypes.STRING(50),
    comment: '通信协议'
  },
  status: {
    type: DataTypes.ENUM('running', 'idle', 'error', 'maintenance', 'offline', 'disabled'),
    defaultValue: 'idle',
    comment: '设备状态'
  },
  lastStatusChange: {
    type: DataTypes.DATE
  },
  isAutoControlled: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: '是否自动控制'
  },
  autoControlRule: {
    type: DataTypes.TEXT,
    comment: '自动控制规则（JSON）'
  },
  currentState: {
    type: DataTypes.TEXT,
    comment: '当前状态详情（JSON）'
  },
  lastDataAt: {
    type: DataTypes.DATE
  },
  lastMaintenanceDate: {
    type: DataTypes.DATE
  },
  nextMaintenanceDate: {
    type: DataTypes.DATE
  },
  maintenanceInterval: {
    type: DataTypes.INTEGER,
    defaultValue: 90,
    comment: '维护间隔（天）'
  },
  operationHours: {
    type: DataTypes.BIGINT,
    defaultValue: 0,
    comment: '累计运行时长（小时）'
  },
  energyConsumption: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
    comment: '累计能耗（kWh）'
  },
  cost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '采购成本'
  },
  depreciation: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '累计折旧'
  },
  netValue: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '净值'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'equipment',
  timestamps: true,
  indexes: [
    { fields: ['equipmentNo'], unique: true },
    { fields: ['farmId'] },
    { fields: ['barnId'] },
    { fields: ['category'] },
    { fields: ['status'] }
  ]
});

module.exports = Equipment;
