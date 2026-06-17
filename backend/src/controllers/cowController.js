const { Op } = require('sequelize');
const { Cow, EarTag, HealthRecord, CowSensorData, HealthPrediction, User } = require('../models');
const { success, error, paginate, getPaginationParams, buildWhereClause, parseJSON } = require('../utils');
const PredictionService = require('../services/PredictionService');
const AlertService = require('../services/AlertService');

const getCows = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { cowNo, name, breed, gender, healthStatus, reproductionStatus, status, farmId, barnId } = req.query;

    const filters = { cowNo, name, breed, gender, healthStatus, reproductionStatus, status, farmId, barnId };
    const operators = {};

    if (cowNo) {
      operators.cowNo = { [Op.like]: `%${cowNo}%` };
    }
    if (name) {
      operators.name = { [Op.like]: `%${name}%` };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await Cow.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        { association: 'earTag', attributes: ['id', 'tagNo', 'status', 'batteryLevel'] },
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取牛只列表成功');
  } catch (err) {
    error(res, '获取牛只列表失败: ' + err.message, 500);
  }
};

const getCowById = async (req, res) => {
  try {
    const { id } = req.params;

    const cow = await Cow.findByPk(id, {
      include: [
        { association: 'earTag', attributes: ['id', 'tagNo', 'status', 'batteryLevel', 'lastSignalAt'] },
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] },
        { association: 'farm', attributes: ['id', 'name'] }
      ]
    });

    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场牛只信息', 403);
    }

    success(res, cow, '获取牛只信息成功');
  } catch (err) {
    error(res, '获取牛只信息失败: ' + err.message, 500);
  }
};

const createCow = async (req, res) => {
  try {
    const {
      cowNo, name, breed, gender, birthDate, ageMonths, weight,
      healthStatus, reproductionStatus, origin, fatherNo, motherNo,
      barnId, farmId, inBarnDate, estimatedValue, remark
    } = req.body;

    if (!cowNo) {
      return error(res, '牛只编号为必填项', 400);
    }

    const cowFarmId = farmId || (req.user.role !== 'admin' ? req.user.farmId : null);

    if (!cowFarmId) {
      return error(res, '牧场ID为必填项', 400);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cowFarmId !== req.user.farmId) {
      return error(res, '无权在其他牧场创建牛只', 403);
    }

    const existingCow = await Cow.findOne({ where: { cowNo } });
    if (existingCow) {
      return error(res, '牛只编号已存在', 400);
    }

    const cowData = {
      cowNo,
      name,
      breed,
      gender: gender || 'female',
      birthDate,
      ageMonths,
      weight,
      healthStatus: healthStatus || 'healthy',
      reproductionStatus: reproductionStatus || 'empty',
      origin,
      fatherNo,
      motherNo,
      barnId,
      farmId: cowFarmId,
      inBarnDate: inBarnDate || new Date(),
      status: 'active',
      estimatedValue,
      remark
    };

    const cow = await Cow.create(cowData);

    success(res, cow, '创建牛只成功', 201);
  } catch (err) {
    error(res, '创建牛只失败: ' + err.message, 500);
  }
};

const updateCow = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, breed, gender, birthDate, ageMonths, weight,
      healthStatus, reproductionStatus, origin, fatherNo, motherNo,
      barnId, farmId, inBarnDate, outBarnDate, outBarnReason,
      status, estimatedValue, remark
    } = req.body;

    const cow = await Cow.findByPk(id);

    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场牛只信息', 403);
    }

    if (farmId && req.user.role !== 'admin' && farmId !== req.user.farmId) {
      return error(res, '无权将牛只转移到其他牧场', 403);
    }

    const updateData = {
      name, breed, gender, birthDate, ageMonths, weight,
      healthStatus, reproductionStatus, origin, fatherNo, motherNo,
      barnId, inBarnDate, outBarnDate, outBarnReason,
      status, estimatedValue, remark
    };

    if (farmId) {
      updateData.farmId = farmId;
    }

    await cow.update(updateData);

    success(res, cow, '更新牛只信息成功');
  } catch (err) {
    error(res, '更新牛只信息失败: ' + err.message, 500);
  }
};

