const { Op } = require('sequelize');
const { MilkingRecord, MilkBatch, Cow } = require('../models');
const { success, error, paginate, getPaginationParams, buildWhereClause, generateBatchNo, round } = require('../utils');
const PredictionService = require('../services/PredictionService');
const AlertService = require('../services/AlertService');

const getMilkingRecords = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { cowId, batchId, barnId, milkingTime, qualityGrade, isAbnormal, isLocked, startDate, endDate } = req.query;

    const filters = { cowId, batchId, barnId, milkingTime, qualityGrade, isAbnormal, isLocked };
    const operators = {};

    if (startDate && endDate) {
      operators.milkingDate = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await MilkingRecord.findAndCountAll({
      where,
      offset,
      limit,
      order: [['milkingDate', 'DESC'], ['createdAt', 'DESC']],
      include: [
        { association: 'cow', attributes: ['id', 'cowNo', 'name'] },
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] },
        { association: 'milker', attributes: ['id', 'realName'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取挤奶记录列表成功');
  } catch (err) {
    error(res, '获取挤奶记录列表失败: ' + err.message, 500);
  }
};

const getMilkingRecordById = async (req, res) => {
  try {
    const { id } = req.params;

    const record = await MilkingRecord.findByPk(id, {
      include: [
        { association: 'cow', attributes: ['id', 'cowNo', 'name'] },
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] },
        { association: 'batch', attributes: ['id', 'batchNo', 'status'] },
        { association: 'milker', attributes: ['id', 'realName'] }
      ]
    });

    if (!record) {
      return error(res, '挤奶记录不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && record.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场挤奶记录', 403);
    }

    success(res, record, '获取挤奶记录详情成功');
  } catch (err) {
    error(res, '获取挤奶记录详情失败: ' + err.message, 500);
  }
};

const createMilkingRecord = async (req, res) => {
  try {
    const {
      barnId, cowId, batchId, milkingDate, milkingTime, milkerId,
      milkingMachine, milkWeight, flowRate, milkingDuration,
      fatContent, proteinContent, lactoseContent, somaticCellCount,
      bacteriaCount, conductivity, phValue, temperature, remark
    } = req.body;

    if (!cowId || !milkingDate || !milkingTime || !milkWeight) {
      return error(res, '牛只ID、挤奶日期、挤奶时段和产奶量为必填项', 400);
    }

    const cow = await Cow.findByPk(cowId);
    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权为其他牧场牛只创建挤奶记录', 403);
    }

    const recordData = {
      farmId: cow.farmId,
      barnId: barnId || cow.barnId,
      cowId,
      batchId,
      milkingDate,
      milkingTime,
      milkerId: milkerId || req.user.id,
      milkingMachine,
      milkWeight,
      flowRate,
      milkingDuration,
      fatContent,
      proteinContent,
      lactoseContent,
      somaticCellCount,
      bacteriaCount,
      conductivity,
      phValue,
      temperature,
      remark
    };

    const qualityAnalysis = await PredictionService.analyzeMilkQuality(recordData);
    recordData.isAbnormal = qualityAnalysis.isAbnormal;
    recordData.abnormalType = qualityAnalysis.abnormalType;
    recordData.qualityGrade = qualityAnalysis.qualityGrade;

    if (qualityAnalysis.shouldLock && batchId) {
      recordData.isLocked = true;
      recordData.lockReason = '质量检测异常自动锁定';
      recordData.lockedBy = req.user.id;
      recordData.lockedAt = new Date();

      await MilkBatch.update(
        {
          isLocked: true,
          lockReason: '批次内牛奶质量检测异常自动锁定',
          qualityGrade: qualityAnalysis.qualityGrade
        },
        { where: { id: batchId } }
      );
    }

    const record = await MilkingRecord.create(recordData);

    if (qualityAnalysis.isAbnormal && !record.alertSent) {
      await AlertService.createMilkQualityAlert(record, qualityAnalysis);
      await record.update({ alertSent: true });
    }

    success(res, record, '创建挤奶记录成功', 201);
  } catch (err) {
    error(res, '创建挤奶记录失败: ' + err.message, 500);
  }
};

const updateMilkingRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      barnId, cowId, batchId, milkingDate, milkingTime, milkerId,
      milkingMachine, milkWeight, flowRate, milkingDuration,
      fatContent, proteinContent, lactoseContent, somaticCellCount,
      bacteriaCount, conductivity, phValue, temperature, isLocked,
      lockReason, isDiscarded, discardReason, remark
    } = req.body;

    const record = await MilkingRecord.findByPk(id);

    if (!record) {
      return error(res, '挤奶记录不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && record.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场挤奶记录', 403);
    }

    const updateData = {
      barnId, cowId, batchId, milkingDate, milkingTime, milkerId,
      milkingMachine, milkWeight, flowRate, milkingDuration,
      fatContent, proteinContent, lactoseContent, somaticCellCount,
      bacteriaCount, conductivity, phValue, temperature, remark
    };

    if (isLocked !== undefined) {
      updateData.isLocked = isLocked;
      if (isLocked) {
        updateData.lockReason = lockReason || '手动锁定';
        updateData.lockedBy = req.user.id;
        updateData.lockedAt = new Date();
      } else {
        updateData.lockReason = null;
        updateData.lockedBy = null;
        updateData.lockedAt = null;
      }
    }

    if (isDiscarded !== undefined) {
      updateData.isDiscarded = isDiscarded;
      updateData.discardReason = isDiscarded ? (discardReason || '手动废弃') : null;
    }

    if (fatContent !== undefined || proteinContent !== undefined ||
        somaticCellCount !== undefined || bacteriaCount !== undefined) {
      const qualityAnalysis = await PredictionService.analyzeMilkQuality({
        ...record.toJSON(),
        ...updateData
      });
      updateData.isAbnormal = qualityAnalysis.isAbnormal;
      updateData.abnormalType = qualityAnalysis.abnormalType;
      updateData.qualityGrade = qualityAnalysis.qualityGrade;

      if (qualityAnalysis.isAbnormal && !record.alertSent) {
        await AlertService.createMilkQualityAlert({ ...record.toJSON(), ...updateData }, qualityAnalysis);
        updateData.alertSent = true;
      }

      if (qualityAnalysis.shouldLock && batchId) {
        updateData.isLocked = true;
        updateData.lockReason = '质量检测异常自动锁定';
        updateData.lockedBy = req.user.id;
        updateData.lockedAt = new Date();

        await MilkBatch.update(
          {
            isLocked: true,
            lockReason: '批次内牛奶质量检测异常自动锁定',
            qualityGrade: qualityAnalysis.qualityGrade
          },
          { where: { id: batchId } }
        );
      }
    }

    await record.update(updateData);

    const updatedRecord = await MilkingRecord.findByPk(id, {
      include: [
        { association: 'cow', attributes: ['id', 'cowNo', 'name'] },
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] }
      ]
    });

    success(res, updatedRecord, '更新挤奶记录成功');
  } catch (err) {
    error(res, '更新挤奶记录失败: ' + err.message, 500);
  }
};

