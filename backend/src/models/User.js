const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  username: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  realName: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  phone: {
    type: DataTypes.STRING(20),
    unique: true
  },
  email: {
    type: DataTypes.STRING(100),
    unique: true
  },
  role: {
    type: DataTypes.ENUM('admin', 'vet', 'farmer', 'processor', 'consumer'),
    allowNull: false
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '所属牧场ID（管理员、兽医、奶农）'
  },
  companyName: {
    type: DataTypes.STRING(100),
    comment: '加工厂名称（加工厂角色）'
  },
  avatar: {
    type: DataTypes.STRING(255)
  },
  status: {
    type: DataTypes.TINYINT,
    defaultValue: 1,
    comment: '1-正常 0-禁用'
  },
  lastLoginAt: {
    type: DataTypes.DATE
  },
  lastLoginIp: {
    type: DataTypes.STRING(50)
  }
}, {
  tableName: 'users',
  timestamps: true,
  paranoid: true,
  indexes: [
    { fields: ['username'] },
    { fields: ['phone'] },
    { fields: ['role'] },
    { fields: ['farmId'] }
  ]
});

User.beforeCreate(async (user) => {
  if (user.password) {
    user.password = await bcrypt.hash(user.password, 10);
  }
});

User.beforeUpdate(async (user) => {
  if (user.changed('password')) {
    user.password = await bcrypt.hash(user.password, 10);
  }
});

User.prototype.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

module.exports = User;
