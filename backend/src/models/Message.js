const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  messageNo: {
    type: DataTypes.STRING(50),
    unique: true
  },
  type: {
    type: DataTypes.ENUM('alert', 'transport', 'report', 'system', 'notification'),
    allowNull: false,
    comment: '消息类型'
  },
  category: {
    type: DataTypes.STRING(50),
    comment: '消息分类'
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  summary: {
    type: DataTypes.STRING(500),
    comment: '摘要'
  },
  senderId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '发送人ID，系统发送为NULL'
  },
  senderType: {
    type: DataTypes.ENUM('system', 'user'),
    defaultValue: 'system'
  },
  receiverId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  receiverRole: {
    type: DataTypes.ENUM('admin', 'vet', 'farmer', 'processor', 'consumer')
  },
  relatedType: {
    type: DataTypes.STRING(50),
    comment: '关联业务类型'
  },
  relatedId: {
    type: DataTypes.BIGINT.UNSIGNED,
    comment: '关联业务ID'
  },
  relatedNo: {
    type: DataTypes.STRING(50),
    comment: '关联业务编号'
  },
  alertLevel: {
    type: DataTypes.ENUM('info', 'warning', 'danger', 'critical'),
    defaultValue: 'info'
  },
  data: {
    type: DataTypes.TEXT,
    comment: '业务数据（JSON）'
  },
  actionUrl: {
    type: DataTypes.STRING(255),
    comment: '跳转链接'
  },
  voucherUrl: {
    type: DataTypes.STRING(255),
    comment: '凭证下载链接'
  },
  voucherName: {
    type: DataTypes.STRING(100),
    comment: '凭证名称'
  },
  status: {
    type: DataTypes.ENUM('unread', 'read', 'archived'),
    defaultValue: 'unread'
  },
  readAt: {
    type: DataTypes.DATE
  },
  pushChannels: {
    type: DataTypes.TEXT,
    comment: '推送渠道：socket, sms, email, app, wechat（JSON）'
  },
  pushResults: {
    type: DataTypes.TEXT,
    comment: '推送结果（JSON）'
  },
  pushStatus: {
    type: DataTypes.ENUM('pending', 'pushing', 'success', 'partial', 'failed'),
    defaultValue: 'pending'
  },
  pushedAt: {
    type: DataTypes.DATE
  },
  needAck: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否需要确认'
  },
  ackedAt: {
    type: DataTypes.DATE
  },
  ackedBy: {
    type: DataTypes.BIGINT.UNSIGNED
  },
  ackNote: {
    type: DataTypes.STRING(500),
    comment: '确认备注'
  },
  expiresAt: {
    type: DataTypes.DATE,
    comment: '过期时间'
  },
  priority: {
    type: DataTypes.TINYINT,
    defaultValue: 5,
    comment: '优先级 1-10'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'messages',
  timestamps: true,
  indexes: [
    { fields: ['messageNo'], unique: true },
    { fields: ['type'] },
    { fields: ['receiverId'] },
    { fields: ['receiverId', 'status'] },
    { fields: ['relatedType', 'relatedId'] },
    { fields: ['createdAt'] }
  ]
});

module.exports = Message;