const deleteMilkingRecord = async (req, res) => {
  try {
    const { id } = req.params;

    const record = await MilkingRecord.findByPk(id);

    if (!record) {
      return error(res, '挤奶记录不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && record.farmId !== req.user.farmId) {
      return error(res, '无权删除其他牧场挤奶记录', 403);
    }

    await record.destroy();

    success(res, null, '删除挤奶记录成功');
  } catch (err) {
    error(res, '删除挤奶记录失败: ' + err.message, 500);
  }
};

const getBatchRecords = async (req, res) => {
  try {
    const { batchId } = req.params;
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);

    const batch = await MilkBatch.findByPk(batchId);
    if (!batch) {
      return error(res, '批次不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && batch.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场批次数据', 403);
    }

    const where = { batchId };

    const { count, rows } = await MilkingRecord.findAndCountAll({
      where,
      offset,
      limit,
      order: [['milkingDate', 'DESC']],
      include: [
        { association: 'cow', attributes: ['id', 'cowNo', 'name'] },
        { association: 'milker', attributes: ['id', 'realName'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取批次挤奶记录成功');
  } catch (err) {
    error(res, '获取批次挤奶记录失败: ' + err.message, 500);
  }
};

const getMilkBatches = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { barnId, status, qualityGrade, isLocked, inspectionStatus, startDate, endDate } = req.query;

    const filters = { barnId, status, qualityGrade, isLocked, inspectionStatus };
    const operators = {};

    if (startDate && endDate) {
      operators.batchDate = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await MilkBatch.findAndCountAll({
      where,
      offset,
      limit,
      order: [['batchDate', 'DESC'], ['createdAt', 'DESC']],
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] },
        { association: 'processor', attributes: ['id', 'companyName'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取牛奶批次列表成功');
  } catch (err) {
    error(res, '获取牛奶批次列表失败: ' + err.message, 500);
  }
};

const getBatchById = async (req, res) => {
  try {
    const { id } = req.params;

    const batch = await MilkBatch.findByPk(id, {
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] },
        { association: 'processor', attributes: ['id', 'companyName'] }
      ]
    });

    if (!batch) {
      return error(res, '批次不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && batch.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场批次信息', 403);
    }

    const recordCount = await MilkingRecord.count({ where: { batchId: id } });
    const batchData = batch.toJSON();
    batchData.recordCount = recordCount;

    success(res, batchData, '获取批次详情成功');
  } catch (err) {
    error(res, '获取批次详情失败: ' + err.message, 500);
  }
};

const createBatch = async (req, res) => {
  try {
    const {
      barnId, batchDate, milkingSession, totalWeight, cowCount,
      avgFat, avgProtein, avgLactose, avgSomaticCell, avgBacteria,
      temperature, storageTank, qualityGrade, remark
    } = req.body;

    if (!batchDate || !totalWeight) {
      return error(res, '批次日期和总重量为必填项', 400);
    }

    const farmId = req.user.role !== 'admin' && req.user.farmId ? req.user.farmId : req.body.farmId;

    if (!farmId) {
      return error(res, '牧场ID为必填项', 400);
    }

    const batchData = {
      batchNo: generateBatchNo(farmId),
      farmId,
      barnId,
      batchDate,
      milkingSession: milkingSession || 'combined',
      totalWeight,
      cowCount,
      avgFat,
      avgProtein,
      avgLactose,
      avgSomaticCell,
      avgBacteria,
      temperature,
      storageTank,
      qualityGrade: qualityGrade || 'grade_a',
      remark
    };

    const qualityAnalysis = await PredictionService.analyzeMilkQuality({
      fatContent: avgFat,
      proteinContent: avgProtein,
      somaticCellCount: avgSomaticCell,
      bacteriaCount: avgBacteria
    });

    if (qualityAnalysis.isAbnormal) {
      batchData.qualityGrade = qualityAnalysis.qualityGrade;
      batchData.isLocked = qualityAnalysis.shouldLock;
      if (qualityAnalysis.shouldLock) {
        batchData.lockReason = '质量检测异常自动锁定';
      }
    }

    const batch = await MilkBatch.create(batchData);

    if (qualityAnalysis.isAbnormal) {
      await AlertService.createAlert({
        farmId: batch.farmId,
        barnId: batch.barnId,
        alertType: 'milk_quality',
        alertSubType: qualityAnalysis.abnormalType,
        alertLevel: qualityAnalysis.qualityGrade === 'rejected' ? 'danger' : 'warning',
        title: `批次质量异常 - ${batch.batchNo}`,
        content: qualityAnalysis.issues.join('; '),
        suggestion: '请立即锁定该批次牛奶，安排复检和原因排查',
        metricName: '质量等级',
        metricValue: qualityAnalysis.qualityGrade,
        relatedData: JSON.stringify({
          batchId: batch.id,
          batchNo: batch.batchNo,
          issues: qualityAnalysis.issues
        }),
        assigneeRole: 'vet'
      });
    }

    success(res, batch, '创建批次成功', 201);
  } catch (err) {
    error(res, '创建批次失败: ' + err.message, 500);
  }
};

const updateBatchStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, isLocked, lockReason, inspectionStatus, inspectionReport, remark } = req.body;

    const batch = await MilkBatch.findByPk(id);

    if (!batch) {
      return error(res, '批次不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && batch.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场批次状态', 403);
    }

    const validStatuses = ['stored', 'transporting', 'delivered', 'rejected', 'returned'];
    if (status && !validStatuses.includes(status)) {
      return error(res, '无效的批次状态', 400);
    }

    const validInspectionStatuses = ['pending', 'qualified', 'unqualified'];
    if (inspectionStatus && !validInspectionStatuses.includes(inspectionStatus)) {
      return error(res, '无效的检测状态', 400);
    }

    const updateData = { status, inspectionStatus, inspectionReport, remark };

    if (isLocked !== undefined) {
      updateData.isLocked = isLocked;
      if (isLocked) {
        updateData.lockReason = lockReason || '手动锁定';
      } else {
        updateData.lockReason = null;
      }
    }

    if (status === 'rejected') {
      updateData.isLocked = true;
      updateData.lockReason = '批次被拒收';
    }

    await batch.update(updateData);

    if (inspectionStatus === 'unqualified') {
      await AlertService.createAlert({
        farmId: batch.farmId,
        barnId: batch.barnId,
        alertType: 'milk_quality',
        alertSubType: 'inspection_failed',
        alertLevel: 'danger',
        title: `批次检测不合格 - ${batch.batchNo}`,
        content: `批次 ${batch.batchNo} 检测不合格，请及时处理`,
        suggestion: '请立即隔离该批次牛奶，启动追溯流程，排查原因',
        metricName: '检测结果',
        metricValue: '不合格',
        relatedData: JSON.stringify({
          batchId: batch.id,
          batchNo: batch.batchNo,
          inspectionReport
        }),
        assigneeRole: 'vet'
      });
    }

    success(res, batch, '更新批次状态成功');
  } catch (err) {
    error(res, '更新批次状态失败: ' + err.message, 500);
  }
};

