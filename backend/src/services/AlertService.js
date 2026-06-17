const { Op } = require('sequelize');
const { Alert, User } = require('../models');
const { generateAlertNo } = require('../utils');
const MessageService = require('./MessageService');

class AlertService {
  static async createAlert(data) {
    const alert = await Alert.create({
      alertNo: generateAlertNo(),
      ...data,
      status: 'pending'
    });

    await this.processAlert(alert);

    return alert;
  }

  static async processAlert(alert) {
    await MessageService.sendAlertMessage(alert);
    return alert;
  }

  static async createHealthAlert(cow, prediction) {
    const alertLevel = prediction.riskLevel === 'critical' ? 'danger' : 
                      prediction.riskLevel === 'high' ? 'warning' : 'info';

    const alert = await Alert.create({
      alertNo: generateAlertNo(),
      farmId: cow.farmId,
      cowId: cow.id,
      alertType: prediction.predictionType === 'health' ? 'health' : 'estrus',
      alertSubType: prediction.predictedCondition,
      alertLevel,
      title: `${cow.cowNo} ${prediction.predictionType === 'health' ? '健康异常' : '发情预测'}`,
      content: prediction.suggestion,
      suggestion: prediction.suggestion,
      metricName: prediction.predictionType === 'health' ? '健康风险' : '发情指数',
      metricValue: prediction.confidence + '%',
      relatedData: JSON.stringify({
        prediction: prediction,
        symptoms: JSON.parse(prediction.symptoms || '[]')
      }),
      assigneeRole: 'vet',
      status: 'pending'
    });

    await this.processAlert(alert);
    return alert;
  }

  static async createMilkQualityAlert(milkingRecord, qualityAnalysis) {
    if (!qualityAnalysis.isAbnormal) return null;

    const alertLevel = qualityAnalysis.qualityGrade === 'rejected' ? 'danger' : 'warning';

    const alert = await Alert.create({
      alertNo: generateAlertNo(),
      farmId: milkingRecord.farmId,
      barnId: milkingRecord.barnId,
      cowId: milkingRecord.cowId,
      batchId: milkingRecord.batchId,
      alertType: 'milk_quality',
      alertSubType: qualityAnalysis.abnormalType,
      alertLevel,
      title: `牛奶质量异常 - ${milkingRecord.cowId}号牛`,
      content: qualityAnalysis.issues.join('; '),
      suggestion: '请立即锁定该批次牛奶，安排兽医检查牛只健康状况',
      metricName: '质量等级',
      metricValue: qualityAnalysis.qualityGrade,
      relatedData: JSON.stringify({
        milkingRecordId: milkingRecord.id,
        issues: qualityAnalysis.issues,
        fatContent: milkingRecord.fatContent,
        proteinContent: milkingRecord.proteinContent,
        somaticCellCount: milkingRecord.somaticCellCount,
        bacteriaCount: milkingRecord.bacteriaCount
      }),
      assigneeRole: 'vet',
      status: 'pending'
    });

    await this.processAlert(alert);
    return alert;
  }

  static async getAlertList(filters = {}, pagination = {}) {
    const { page = 1, pageSize = 10 } = pagination;
    const offset = (page - 1) * pageSize;

    const where = {};
    if (filters.farmId) where.farmId = filters.farmId;
    if (filters.alertType) where.alertType = filters.alertType;
    if (filters.alertLevel) where.alertLevel = filters.alertLevel;
    if (filters.status) where.status = filters.status;
    if (filters.assigneeId) where.assigneeId = filters.assigneeId;
    if (filters.startDate && filters.endDate) {
      where.createdAt = { [Op.between]: [filters.startDate, filters.endDate] };
    }

    const { count, rows } = await Alert.findAndCountAll({
      where,
      include: [
        { association: 'cow', attributes: ['id', 'cowNo', 'name'] },
        { association: 'assignee', attributes: ['id', 'realName', 'role'] }
      ],
      order: [['createdAt', 'DESC']],
      offset,
      limit: pageSize
    });

    return {
      list: rows,
      total: count,
      page,
      pageSize,
      totalPages: Math.ceil(count / pageSize)
    };
  }

  static async updateAlertStatus(alertId, status, userId, data = {}) {
    const alert = await Alert.findByPk(alertId);
    if (!alert) throw new Error('预警不存在');

    const updateData = { status };
    
    if (status === 'viewed') {
      updateData.viewedAt = new Date();
      updateData.viewedBy = userId;
    } else if (status === 'processing') {
      updateData.processedAt = new Date();
      updateData.processedBy = userId;
    } else if (status === 'resolved' || status === 'closed') {
      updateData.processedAt = new Date();
      updateData.processedBy = userId;
      updateData.closedAt = new Date();
      updateData.closedBy = userId;
      updateData.processingResult = data.processingResult;
      updateData.closeReason = data.closeReason;
    }

    await alert.update(updateData);
    return alert;
  }

  static async getAlertStatistics(farmId, startDate, endDate) {
    const where = { farmId };
    if (startDate && endDate) {
      where.createdAt = { [Op.between]: [startDate, endDate] };
    }

    const total = await Alert.count({ where });
    const pending = await Alert.count({ where: { ...where, status: 'pending' } });
    const processing = await Alert.count({ where: { ...where, status: 'processing' } });
    const resolved = await Alert.count({ where: { ...where, status: 'resolved' } });

    const byType = await Alert.count({
      where,
      group: ['alertType']
    });

    const byLevel = await Alert.count({
      where,
      group: ['alertLevel']
    });

    return {
      total,
      pending,
      processing,
      resolved,
      byType,
      byLevel,
      resolutionRate: total > 0 ? (resolved / total) : 0
    };
  }

  static async batchAssign(alertIds, assigneeId) {
    const assignee = await User.findByPk(assigneeId);
    if (!assignee) throw new Error('处理人不存在');

    return await Alert.update(
      { assigneeId, assigneeRole: assignee.role },
      { where: { id: { [Op.in]: alertIds } } }
    );
  }
}

module.exports = AlertService;
