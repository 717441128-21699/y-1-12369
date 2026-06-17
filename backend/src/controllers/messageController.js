const { Op } = require('sequelize');
const PDFDocument = require('pdfkit');
const {
  Message,
  User,
  Alert,
  TransportOrder,
  FinanceReport
} = require('../models');
const MessageService = require('../services/MessageService');
const {
  success,
  error,
  paginate,
  getPaginationParams,
  buildWhereClause,
  parseJSON,
  formatDate
} = require('../utils');

const MESSAGE_TYPES = ['alert', 'transport', 'report', 'system', 'notification'];
const MESSAGE_STATUSES = ['unread', 'read', 'archived'];
const PUSH_CHANNELS = ['socket', 'sms', 'email', 'app', 'wechat'];
const PUSH_STATUSES = ['pending', 'pushing', 'success', 'partial', 'failed'];

const getMessages = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { type, status, channel, pushStatus, startDate, endDate, keyword } = req.query;

    const filters = { receiverId: req.user.id };
    const operators = {};

    if (type && MESSAGE_TYPES.includes(type)) {
      filters.type = type;
    }

    if (status && MESSAGE_STATUSES.includes(status)) {
      filters.status = status;
    }

    if (pushStatus && PUSH_STATUSES.includes(pushStatus)) {
      filters.pushStatus = pushStatus;
    }

    if (keyword) {
      operators.title = { [Op.like]: `%${keyword}%` };
    }

    if (startDate && endDate) {
      operators.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const where = buildWhereClause(filters, operators);

    if (channel && PUSH_CHANNELS.includes(channel)) {
      where.pushChannels = { [Op.like]: `%${channel}%` };
    }

    const { count, rows } = await Message.findAndCountAll({
      where,
      offset,
      limit,
      order: [
        ['priority', 'DESC'],
        ['createdAt', 'DESC']
      ],
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'realName']
        }
      ]
    });

    const messages = rows.map(message => {
      const data = message.toJSON();
      data.data = parseJSON(message.data);
      data.pushChannels = parseJSON(message.pushChannels);
      data.pushResults = parseJSON(message.pushResults);
      return data;
    });

    paginate(res, messages, count, page, pageSize, '获取消息列表成功');
  } catch (err) {
    error(res, '获取消息列表失败: ' + err.message, 500);
  }
};

const getMessageById = async (req, res) => {
  try {
    const { id } = req.params;

    const message = await Message.findOne({
      where: { id, receiverId: req.user.id },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'realName', 'role']
        },
        {
          model: User,
          as: 'acker',
          attributes: ['id', 'realName']
        }
      ]
    });

    if (!message) {
      return error(res, '消息不存在或无权访问', 404);
    }

    const messageData = message.toJSON();
    messageData.data = parseJSON(message.data);
    messageData.pushChannels = parseJSON(message.pushChannels);
    messageData.pushResults = parseJSON(message.pushResults);

    if (message.status === 'unread') {
      await message.update({
        status: 'read',
        readAt: new Date()
      });
    }

    success(res, messageData, '获取消息详情成功');
  } catch (err) {
    error(res, '获取消息详情失败: ' + err.message, 500);
  }
};

const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const message = await MessageService.markAsRead(id, req.user.id);

    success(res, message, '标记已读成功');
  } catch (err) {
    error(res, '标记已读失败: ' + err.message, 500);
  }
};

const markAllAsRead = async (req, res) => {
  try {
    const result = await MessageService.markAllAsRead(req.user.id);

    success(res, { updated: result[0] }, '全部标记已读成功');
  } catch (err) {
    error(res, '全部标记已读失败: ' + err.message, 500);
  }
};

const getUnreadCount = async (req, res) => {
  try {
    const count = await MessageService.getUnreadCount(req.user.id);

    const byType = await Message.count({
      where: { receiverId: req.user.id, status: 'unread' },
      group: ['type'],
      attributes: ['type', [Message.sequelize.fn('COUNT', Message.sequelize.col('id')), 'count']]
    });

    const byLevel = await Message.count({
      where: { receiverId: req.user.id, status: 'unread' },
      group: ['alertLevel'],
      attributes: ['alertLevel', [Message.sequelize.fn('COUNT', Message.sequelize.col('id')), 'count']]
    });

    const formatGroupStats = (data, keyField) => {
      const result = {};
      data.forEach(item => {
        result[item[keyField]] = parseInt(item.dataValues.count || item.count);
      });
      return result;
    };

    success(res, {
      total: count,
      byType: formatGroupStats(byType, 'type'),
      byLevel: formatGroupStats(byLevel, 'alertLevel')
    }, '获取未读消息数成功');
  } catch (err) {
    error(res, '获取未读消息数失败: ' + err.message, 500);
  }
};

