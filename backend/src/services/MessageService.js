const { Message, User, Alert, TransportOrder, FinanceReport } = require('../models');
const { generateMessageNo } = require('../utils');
const { ROLES } = require('../config/roles');

class MessageService {
  static async createMessage(data) {
    const message = await Message.create({
      messageNo: generateMessageNo(),
      ...data,
      pushStatus: 'pending'
    });
    return message;
  }

  static async sendAlertMessage(alert) {
    const receivers = await this.getAlertReceivers(alert);
    
    const messages = [];
    for (const receiver of receivers) {
      const message = await this.createMessage({
        type: 'alert',
        category: alert.alertType,
        title: `【${alert.alertLevel === 'danger' || alert.alertLevel === 'critical' ? '紧急' : '预警'}】${alert.title}`,
        content: alert.content,
        summary: alert.suggestion,
        receiverId: receiver.id,
        receiverRole: receiver.role,
        relatedType: 'alert',
        relatedId: alert.id,
        relatedNo: alert.alertNo,
        alertLevel: alert.alertLevel,
        data: JSON.stringify({ alertId: alert.id, alertType: alert.alertType }),
        actionUrl: `/alerts/${alert.id}`,
        voucherUrl: null,
        needAck: alert.alertLevel === 'danger' || alert.alertLevel === 'critical',
        priority: this.getPriorityByAlertLevel(alert.alertLevel),
        pushChannels: JSON.stringify(['socket', 'sms', 'app'])
      });
      messages.push(message);
    }

    await this.pushMessages(messages);
    return messages;
  }

  static async sendTransportMessage(transportOrder, type = 'created') {
    const titleMap = {
      created: '新运输调拨单已生成',
      allocated: '车辆已分配',
      departed: '车辆已发车',
      arrived: '车辆已到达',
      completed: '运输任务已完成'
    };

    const contentMap = {
      created: `运输调拨单 ${transportOrder.orderNo} 已生成，请及时安排装车`,
      allocated: `运输调拨单 ${transportOrder.orderNo} 已分配车辆 ${transportOrder.vehicleId}`,
      departed: `运输车辆已发车，请注意接收`,
      arrived: `运输车辆已到达目的地，请安排验收`,
      completed: `运输任务已完成，签收确认`
    };

    const receivers = await this.getTransportReceivers(transportOrder);

    const messages = [];
    for (const receiver of receivers) {
      const message = await this.createMessage({
        type: 'transport',
        category: type,
        title: titleMap[type],
        content: contentMap[type],
        summary: `调拨单: ${transportOrder.orderNo}`,
        receiverId: receiver.id,
        receiverRole: receiver.role,
        relatedType: 'transport_order',
        relatedId: transportOrder.id,
        relatedNo: transportOrder.orderNo,
        alertLevel: 'info',
        data: JSON.stringify({ orderId: transportOrder.id, orderNo: transportOrder.orderNo }),
        actionUrl: `/transport-orders/${transportOrder.id}`,
        voucherUrl: `/api/transport-orders/${transportOrder.id}/voucher`,
        voucherName: '运输调拨单.pdf',
        priority: type === 'completed' ? 7 : 5,
        pushChannels: JSON.stringify(['socket', 'app'])
      });
      messages.push(message);
    }

    await this.pushMessages(messages);
    return messages;
  }

  static async sendReportMessage(report) {
    const receivers = await this.getReportReceivers(report);

    const messages = [];
    for (const receiver of receivers) {
      const message = await this.createMessage({
        type: 'report',
        category: 'monthly_report',
        title: `${report.reportPeriod} 月度运营报表已生成`,
        content: `${report.reportPeriod} 运营报表已生成，包含产奶量、收入、疾病损耗率等关键指标`,
        summary: `总产奶: ${report.totalMilkWeight}kg, 总收入: ¥${report.totalIncome}, 净利润: ¥${report.netProfit}`,
        receiverId: receiver.id,
        receiverRole: receiver.role,
        relatedType: 'finance_report',
        relatedId: report.id,
        relatedNo: report.reportNo,
        alertLevel: 'info',
        data: JSON.stringify({ reportId: report.id, period: report.reportPeriod }),
        actionUrl: `/finance-reports/${report.id}`,
        voucherUrl: `/api/finance-reports/${report.id}/download`,
        voucherName: `${report.reportPeriod}运营报表.pdf`,
        priority: 8,
        needAck: true,
        pushChannels: JSON.stringify(['socket', 'email', 'app', 'sms'])
      });
      messages.push(message);
    }

    await this.pushMessages(messages);
    return messages;
  }

  static async getAlertReceivers(alert) {
    const where = { status: 1 };
    
    if (alert.assigneeId) {
      where.id = alert.assigneeId;
    } else if (alert.assigneeRole) {
      where.role = alert.assigneeRole;
      if (alert.farmId && alert.assigneeRole !== ROLES.ADMIN) {
        where.farmId = alert.farmId;
      }
    } else {
      where.role = [ROLES.ADMIN, ROLES.VET];
      if (alert.farmId) {
        where.farmId = alert.farmId;
      }
    }

    return await User.findAll({ where });
  }

  static async getTransportReceivers(transportOrder) {
    const receivers = [];

    if (transportOrder.processorId) {
      const processor = await User.findByPk(transportOrder.processorId);
      if (processor) receivers.push(processor);
    }

    if (transportOrder.farmId) {
      const farmAdmins = await User.findAll({
        where: {
          farmId: transportOrder.farmId,
          role: [ROLES.ADMIN, ROLES.FARMER],
          status: 1
        }
      });
      receivers.push(...farmAdmins);
    }

    return receivers;
  }

  static async getReportReceivers(report) {
    const where = {
      status: 1,
      role: [ROLES.ADMIN]
    };

    return await User.findAll({ where });
  }

  static getPriorityByAlertLevel(level) {
    const priorityMap = {
      'info': 5,
      'warning': 7,
      'danger': 9,
      'critical': 10
    };
    return priorityMap[level] || 5;
  }

  static async pushMessages(messages) {
    for (const message of messages) {
      try {
        await this.pushViaSocket(message);
        await message.update({
          pushStatus: 'success',
          pushedAt: new Date()
        });
      } catch (e) {
        console.error('推送消息失败:', e.message);
        await message.update({
          pushStatus: 'failed',
          pushResult: e.message
        });
      }
    }
  }

  static async pushViaSocket(message) {
    if (global.io) {
      global.io.to(`user_${message.receiverId}`).emit('message', {
        id: message.id,
        messageNo: message.messageNo,
        type: message.type,
        title: message.title,
        content: message.content,
        alertLevel: message.alertLevel,
        createdAt: message.createdAt
      });
    }
    return true;
  }

  static async getUnreadCount(userId) {
    return await Message.count({
      where: {
        receiverId: userId,
        status: 'unread'
      }
    });
  }

  static async markAsRead(messageId, userId) {
    const message = await Message.findOne({
      where: { id: messageId, receiverId: userId }
    });
    
    if (!message) {
      throw new Error('消息不存在或无权访问');
    }

    if (message.status === 'unread') {
      await message.update({
        status: 'read',
        readAt: new Date()
      });
    }

    return message;
  }

  static async markAllAsRead(userId) {
    return await Message.update(
      { status: 'read', readAt: new Date() },
      { where: { receiverId: userId, status: 'unread' } }
    );
  }
}

module.exports = MessageService;
