const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const TransportVehicle = sequelize.define('TransportVehicle', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  plateNo: {
    type: DataTypes.STRING(20),
    unique: true,
    allowNull: false,
    comment: '车牌号'
  },
  vehicleType: {
    type: DataTypes.ENUM('tanker', 'refrigerated', 'van'),
    comment: '车辆类型：罐车、冷藏车、厢式车'
  },
  capacity: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '容量（吨/立方米）'
  },
  unit: {
    type: DataTypes.STRING(10),
    defaultValue: 'ton',
    comment: '单位'
  },
  owner: {
    type: DataTypes.STRING(100),
    comment: '车主'
  },
  driverName: {
    type: DataTypes.STRING(50)
  },
  driverPhone: {
    type: DataTypes.STRING(20)
  },
  driverLicense: {
    type: DataTypes.STRING(50)
  },
  temperatureRange: {
    type: DataTypes.STRING(50),
    comment: '温控范围'
  },
  hasGps: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  hasTemperatureMonitor: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  currentLatitude: {
    type: DataTypes.DECIMAL(10, 6)
  },
  currentLongitude: {
    type: DataTypes.DECIMAL(10, 6)
  },
  currentLocation: {
    type: DataTypes.STRING(255),
    comment: '当前位置描述'
  },
  lastUpdateLocationAt: {
    type: DataTypes.DATE
  },
  status: {
    type: DataTypes.ENUM('idle', 'transporting', 'maintenance', 'disabled'),
    defaultValue: 'idle',
    comment: '状态：空闲、运输中、维护中、停用'
  },
  currentLoad: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '当前载货量'
  },
  inspectionDate: {
    type: DataTypes.DATE,
    comment: '年检日期'
  },
  insuranceDate: {
    type: DataTypes.DATE,
    comment: '保险到期日期'
  },
  lastMaintenanceDate: {
    type: DataTypes.DATE
  },
  nextMaintenanceDate: {
    type: DataTypes.DATE
  },
  mileage: {
    type: DataTypes.INTEGER,
    comment: '里程（公里）'
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '所属牧场ID（自有车辆）'
  },
  isOwned: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: '是否自有车辆'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'transport_vehicles',
  timestamps: true,
  indexes: [
    { fields: ['plateNo'], unique: true },
    { fields: ['status'] },
    { fields: ['vehicleType'] },
    { fields: ['farmId'] }
  ]
});

module.exports = TransportVehicle;
