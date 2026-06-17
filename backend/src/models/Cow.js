const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Cow = sequelize.define('Cow', {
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
    type: DataTypes.BIGINT.UNSIGNED
  },
  earTagId: {
    type: DataTypes.BIGINT.UNSIGNED,
    unique: true
  },
  cowNo: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '牛只编号'
  },
  name: {
    type: DataTypes.STRING(50),
    comment: '牛只名称'
  },
  breed: {
    type: DataTypes.STRING(50),
    comment: '品种：荷斯坦、娟姗等'
  },
  gender: {
    type: DataTypes.ENUM('female', 'male'),
    defaultValue: 'female'
  },
  birthDate: {
    type: DataTypes.DATE
  },
  ageMonths: {
    type: DataTypes.INTEGER,
    comment: '月龄'
  },
  weight: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '体重（kg）'
  },
  healthStatus: {
    type: DataTypes.ENUM('healthy', 'suspicious', 'sick', 'quarantine'),
    defaultValue: 'healthy',
    comment: '健康状态'
  },
  reproductionStatus: {
    type: DataTypes.ENUM('empty', 'estrus', 'pregnant', 'lactating', 'dry'),
    defaultValue: 'empty',
    comment: '繁殖状态：空怀、发情、妊娠、泌乳、干奶'
  },
  pregnancyDays: {
    type: DataTypes.INTEGER,
    comment: '妊娠天数'
  },
  lactationDays: {
    type: DataTypes.INTEGER,
    comment: '泌乳天数'
  },
  parity: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '胎次'
  },
  lastCalvingDate: {
    type: DataTypes.DATE,
    comment: '上次产犊日期'
  },
  origin: {
    type: DataTypes.STRING(100),
    comment: '来源'
  },
  fatherNo: {
    type: DataTypes.STRING(50),
    comment: '父号'
  },
  motherNo: {
    type: DataTypes.STRING(50),
    comment: '母号'
  },
  status: {
    type: DataTypes.ENUM('active', 'sold', 'dead', 'eliminated'),
    defaultValue: 'active',
    comment: '状态：在栏、已售、死亡、淘汰'
  },
  inBarnDate: {
    type: DataTypes.DATE,
    comment: '入栏日期'
  },
  outBarnDate: {
    type: DataTypes.DATE,
    comment: '出栏日期'
  },
  outBarnReason: {
    type: DataTypes.STRING(255),
    comment: '出栏原因'
  },
  estimatedValue: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '估值'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'cows',
  timestamps: true,
  paranoid: true,
  indexes: [
    { fields: ['farmId'] },
    { fields: ['barnId'] },
    { fields: ['cowNo'], unique: true },
    { fields: ['earTagId'], unique: true },
    { fields: ['healthStatus'] },
    { fields: ['reproductionStatus'] },
    { fields: ['status'] }
  ]
});

module.exports = Cow;
