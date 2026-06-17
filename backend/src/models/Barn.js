const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Barn = sequelize.define('Barn', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  barnNo: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '牛舍编号'
  },
  type: {
    type: DataTypes.ENUM('cow', 'calf', 'bull', 'sick', 'milking'),
    defaultValue: 'cow',
    comment: '牛舍类型'
  },
  capacity: {
    type: DataTypes.INTEGER,
    comment: '容量（头）'
  },
  currentCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '当前数量'
  },
  area: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '面积（平方米）'
  },
  managerId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '管理员ID'
  },
  status: {
    type: DataTypes.TINYINT,
    defaultValue: 1
  }
}, {
  tableName: 'barns',
  timestamps: true,
  indexes: [
    { fields: ['farmId'] },
    { fields: ['barnNo'], unique: true },
    { fields: ['type'] }
  ]
});

module.exports = Barn;