const sendMessage = async (req, res) => {
  try {
    const { 
      title, 
      content, 
      summary, 
      receiverIds, 
      type = 'notification',
      category,
      alertLevel = 'info',
      priority = 5,
      needAck = false,
      pushChannels = ['socket', 'app'],
      actionUrl,
      voucherUrl,
      voucherName,
      relatedType,
      relatedId,
      relatedNo
    } = req.body;

    if (!title || !content || !receiverIds || !Array.isArray(receiverIds) || receiverIds.length === 0) {
      return error(res, '标题、内容和接收人列表为必填项', 400);
    }

    const invalidChannels = pushChannels.filter(c => !PUSH_CHANNELS.includes(c));
    if (invalidChannels.length > 0) {
      return error(res, `无效的推送通道: ${invalidChannels.join(', ')}`, 400);
    }

    const receivers = await User.findAll({
      where: { id: { [Op.in]: receiverIds }, status: 1 }
    });

    if (receivers.length === 0) {
      return error(res, '没有有效的接收人', 400);
    }

    const messages = [];
    for (const receiver of receivers) {
      const message = await MessageService.createMessage({
        type,
        category,
        title,
        content,
        summary,
        senderId: req.user.id,
        senderType: 'user',
        receiverId: receiver.id,
        receiverRole: receiver.role,
        relatedType,
        relatedId,
        relatedNo,
        alertLevel,
        data: JSON.stringify({ senderId: req.user.id, senderName: req.user.realName }),
        actionUrl,
        voucherUrl,
        voucherName,
        needAck,
        priority,
        pushChannels: JSON.stringify(pushChannels)
      });
      messages.push(message);
    }

    await MessageService.pushMessages(messages);

    success(res, { 
      messages, 
      count: messages.length,
      receivers: receivers.map(r => ({ id: r.id, realName: r.realName, role: r.role }))
    }, '发送消息成功', 201);
  } catch (err) {
    error(res, '发送消息失败: ' + err.message, 500);
  }
};

const pushMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { channels } = req.body;

    if (!channels || !Array.isArray(channels) || channels.length === 0) {
      return error(res, '推送通道列表为必填项', 400);
    }

    const invalidChannels = channels.filter(c => !PUSH_CHANNELS.includes(c));
    if (invalidChannels.length > 0) {
      return error(res, `无效的推送通道: ${invalidChannels.join(', ')}`, 400);
    }

    const message = await Message.findOne({
      where: { id, receiverId: req.user.id }
    });

    if (!message) {
      return error(res, '消息不存在或无权访问', 404);
    }

    const pushResults = parseJSON(message.pushResults) || {};
    const results = [];

    for (const channel of channels) {
      try {
        if (channel === 'socket') {
          await MessageService.pushViaSocket(message);
          pushResults[channel] = { status: 'success', pushedAt: new Date() };
        } else {
          pushResults[channel] = { status: 'success', pushedAt: new Date(), note: `通过${channel}通道推送（模拟）` };
        }
        results.push({ channel, success: true });
      } catch (e) {
        pushResults[channel] = { status: 'failed', error: e.message, pushedAt: new Date() };
        results.push({ channel, success: false, error: e.message });
      }
    }

    const hasFailed = results.some(r => !r.success);
    const allSuccess = results.every(r => r.success);
    let pushStatus = message.pushStatus;

    if (allSuccess) {
      pushStatus = 'success';
    } else if (hasFailed) {
      pushStatus = 'partial';
    }

    await message.update({
      pushResults: JSON.stringify(pushResults),
      pushStatus,
      pushedAt: new Date()
    });

    success(res, { 
      messageId: id,
      pushStatus,
      results 
    }, '推送消息成功');
  } catch (err) {
    error(res, '推送消息失败: ' + err.message, 500);
  }
};

