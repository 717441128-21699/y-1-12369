const { Op } = require('sequelize');
const {
  Alert,
  User,
  Cow,
  Farm,
  Barn
} = require('../models');
const AlertService = require('../services/AlertService');
const {
  success,
  error,
  paginate,
  getPaginationParams,
  buildWhereClause,
  parseJSON,
  formatDate
} = require('../utils');

const ALERT_TYPES = ['health', 'estrus', 'milk_quality', 'environment', 'equipment', 'system', 'transport'];
const ALERT_LEVELS = ['info', 'warning', 'danger', 'critical'];
const ALERT_STATUSES = ['pending', 'viewed', 'processing', 'resolved', 'closed', 'ignored'];

const getAlerts = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { alertType, alertLevel, status, cowId, farmId, startDate, endDate, keyword } = req.query;

    const filters = {};
    const operators = {};

    if (alertType && ALERT_TYPES.includes(alertType)) {
      filters.alertType = alertType;
    }

    if (alertLevel && ALERT_LEVELS.includes(alertLevel)) {
      filters.alertLevel = alertLevel;
    }

    if (status && ALERT_STATUSES.includes(status)) {
      filters.status = status;
    }

    if (cowId) {
      filters.cowId = cowId;
    }

    if (req.user.role !== 'admin' && req.user.farmId) {
      filters.farmId = req.user.farmId;
    } else if (farmId) {
      filters.farmId = farmId;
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

    const { count, rows } = await Alert.findAndCountAll({
      where,
      offset,
      limit,
      order: [
        ['alertLevel', 'DESC'],
        ['createdAt', 'DESC']
      ],
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name']
        },
        {
          model: Cow,
          as: 'cow',
          attributes: ['id', 'cowNo', 'name']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'realName', 'role']
        }
      ]
    });

    const alerts = rows.map(alert => {
      const data = alert.toJSON();
      data.relatedData = parseJSON(alert.relatedData);
      data.pushChannels = parseJSON(alert.pushChannels);
      return data;
    });

    paginate(res, alerts, count, page, pageSize, '获取预警列表成功');
  } catch (err) {
    error(res, '获取预警列表失败: ' + err.message, 500);
  }
};

const getAlertById = async (req, res) => {
  try {
    const { id } = req.params;

    const alert = await Alert.findByPk(id, {
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name', 'address']
        },
        {
          model: Barn,
          as: 'barn',
          attributes: ['id', 'name']
        },
        {
          model: Cow,
          as: 'cow',
          attributes: ['id', 'cowNo', 'name', 'breed', 'age']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'realName', 'role', 'phone']
        },
        {
          model: User,
          as: 'viewer',
          attributes: ['id', 'realName']
        },
        {
          model: User,
          as: 'processor',
          attributes: ['id', 'realName']
        },
        {
          model: User,
          as: 'closer',
          attributes: ['id', 'realName']
        }
      ]
    });

    if (!alert) {
      return error(res, '预警不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && alert.farmId && alert.farmId !== req.user.farmId) {
      return error(res, '无权查看其他牧场的预警', 403);
    }

    const alertData = alert.toJSON();
    alertData.relatedData = parseJSON(alert.relatedData);
    alertData.pushChannels = parseJSON(alert.pushChannels);

    success(res, alertData, '获取预警详情成功');
  } catch (err) {
    error(res, '获取预警详情失败: ' + err.message, 500);
  }
};

const updateAlertStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remark } = req.body;

    if (!status || !ALERT_STATUSES.includes(status)) {
      return error(res, '无效的预警状态', 400);
    }

    const alert = await Alert.findByPk(id);
    if (!alert) {
      return error(res, '预警不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && alert.farmId && alert.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场的预警', 403);
    }

    const updatedAlert = await AlertService.updateAlertStatus(id, status, req.user.id, { remark });

    success(res, updatedAlert, '更新预警状态成功');
  } catch (err) {
    error(res, '更新预警状态失败: ' + err.message, 500);
  }
};

const assignAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const { assigneeId } = req.body;

    if (!assigneeId) {
      return error(res, '处理人ID为必填项', 400);
    }

    const alert = await Alert.findByPk(id);
    if (!alert) {
      return error(res, '预警不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && alert.farmId && alert.farmId !== req.user.farmId) {
      return error(res, '无权分配其他牧场的预警', 403);
    }

    const assignee = await User.findByPk(assigneeId);
    if (!assignee) {
      return error(res, '处理人不存在', 404);
    }

    await alert.update({
      assigneeId,
      assigneeRole: assignee.role
    });

    success(res, { alert, assignee }, '分配预警处理人成功');
  } catch (err) {
    error(res, '分配预警处理人失败: ' + err.message, 500);
  }
};

const batchAssign = async (req, res) => {
  try {
    const { alertIds, assigneeId } = req.body;

    if (!alertIds || !Array.isArray(alertIds) || alertIds.length === 0) {
      return error(res, '预警ID列表为必填项', 400);
    }

    if (!assigneeId) {
      return error(res, '处理人ID为必填项', 400);
    }

    const assignee = await User.findByPk(assigneeId);
    if (!assignee) {
      return error(res, '处理人不存在', 404);
    }

    let where = { id: { [Op.in]: alertIds } };
    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const result = await AlertService.batchAssign(alertIds, assigneeId);

    success(res, { 
      updated: result[0], 
      assignee: { id: assignee.id, realName: assignee.realName, role: assignee.role } 
    }, '批量分配预警成功');
  } catch (err) {
    error(res, '批量分配预警失败: ' + err.message, 500);
  }
};

const getAlertStatistics = async (req, res) => {
  try {
    const { farmId, startDate, endDate } = req.query;

    let targetFarmId = req.user.role !== 'admin' && req.user.farmId ? req.user.farmId : farmId;

    const stats = await AlertService.getAlertStatistics(targetFarmId, startDate, endDate);

    const byTypeStats = await Alert.count({
      where: {
        ...(targetFarmId && { farmId: targetFarmId }),
        ...(startDate && endDate && { createdAt: { [Op.between]: [new Date(startDate), new Date(endDate)] } })
      },
      group: ['alertType'],
      attributes: ['alertType', [Alert.sequelize.fn('COUNT', Alert.sequelize.col('id')), 'count']]
    });

    const byLevelStats = await Alert.count({
      where: {
        ...(targetFarmId && { farmId: targetFarmId }),
        ...(startDate && endDate && { createdAt: { [Op.between]: [new Date(startDate), new Date(endDate)] } })
      },
      group: ['alertLevel'],
      attributes: ['alertLevel', [Alert.sequelize.fn('COUNT', Alert.sequelize.col('id')), 'count']]
    });

    const byStatusStats = await Alert.count({
      where: {
        ...(targetFarmId && { farmId: targetFarmId }),
        ...(startDate && endDate && { createdAt: { [Op.between]: [new Date(startDate), new Date(endDate)] } })
      },
      group: ['status'],
      attributes: ['status', [Alert.sequelize.fn('COUNT', Alert.sequelize.col('id')), 'count']]
    });

    const formatGroupStats = (data, keyField) => {
      const result = {};
      data.forEach(item => {
        result[item[keyField]] = parseInt(item.dataValues.count || item.count);
      });
      return result;
    };

    const statistics = {
      total: stats.total,
      pending: stats.pending,
      processing: stats.processing,
      resolved: stats.resolved,
      resolutionRate: stats.resolutionRate,
      byType: formatGroupStats(byTypeStats, 'alertType'),
      byLevel: formatGroupStats(byLevelStats, 'alertLevel'),
      byStatus: formatGroupStats(byStatusStats, 'status'),
      timeRange: startDate && endDate ? { startDate, endDate } : null
    };

    success(res, statistics, '获取预警统计成功');
  } catch (err) {
    error(res, '获取预警统计失败: ' + err.message, 500);
  }
};

const resolveAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const { processingResult } = req.body;

    if (!processingResult) {
      return error(res, '处理结果为必填项', 400);
    }

    const alert = await Alert.findByPk(id);
    if (!alert) {
      return error(res, '预警不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && alert.farmId && alert.farmId !== req.user.farmId) {
      return error(res, '无权处理其他牧场的预警', 403);
    }

    if (alert.status === 'resolved' || alert.status === 'closed') {
      return error(res, '该预警已处理完成，无法重复处理', 400);
    }

    const resolvedAlert = await AlertService.updateAlertStatus(id, 'resolved', req.user.id, { processingResult });

    success(res, resolvedAlert, '预警处理成功');
  } catch (err) {
    error(res, '预警处理失败: ' + err.message, 500);
  }
};

const closeAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const { closeReason } = req.body;

    if (!closeReason) {
      return error(res, '关闭原因为必填项', 400);
    }

    const alert = await Alert.findByPk(id);
    if (!alert) {
      return error(res, '预警不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && alert.farmId && alert.farmId !== req.user.farmId) {
      return error(res, '无权关闭其他牧场的预警', 403);
    }

    if (alert.status === 'closed') {
      return error(res, '该预警已关闭', 400);
    }

    const closedAlert = await AlertService.updateAlertStatus(id, 'closed', req.user.id, { closeReason });

    success(res, closedAlert, '关闭预警成功');
  } catch (err) {
    error(res, '关闭预警失败: ' + err.message, 500);
  }
};

const getAlertHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const alert = await Alert.findByPk(id, {
      include: [
        {
          model: User,
          as: 'viewer',
          attributes: ['id', 'realName']
        },
        {
          model: User,
          as: 'processor',
          attributes: ['id', 'realName']
        },
        {
          model: User,
          as: 'closer',
          attributes: ['id', 'realName']
        }
      ]
    });

    if (!alert) {
      return error(res, '预警不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && alert.farmId && alert.farmId !== req.user.farmId) {
      return error(res, '无权查看其他牧场的预警历史', 403);
    }

    const history = [];

    history.push({
      action: 'created',
      actionName: '预警创建',
      timestamp: alert.createdAt,
      description: `预警已创建，类型：${alert.alertType}，级别：${alert.alertLevel}`,
      operator: null
    });

    if (alert.viewedAt && alert.viewedBy) {
      history.push({
        action: 'viewed',
        actionName: '已查看',
        timestamp: alert.viewedAt,
        description: '预警已被查看',
        operator: alert.viewer ? { id: alert.viewer.id, realName: alert.viewer.realName } : null
      });
    }

    if (alert.processedAt && alert.processedBy && alert.status === 'processing') {
      history.push({
        action: 'processing',
        actionName: '开始处理',
        timestamp: alert.processedAt,
        description: '开始处理预警',
        operator: alert.processor ? { id: alert.processor.id, realName: alert.processor.realName } : null
      });
    }

    if (alert.status === 'resolved' && alert.processingResult) {
      history.push({
        action: 'resolved',
        actionName: '处理完成',
        timestamp: alert.closedAt || alert.processedAt,
        description: `处理结果：${alert.processingResult}`,
        operator: alert.processor ? { id: alert.processor.id, realName: alert.processor.realName } : null
      });
    }

    if (alert.status === 'closed' && alert.closeReason) {
      history.push({
        action: 'closed',
        actionName: '已关闭',
        timestamp: alert.closedAt,
        description: `关闭原因：${alert.closeReason}`,
        operator: alert.closer ? { id: alert.closer.id, realName: alert.closer.realName } : null
      });
    }

    if (alert.assigneeId) {
      history.push({
        action: 'assigned',
        actionName: '已分配',
        timestamp: alert.updatedAt,
        description: `预警已分配给处理人`,
        operator: null
      });
    }

    history.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    success(res, { 
      alertId: alert.id,
      alertNo: alert.alertNo,
      history 
    }, '获取预警处理历史成功');
  } catch (err) {
    error(res, '获取预警处理历史失败: ' + err.message, 500);
  }
};

module.exports = {
  getAlerts,
  getAlertById,
  updateAlertStatus,
  assignAlert,
  batchAssign,
  getAlertStatistics,
  resolveAlert,
  closeAlert,
  getAlertHistory
};