const getQualityAnalysis = async (req, res) => {
  try {
    const { startDate, endDate, cowId, barnId } = req.query;

    if (!startDate || !endDate) {
      return error(res, '开始日期和结束日期为必填项', 400);
    }

    const where = {
      milkingDate: { [Op.between]: [new Date(startDate), new Date(endDate)] }
    };

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    if (cowId) where.cowId = cowId;
    if (barnId) where.barnId = barnId;

    const records = await MilkingRecord.findAll({
      where,
      order: [['milkingDate', 'ASC']],
      include: [
        { association: 'cow', attributes: ['id', 'cowNo', 'name'] }
      ]
    });

    const totalRecords = records.length;
    const abnormalRecords = records.filter(r => r.isAbnormal).length;
    const lockedRecords = records.filter(r => r.isLocked).length;

    const gradeStats = {
      premium: records.filter(r => r.qualityGrade === 'premium').length,
      grade_a: records.filter(r => r.qualityGrade === 'grade_a').length,
      grade_b: records.filter(r => r.qualityGrade === 'grade_b').length,
      rejected: records.filter(r => r.qualityGrade === 'rejected').length
    };

    const avgFat = totalRecords > 0
      ? round(records.reduce((sum, r) => sum + (r.fatContent || 0), 0) / totalRecords, 2)
      : 0;
    const avgProtein = totalRecords > 0
      ? round(records.reduce((sum, r) => sum + (r.proteinContent || 0), 0) / totalRecords, 2)
      : 0;
    const avgSomatic = totalRecords > 0
      ? Math.round(records.reduce((sum, r) => sum + (r.somaticCellCount || 0), 0) / totalRecords)
      : 0;
    const avgBacteria = totalRecords > 0
      ? Math.round(records.reduce((sum, r) => sum + (r.bacteriaCount || 0), 0) / totalRecords)
      : 0;
    const avgMilkWeight = totalRecords > 0
      ? round(records.reduce((sum, r) => sum + parseFloat(r.milkWeight || 0), 0) / totalRecords, 2)
      : 0;
    const totalMilkWeight = round(records.reduce((sum, r) => sum + parseFloat(r.milkWeight || 0), 0), 2);

    const abnormalTypes = {};
    records.forEach(r => {
      if (r.abnormalType) {
        r.abnormalType.split(',').forEach(type => {
          abnormalTypes[type] = (abnormalTypes[type] || 0) + 1;
        });
      }
    });

    const dailyTrend = [];
    const dateMap = {};
    records.forEach(r => {
      const date = r.milkingDate.toISOString().split('T')[0];
      if (!dateMap[date]) {
        dateMap[date] = {
          date,
          count: 0,
          totalWeight: 0,
          abnormalCount: 0,
          avgFat: 0,
          avgProtein: 0
        };
      }
      dateMap[date].count++;
      dateMap[date].totalWeight += parseFloat(r.milkWeight || 0);
      if (r.isAbnormal) dateMap[date].abnormalCount++;
      dateMap[date].avgFat += (r.fatContent || 0);
      dateMap[date].avgProtein += (r.proteinContent || 0);
    });

    Object.keys(dateMap).forEach(date => {
      const d = dateMap[date];
      dailyTrend.push({
        date,
        count: d.count,
        totalWeight: round(d.totalWeight, 2),
        abnormalCount: d.abnormalCount,
        abnormalRate: d.count > 0 ? round(d.abnormalCount / d.count * 100, 2) : 0,
        avgFat: d.count > 0 ? round(d.avgFat / d.count, 2) : 0,
        avgProtein: d.count > 0 ? round(d.avgProtein / d.count, 2) : 0
      });
    });

    const cowRanking = [];
    const cowMap = {};
    records.forEach(r => {
      if (!cowMap[r.cowId]) {
        cowMap[r.cowId] = {
          cowId: r.cowId,
          cowNo: r.cow?.cowNo,
          cowName: r.cow?.name,
          count: 0,
          totalWeight: 0,
          abnormalCount: 0,
          avgQuality: 0
        };
      }
      cowMap[r.cowId].count++;
      cowMap[r.cowId].totalWeight += parseFloat(r.milkWeight || 0);
      if (r.isAbnormal) cowMap[r.cowId].abnormalCount++;
      const qualityScore = r.qualityGrade === 'premium' ? 4 :
                          r.qualityGrade === 'grade_a' ? 3 :
                          r.qualityGrade === 'grade_b' ? 2 : 1;
      cowMap[r.cowId].avgQuality += qualityScore;
    });

    Object.values(cowMap).forEach(cow => {
      cowRanking.push({
        ...cow,
        totalWeight: round(cow.totalWeight, 2),
        avgWeight: cow.count > 0 ? round(cow.totalWeight / cow.count, 2) : 0,
        abnormalRate: cow.count > 0 ? round(cow.abnormalCount / cow.count * 100, 2) : 0,
        avgQuality: cow.count > 0 ? round(cow.avgQuality / cow.count, 2) : 0
      });
    });

    cowRanking.sort((a, b) => b.avgQuality - a.avgQuality);

    const analysis = {
      summary: {
        totalRecords,
        abnormalRecords,
        abnormalRate: totalRecords > 0 ? round(abnormalRecords / totalRecords * 100, 2) : 0,
        lockedRecords,
        totalMilkWeight,
        avgMilkWeight,
        avgFat,
        avgProtein,
        avgSomatic,
        avgBacteria
      },
      gradeStats,
      abnormalTypes,
      dailyTrend: dailyTrend.sort((a, b) => a.date.localeCompare(b.date)),
      cowRanking
    };

    success(res, analysis, '获取质量分析报告成功');
  } catch (err) {
    error(res, '获取质量分析报告失败: ' + err.message, 500);
  }
};