const deleteCow = async (req, res) => {
  try {
    const { id } = req.params;

    const cow = await Cow.findByPk(id);

    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权删除其他牧场牛只', 403);
    }

    if (cow.earTagId) {
      await EarTag.update({ cowId: null }, { where: { id: cow.earTagId } });
    }

    await cow.destroy();

    success(res, null, '删除牛只成功');
  } catch (err) {
    error(res, '删除牛只失败: ' + err.message, 500);
  }
};

const bindEarTag = async (req, res) => {
  try {
    const { id } = req.params;
    const { earTagId } = req.body;

    const cow = await Cow.findByPk(id);
    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权操作其他牧场牛只', 403);
    }

    if (!earTagId) {
      const earTag = await EarTag.findOne({ where: { id: cow.earTagId } });
      if (earTag) {
        await earTag.update({ cowId: null });
      }
      await cow.update({ earTagId: null });
      return success(res, null, '解绑耳标成功');
    }

    const earTag = await EarTag.findByPk(earTagId);
    if (!earTag) {
      return error(res, '耳标不存在', 404);
    }

    if (earTag.status !== 'active') {
      return error(res, '耳标状态异常，无法绑定', 400);
    }

    if (req.user.role !== 'admin' && req.user.farmId && earTag.farmId !== req.user.farmId) {
      return error(res, '无权使用其他牧场耳标', 403);
    }

    if (earTag.cowId && earTag.cowId !== cow.id) {
      return error(res, '该耳标已绑定其他牛只', 400);
    }

    if (cow.earTagId && cow.earTagId !== earTagId) {
      const oldEarTag = await EarTag.findByPk(cow.earTagId);
      if (oldEarTag) {
        await oldEarTag.update({ cowId: null });
      }
    }

    await cow.update({ earTagId });
    await earTag.update({ cowId: cow.id });

    const result = await Cow.findByPk(id, {
      include: [{ association: 'earTag', attributes: ['id', 'tagNo', 'status', 'batteryLevel'] }]
    });

    success(res, result, '绑定耳标成功');
  } catch (err) {
    error(res, '绑定耳标失败: ' + err.message, 500);
  }
};

const getHealthRecords = async (req, res) => {
  try {
    const { id } = req.params;
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { recordType, startDate, endDate } = req.query;

    const cow = await Cow.findByPk(id);
    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场牛只健康记录', 403);
    }

    const where = { cowId: id };
    if (recordType) where.recordType = recordType;
    if (startDate && endDate) {
      where.recordDate = { [Op.between]: [startDate, endDate] };
    }

    const { count, rows } = await HealthRecord.findAndCountAll({
      where,
      offset,
      limit,
      order: [['recordDate', 'DESC']],
      include: [
        { association: 'vet', attributes: ['id', 'realName', 'role'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取健康记录成功');
  } catch (err) {
    error(res, '获取健康记录失败: ' + err.message, 500);
  }
};

const addHealthRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      recordType, recordDate, vetId, temperature, weight, diagnosis,
      symptoms, prescription, medicine, dosage, treatmentDays,
      withdrawalPeriod, milkWithholdDays, vaccineName, vaccineBatch,
      semenBrand, semenBatch, bullNo, pregnancyResult, pregnancyDays,
      calvingType, calfCount, calfGender, calfWeight, cost, status, remark
    } = req.body;

    const cow = await Cow.findByPk(id);
    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权为其他牧场牛只添加健康记录', 403);
    }

    if (!recordType || !recordDate) {
      return error(res, '记录类型和记录日期为必填项', 400);
    }

    const validRecordTypes = ['checkup', 'vaccination', 'treatment', 'deworming', 'insemination', 'pregnancy_check', 'calving'];
    if (!validRecordTypes.includes(recordType)) {
      return error(res, '无效的记录类型', 400);
    }

    const recordVetId = vetId || (req.user.role === 'vet' ? req.user.id : null);
    if (!recordVetId) {
      return error(res, '兽医ID为必填项', 400);
    }

    const vet = await User.findByPk(recordVetId);
    if (!vet || vet.role !== 'vet') {
      return error(res, '指定的兽医不存在或无效', 400);
    }

    const healthRecord = await HealthRecord.create({
      cowId: id,
      farmId: cow.farmId,
      recordType,
      recordDate,
      vetId: recordVetId,
      temperature,
      weight,
      diagnosis,
      symptoms,
      prescription,
      medicine,
      dosage,
      treatmentDays,
      withdrawalPeriod,
      milkWithholdDays,
      vaccineName,
      vaccineBatch,
      semenBrand,
      semenBatch,
      bullNo,
      pregnancyResult,
      pregnancyDays,
      calvingType,
      calfCount,
      calfGender,
      calfWeight,
      cost,
      status: status || 'completed',
      remark
    });

    if (recordType === 'treatment' && diagnosis) {
      await cow.update({ healthStatus: 'sick' });
    }

    if (recordType === 'pregnancy_check' && pregnancyResult === 'positive') {
      await cow.update({ reproductionStatus: 'pregnant', pregnancyDays: pregnancyDays || 0 });
    }

    if (recordType === 'calving') {
      await cow.update({
        reproductionStatus: 'lactating',
        lastCalvingDate: recordDate,
        parity: (cow.parity || 0) + 1,
        lactationDays: 0
      });
    }

    success(res, healthRecord, '添加健康记录成功', 201);
  } catch (err) {
    error(res, '添加健康记录失败: ' + err.message, 500);
  }
};

