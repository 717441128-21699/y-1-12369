const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Farm = sequelize.define('Farm', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  address: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  province: {
    type: DataTypes.STRING(50)
  },
  city: {
    type: DataTypes.STRING(50)
  },
  district: {
    type: DataTypes.STRING(50)
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 6),
    comment: '纬度'
  },
  longitude: {
    type: DataTypes.DECIMAL(10, 6),
    comment: '经度'
  },
  phone: {
    type: DataTypes.STRING(20)
  },
  contactPerson: {
    type: DataTypes.STRING(50)
  },
  scale: {
    type: DataTypes.INTEGER,
    comment: '养殖规模（头）'
  },
  certified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否认证'
  },
  certificationNo: {
    type: DataTypes.STRING(50),
    comment: '认证编号'
  },
  status: {
    type: DataTypes.TINYINT,
    defaultValue: 1
  }
}, {
  tableName: 'farms',
  timestamps: true,
  indexes: [
    { fields: ['name'] },
    { fields: ['province', 'city'] }
  ]
});

module.exports = Farm;
