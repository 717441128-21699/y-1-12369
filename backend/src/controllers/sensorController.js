const { Op, fn, col } = require('sequelize');
const { CowSensorData, Cow, EarTag, Farm } = require('../models');
const { success, error, paginate, getPaginationParams, buildWhereClause, round } = require('../utils');

const getSensorData = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { cowId, earTagId, isAbnormal, startDate, endDate, farmId } = req.query;

    const filters = { cowId, earTagId, isAbnormal };
    const operators = {};

    const where = buildWhereClause(filters, operators);

    if (startDate && endDate) {
      where.timestamp = { [Op.between]: [startDate, endDate] };
    }

    if (req.user.role !== 'admin' && req.user.farmId) {
      const cows = await Cow.findAll({
        where: { farmId: req.user.farmId },
        attributes: ['id']
      });
      const cowIds = cows.map(c => c.id);
      if (cowIds.length > 0) {
        where.cowId = { [Op.in]: cowIds };
      } else {
        return paginate(res, [], 0, page, pageSize, '获取传感器数据成功');
      }
    } else if (farmId) {
      const cows = await Cow.findAll({
        where: { farmId },
        attributes: ['id']
      });
      const cowIds = cows.map(c => c.id);
      if (cowIds.length > 0) {
        where.cowId = { [Op.in]: cowIds };
      }
    }

    const { count, rows } = await CowSensorData.findAndCountAll({
      where,
      offset,
      limit,
      order: [['timestamp', 'DESC']],
      include: [
        { association: 'cow', attributes: ['id', 'cowNo', 'name'] },
        { association: 'earTag', attributes: ['id', 'tagNo'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取传感器数据成功');
  } catch (err) {
    error(res, '获取传感器数据失败: ' + err.message, 500);
  }
};

const createSensorData = async (req, res) => {
  try {
    const {
      cowId, earTagId, temperature, activity, activityLevel, ruminationTime,
      eatingTime, lyingTime, standingTime, walkingDistance, heartRate,
      respiratoryRate, timestamp, collectionInterval, signalStrength, isAbnormal
    } = req.body;

    if (!cowId || !earTagId || !timestamp) {
      return error(res, '牛只ID、耳标ID和采集时间为必填项', 400);
    }

    const cow = await Cow.findByPk(cowId);
    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权为其他牧场牛只上报传感器数据', 403);
    }

    const earTag = await EarTag.findByPk(earTagId);
    if (!earTag) {
      return error(res, '耳标不存在', 404);
    }

    if (earTag.cowId && earTag.cowId !== cowId) {
      return error(res, '该耳标已绑定其他牛只', 400);
    }

    let abnormal = isAbnormal;
    if (abnormal === undefined) {
      abnormal = false;
      if (temperature && (temperature < 38.0 || temperature > 39.5)) {
        abnormal = true;
      }
      if (heartRate && (heartRate < 60 || heartRate > 80)) {
        abnormal = true;
      }
      if (respiratoryRate && (respiratoryRate < 12 || respiratoryRate > 36)) {
        abnormal = true;
      }
    }

    const sensorData = await CowSensorData.create({
      cowId,
      earTagId,
      temperature,
      activity,
      activityLevel,
      ruminationTime,
      eatingTime,
      lyingTime,
      standingTime,
      walkingDistance,
      heartRate,
      respiratoryRate,
      timestamp,
      collectionInterval: collectionInterval || 60,
      signalStrength,
      isAbnormal: abnormal
    });

    await earTag.update({ lastSignalAt: new Date() });

    success(res, sensorData, '上报传感器数据成功', 201);
  } catch (err) {
    error(res, '上报传感器数据失败: ' + err.message, 500);
  }
};

const getSensorDataByCow = async (req, res) => {
  try {
    const { cowId } = req.params;
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { startDate, endDate, isAbnormal } = req.query;

    const cow = await Cow.findByPk(cowId);
    if (!cow) {
      return error(res, '牛只不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && cow.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场牛只传感器数据', 403);
    }

    const where = { cowId };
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
      order: [['timestamp', 'DESC']],
      include: [
        { association: 'earTag', attributes: ['id', 'tagNo'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取牛只传感器数据成功');
  } catch (err) {
    error(res, '获取牛只传感器数据失败: ' + err.message, 500);
  }
};

const getSensorDataByTag = async (req, res) => {
  try {
    const { tagId } = req.params;
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { startDate, endDate, isAbnormal } = req.query;

    const earTag = await EarTag.findByPk(tagId);
    if (!earTag) {
      return error(res, '耳标不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && earTag.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场耳标传感器数据', 403);
    }

    const where = { earTagId: tagId };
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
      order: [['timestamp', 'DESC']],
      include: [
        { association: 'cow', attributes: ['id', 'cowNo', 'name'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取耳标传感器数据成功');
  } catch (err) {
    error(res, '获取耳标传感器数据失败: ' + err.message, 500);
  }
};

const getSensorStatistics = async (req, res) => {
  try {
    const { farmId, startDate, endDate } = req.query;

    let targetFarmId = farmId;
    if (req.user.role !== 'admin' && req.user.farmId) {
      targetFarmId = req.user.farmId;
    }

    const where = {};
    if (startDate && endDate) {
      where.timestamp = { [Op.between]: [startDate, endDate] };
    }

    let cowIds = [];
    if (targetFarmId) {
      const cows = await Cow.findAll({
        where: { farmId: targetFarmId },
        attributes: ['id']
      });
      cowIds = cows.map(c => c.id);
      if (cowIds.length > 0) {
        where.cowId = { [Op.in]: cowIds };
      }
    }

    const totalRecords = await CowSensorData.count({ where });
    const abnormalRecords = await CowSensorData.count({
      where: { ...where, isAbnormal: true }
    });

    const stats = await CowSensorData.findOne({
      where,
      attributes: [
        [fn('AVG', col('temperature')), 'avgTemperature'],
        [fn('AVG', col('activity')), 'avgActivity'],
        [fn('AVG', col('ruminationTime')), 'avgRuminationTime'],
        [fn('AVG', col('eatingTime')), 'avgEatingTime'],
        [fn('AVG', col('heartRate')), 'avgHeartRate'],
        [fn('AVG', col('respiratoryRate')), 'avgRespiratoryRate'],
        [fn('MIN', col('temperature')), 'minTemperature'],
        [fn('MAX', col('temperature')), 'maxTemperature']
      ],
      raw: true
    });

    const uniqueCows = await CowSensorData.count({
      where,
      distinct: true,
      col: 'cowId'
    });

    const uniqueTags = await CowSensorData.count({
      where,
      distinct: true,
      col: 'earTagId'
    });

    const statistics = {
      summary: {
        totalRecords,
        abnormalRecords,
        normalRecords: totalRecords - abnormalRecords,
        abnormalRate: totalRecords > 0 ? round((abnormalRecords / totalRecords) * 100, 2) : 0,
        uniqueCows,
        uniqueTags
      },
      averages: {
        temperature: stats?.avgTemperature ? round(parseFloat(stats.avgTemperature), 2) : null,
        activity: stats?.avgActivity ? round(parseFloat(stats.avgActivity), 0) : null,
        ruminationTime: stats?.avgRuminationTime ? round(parseFloat(stats.avgRuminationTime), 0) : null,
        eatingTime: stats?.avgEatingTime ? round(parseFloat(stats.avgEatingTime), 0) : null,
        heartRate: stats?.avgHeartRate ? round(parseFloat(stats.avgHeartRate), 0) : null,
        respiratoryRate: stats?.avgRespiratoryRate ? round(parseFloat(stats.avgRespiratoryRate), 0) : null
      },
      temperatureRange: {
        min: stats?.minTemperature ? round(parseFloat(stats.minTemperature), 2) : null,
        max: stats?.maxTemperature ? round(parseFloat(stats.maxTemperature), 2) : null
      }
    };

    success(res, statistics, '获取传感器数据统计成功');
  } catch (err) {
    error(res, '获取传感器数据统计失败: ' + err.message, 500);
  }
};

module.exports = {
  getSensorData,
  createSensorData,
  getSensorDataByCow,
  getSensorDataByTag,
  getSensorStatistics
};