const analyzeHealth = async (req, res) => {
  try {
    const { id } = req.params;

    const cow = await Cow.findByPk(id);
    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.role !== 'vet' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权分析其他牧场牛只健康状况', 403);
    }

    if (cow.status !== 'active') {
      return error(res, '牛只不在栏，无法进行健康分析', 400);
    }

    const analysisResult = await PredictionService.analyzeCowHealth(id);

    if (analysisResult.predictions && analysisResult.predictions.length > 0) {
      for (const prediction of analysisResult.predictions) {
        if (prediction.riskLevel === 'high' || prediction.riskLevel === 'critical') {
          try {
            await AlertService.createHealthAlert(cow, prediction);
          } catch (alertErr) {
            console.error('创建预警失败:', alertErr.message);
          }
        }
      }
    }

    const formattedPredictions = analysisResult.predictions.map(p => ({
      ...p,
      symptoms: parseJSON(p.symptoms, []),
      basisData: parseJSON(p.basisData, {})
    }));

    success(res, {
      ...analysisResult,
      predictions: formattedPredictions
    }, '健康分析完成');
  } catch (err) {
    error(res, '健康分析失败: ' + err.message, 500);
  }
};

const getCowSensorData = async (req, res) => {
  try {
    const { id } = req.params;
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { startDate, endDate, isAbnormal } = req.query;

    const cow = await Cow.findByPk(id);
    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场牛只传感器数据', 403);
    }

    const where = { cowId: id };
    if (startDate && endDate) {
      where.timestamp = { [Op.between]: [startDate, endDate] };
    }
    if (isAbnormal !== undefined) {
      where.isAbnormal = isAbnormal === 'true';
    }

    const { count, rows } = await CowSensorData.findAndCountAll({
      where,
      offset,
      limit,
      order: [['timestamp', 'DESC']]
    });

    paginate(res, rows, count, page, pageSize, '获取传感器数据成功');
  } catch (err) {
    error(res, '获取传感器数据失败: ' + err.message, 500);
  }
};

const getPredictions = async (req, res) => {
  try {
    const { id } = req.params;
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { predictionType, riskLevel, status, startDate, endDate } = req.query;

    const cow = await Cow.findByPk(id);
    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场牛只预测记录', 403);
    }

    const where = { cowId: id };
    if (predictionType) where.predictionType = predictionType;
    if (riskLevel) where.riskLevel = riskLevel;
    if (status) where.status = status;
    if (startDate && endDate) {
      where.predictionDate = { [Op.between]: [startDate, endDate] };
    }

    const { count, rows } = await HealthPrediction.findAndCountAll({
      where,
      offset,
      limit,
      order: [['predictionDate', 'DESC']],
      include: [
        { association: 'vet', attributes: ['id', 'realName', 'role'] }
      ]
    });

    const formattedRows = rows.map(row => ({
      ...row.toJSON(),
      symptoms: parseJSON(row.symptoms, []),
      basisData: parseJSON(row.basisData, {})
    }));

    paginate(res, formattedRows, count, page, pageSize, '获取预测记录成功');
  } catch (err) {
    error(res, '获取预测记录失败: ' + err.message, 500);
  }
};

module.exports = {
  getCows,
  getCowById,
  createCow,
  updateCow,
  deleteCow,
  bindEarTag,
  getHealthRecords,
  addHealthRecord,
  analyzeHealth,
  getCowSensorData,
  getPredictions
};