const downloadVoucher = async (req, res) => {
  try {
    const { id } = req.params;

    const message = await Message.findOne({
      where: { id, receiverId: req.user.id }
    });

    if (!message) {
      return error(res, '消息不存在或无权访问', 404);
    }

    if (!message.voucherName) {
      return error(res, '该消息没有凭证附件', 400);
    }

    const doc = new PDFDocument({
      size: 'A4',
      margin: 50
    });

    const filename = message.voucherName || `消息凭证_${message.messageNo}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    doc.pipe(res);

    doc.fontSize(20).text('消息凭证', { align: 'center' });
    doc.moveDown();

    doc.fontSize(12).text(`消息编号: ${message.messageNo}`);
    doc.text(`消息类型: ${message.type}`);
    doc.text(`消息分类: ${message.category || '-'}`);
    doc.text(`创建时间: ${formatDate(message.createdAt)}`);
    doc.moveDown();

    doc.fontSize(14).text('消息标题', { underline: true });
    doc.fontSize(12).text(message.title);
    doc.moveDown();

    doc.fontSize(14).text('消息内容', { underline: true });
    doc.fontSize(12).text(message.content);
    doc.moveDown();

    if (message.summary) {
      doc.fontSize(14).text('摘要', { underline: true });
      doc.fontSize(12).text(message.summary);
      doc.moveDown();
    }

    doc.fontSize(14).text('相关信息', { underline: true });
    doc.fontSize(12);
    doc.text(`关联业务类型: ${message.relatedType || '-'}`);
    doc.text(`关联业务编号: ${message.relatedNo || '-'}`);
    doc.text(`优先级: ${message.priority}`);
    doc.text(`告警级别: ${message.alertLevel}`);
    doc.text(`是否需要确认: ${message.needAck ? '是' : '否'}`);
    if (message.needAck && message.ackedAt) {
      doc.text(`确认时间: ${formatDate(message.ackedAt)}`);
      doc.text(`确认备注: ${message.ackNote || '-'}`);
    }
    doc.moveDown();

    doc.fontSize(10).text(`凭证生成时间: ${formatDate(new Date())}`, { align: 'right' });
    doc.text(`接收人: ${req.user.realName}`, { align: 'right' });

    doc.end();
  } catch (err) {
    error(res, '下载凭证失败: ' + err.message, 500);
  }
};

const resendMessage = async (req, res) => {
  try {
    const { id } = req.params;

    const message = await Message.findOne({
      where: { id, receiverId: req.user.id }
    });

    if (!message) {
      return error(res, '消息不存在或无权访问', 404);
    }

    const pushChannels = parseJSON(message.pushChannels) || ['socket', 'app'];

    await message.update({
      pushStatus: 'pending',
      pushedAt: null,
      pushResults: null
    });

    await MessageService.pushMessages([message]);

    const refreshedMessage = await Message.findByPk(id);

    success(res, { 
      message: refreshedMessage,
      pushChannels 
    }, '重发消息成功');
  } catch (err) {
    error(res, '重发消息失败: ' + err.message, 500);
  }
};

const getMessageStatistics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let where = { receiverId: req.user.id };
    if (startDate && endDate) {
      where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    }

    const total = await Message.count({ where });
    const unread = await Message.count({ where: { ...where, status: 'unread' } });
    const read = await Message.count({ where: { ...where, status: 'read' } });
    const archived = await Message.count({ where: { ...where, status: 'archived' } });

    const byType = await Message.count({
      where,
      group: ['type'],
      attributes: ['type', [Message.sequelize.fn('COUNT', Message.sequelize.col('id')), 'count']]
    });

    const byChannel = await Message.count({
      where,
      group: ['pushStatus'],
      attributes: ['pushStatus', [Message.sequelize.fn('COUNT', Message.sequelize.col('id')), 'count']]
    });

    const byLevel = await Message.count({
      where,
      group: ['alertLevel'],
      attributes: ['alertLevel', [Message.sequelize.fn('COUNT', Message.sequelize.col('id')), 'count']]
    });

    const needAckCount = await Message.count({
      where: { ...where, needAck: true }
    });

    const ackedCount = await Message.count({
      where: { ...where, needAck: true, ackedAt: { [Op.not]: null } }
    });

    const formatGroupStats = (data, keyField) => {
      const result = {};
      data.forEach(item => {
        result[item[keyField]] = parseInt(item.dataValues.count || item.count);
      });
      return result;
    };

    const statistics = {
      total,
      unread,
      read,
      archived,
      readRate: total > 0 ? (read / total) : 0,
      byType: formatGroupStats(byType, 'type'),
      byPushStatus: formatGroupStats(byChannel, 'pushStatus'),
      byLevel: formatGroupStats(byLevel, 'alertLevel'),
      ack: {
        total: needAckCount,
        acked: ackedCount,
        ackRate: needAckCount > 0 ? (ackedCount / needAckCount) : 0
      },
      timeRange: startDate && endDate ? { startDate, endDate } : null
    };

    success(res, statistics, '获取消息统计成功');
  } catch (err) {
    error(res, '获取消息统计失败: ' + err.message, 500);
  }
};

module.exports = {
  getMessages,
  getMessageById,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  sendMessage,
  pushMessage,
  downloadVoucher,
  resendMessage,
  getMessageStatistics
};