const getQualityStatistics = async (req, res) => {
  try {
    const { period = 'month', cowId, barnId } = req.query;

    const now = new Date();
    let startDate;

    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'quarter':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const where = {
      milkingDate: { [Op.between]: [startDate, now] }
    };

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    if (cowId) where.cowId = cowId;
    if (barnId) where.barnId = barnId;

    const records = await MilkingRecord.findAll({ where });

    const total = records.length;
    const abnormal = records.filter(r => r.isAbnormal).length;
    const locked = records.filter(r => r.isLocked).length;

    const gradeDistribution = {
      premium: records.filter(r => r.qualityGrade === 'premium').length,
      grade_a: records.filter(r => r.qualityGrade === 'grade_a').length,
      grade_b: records.filter(r => r.qualityGrade === 'grade_b').length,
      rejected: records.filter(r => r.qualityGrade === 'rejected').length
    };

    const timeDistribution = {
      morning: records.filter(r => r.milkingTime === 'morning').length,
      afternoon: records.filter(r => r.milkingTime === 'afternoon').length,
      evening: records.filter(r => r.milkingTime === 'evening').length
    };

    const avgFat = total > 0
      ? round(records.reduce((sum, r) => sum + (r.fatContent || 0), 0) / total, 2)
      : 0;
    const avgProtein = total > 0
      ? round(records.reduce((sum, r) => sum + (r.proteinContent || 0), 0) / total, 2)
      : 0;
    const avgLactose = total > 0
      ? round(records.reduce((sum, r) => sum + (r.lactoseContent || 0), 0) / total, 2)
      : 0;
    const avgSomatic = total > 0
      ? Math.round(records.reduce((sum, r) => sum + (r.somaticCellCount || 0), 0) / total)
      : 0;
    const avgBacteria = total > 0
      ? Math.round(records.reduce((sum, r) => sum + (r.bacteriaCount || 0), 0) / total)
      : 0;
    const avgMilkWeight = total > 0
      ? round(records.reduce((sum, r) => sum + parseFloat(r.milkWeight || 0), 0) / total, 2)
      : 0;
    const totalMilkWeight = round(records.reduce((sum, r) => sum + parseFloat(r.milkWeight || 0), 0), 2);

    const fatPassRate = total > 0
      ? round(records.filter(r => r.fatContent >= 3.2 && r.fatContent <= 5.0).length / total * 100, 2)
      : 0;
    const proteinPassRate = total > 0
      ? round(records.filter(r => r.proteinContent >= 3.0 && r.proteinContent <= 3.8).length / total * 100, 2)
      : 0;
    const somaticPassRate = total > 0
      ? round(records.filter(r => !r.somaticCellCount || r.somaticCellCount <= 400000).length / total * 100, 2)
      : 0;
    const bacteriaPassRate = total > 0
      ? round(records.filter(r => !r.bacteriaCount || r.bacteriaCount <= 100000).length / total * 100, 2)
      : 0;
    const overallPassRate = total > 0
      ? round(records.filter(r => r.qualityGrade !== 'rejected').length / total * 100, 2)
      : 0;

    const statistics = {
      period,
      dateRange: {
        start: startDate.toISOString().split('T')[0],
        end: now.toISOString().split('T')[0]
      },
      overview: {
        totalRecords: total,
        abnormalRecords: abnormal,
        abnormalRate: total > 0 ? round(abnormal / total * 100, 2) : 0,
        lockedRecords: locked,
        totalMilkWeight,
        avgMilkWeight
      },
      qualityIndicators: {
        avgFat,
        avgProtein,
        avgLactose,
        avgSomatic,
        avgBacteria,
        fatPassRate,
        proteinPassRate,
        somaticPassRate,
        bacteriaPassRate,
        overallPassRate
      },
      gradeDistribution,
      timeDistribution
    };

    success(res, statistics, '获取质量统计成功');
  } catch (err) {
    error(res, '获取质量统计失败: ' + err.message, 500);
  }
};

module.exports = {
  getMilkingRecords,
  getMilkingRecordById,
  createMilkingRecord,
  updateMilkingRecord,
  deleteMilkingRecord,
  getBatchRecords,
  getMilkBatches,
  getBatchById,
  createBatch,
  updateBatchStatus,
  getQualityAnalysis,
  getQualityStatistics
};
