const { Op } = require('sequelize');
const { EarTag, Cow, CowSensorData } = require('../models');
const { success, error, paginate, getPaginationParams, buildWhereClause } = require('../utils');

const getEarTags = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { tagNo, type, status, farmId, cowId } = req.query;

    const filters = { tagNo, type, status, farmId, cowId };
    const operators = {};

    if (tagNo) {
      operators.tagNo = { [Op.like]: `%${tagNo}%` };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await EarTag.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        { association: 'cow', attributes: ['id', 'cowNo', 'name', 'healthStatus'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取耳标列表成功');
  } catch (err) {
    error(res, '获取耳标列表失败: ' + err.message, 500);
  }
};

const createEarTag = async (req, res) => {
  try {
    const {
      tagNo, type, farmId, status, activationDate, expirationDate,
      firmwareVersion, manufacturer
    } = req.body;

    if (!tagNo) {
      return error(res, '耳标编号为必填项', 400);
    }

    const tagFarmId = farmId || (req.user.role !== 'admin' ? req.user.farmId : null);

    if (!tagFarmId) {
      return error(res, '牧场ID为必填项', 400);
    }

    if (req.user.role !== 'admin' && req.user.farmId && tagFarmId !== req.user.farmId) {
      return error(res, '无权在其他牧场创建耳标', 403);
    }

    const existingTag = await EarTag.findOne({ where: { tagNo } });
    if (existingTag) {
      return error(res, '耳标编号已存在', 400);
    }

    const validTypes = ['rfid', 'nfc', 'ble'];
    if (type && !validTypes.includes(type)) {
      return error(res, '无效的耳标类型', 400);
    }

    const earTagData = {
      tagNo,
      type: type || 'rfid',
      farmId: tagFarmId,
      status: status || 'inactive',
      activationDate,
      expirationDate,
      firmwareVersion,
      manufacturer
    };

    const earTag = await EarTag.create(earTagData);

    success(res, earTag, '创建耳标成功', 201);
  } catch (err) {
    error(res, '创建耳标失败: ' + err.message, 500);
  }
};

const updateEarTag = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      tagNo, type, status, activationDate, expirationDate,
      batteryLevel, firmwareVersion, manufacturer
    } = req.body;

    const earTag = await EarTag.findByPk(id);

    if (!earTag) {
      return error(res, '耳标不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && earTag.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场耳标信息', 403);
    }

    if (tagNo && tagNo !== earTag.tagNo) {
      const existingTag = await EarTag.findOne({ where: { tagNo, id: { [Op.ne]: id } } });
      if (existingTag) {
        return error(res, '耳标编号已存在', 400);
      }
    }

    if (type) {
      const validTypes = ['rfid', 'nfc', 'ble'];
      if (!validTypes.includes(type)) {
        return error(res, '无效的耳标类型', 400);
      }
    }

    if (status) {
      const validStatuses = ['active', 'inactive', 'lost', 'damaged'];
      if (!validStatuses.includes(status)) {
        return error(res, '无效的耳标状态', 400);
      }
    }

    const updateData = {
      tagNo, type, status, activationDate, expirationDate,
      batteryLevel, firmwareVersion, manufacturer
    };

    if (status === 'active' && !earTag.activationDate) {
      updateData.activationDate = new Date();
    }

    await earTag.update(updateData);

    if ((status === 'lost' || status === 'damaged' || status === 'inactive') && earTag.cowId) {
      await Cow.update({ earTagId: null }, { where: { id: earTag.cowId } });
      await earTag.update({ cowId: null });
    }

    const result = await EarTag.findByPk(id, {
      include: [{ association: 'cow', attributes: ['id', 'cowNo', 'name'] }]
    });

    success(res, result, '更新耳标信息成功');
  } catch (err) {
    error(res, '更新耳标信息失败: ' + err.message, 500);
  }
};

const deleteEarTag = async (req, res) => {
  try {
    const { id } = req.params;

    const earTag = await EarTag.findByPk(id);

    if (!earTag) {
      return error(res, '耳标不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && earTag.farmId !== req.user.farmId) {
      return error(res, '无权删除其他牧场耳标', 403);
    }

    if (earTag.cowId) {
      await Cow.update({ earTagId: null }, { where: { id: earTag.cowId } });
    }

    await earTag.destroy();

    success(res, null, '删除耳标成功');
  } catch (err) {
    error(res, '删除耳标失败: ' + err.message, 500);
  }
};

const getEarTagLogs = async (req, res) => {
  try {
    const { id } = req.params;
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { startDate, endDate, isAbnormal } = req.query;

    const earTag = await EarTag.findByPk(id);
    if (!earTag) {
      return error(res, '耳标不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && earTag.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场耳标数据', 403);
    }

    const where = { earTagId: id };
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

    const logs = rows.map(row => ({
      ...row.toJSON(),
      logType: 'sensor_data',
      description: `采集数据 - 体温: ${row.temperature || '-'}℃, 活动量: ${row.activity || '-'}步/时`
    }));

    const statusLogs = [];
    if (earTag.activationDate) {
      statusLogs.push({
        id: `activate-${earTag.id}`,
        logType: 'status_change',
        timestamp: earTag.activationDate,
        description: '耳标激活',
        earTagId: id,
        cowId: earTag.cowId
      });
    }
    if (earTag.lastSignalAt) {
      statusLogs.push({
        id: `signal-${earTag.id}`,
        logType: 'signal',
        timestamp: earTag.lastSignalAt,
        description: '最后信号接收',
        earTagId: id,
        cowId: earTag.cowId,
        batteryLevel: earTag.batteryLevel
      });
    }

    const allLogs = [...statusLogs, ...logs].sort((a, b) =>
      new Date(b.timestamp) - new Date(a.timestamp)
    );

    const paginatedLogs = allLogs.slice(offset, offset + limit);

    paginate(res, paginatedLogs, allLogs.length, page, pageSize, '获取耳标日志成功');
  } catch (err) {
    error(res, '获取耳标日志失败: ' + err.message, 500);
  }
};

const activateEarTag = async (req, res) => {
  try {
    const { id } = req.params;

    const earTag = await EarTag.findByPk(id);

    if (!earTag) {
      return error(res, '耳标不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && earTag.farmId !== req.user.farmId) {
      return error(res, '无权激活其他牧场耳标', 403);
    }

    if (earTag.status === 'lost' || earTag.status === 'damaged') {
      return error(res, '耳标已丢失或损坏，无法激活', 400);
    }

    await earTag.update({
      status: 'active',
      activationDate: new Date(),
      lastSignalAt: new Date()
    });

    const result = await EarTag.findByPk(id, {
      include: [{ association: 'cow', attributes: ['id', 'cowNo', 'name'] }]
    });

    success(res, result, '耳标激活成功');
  } catch (err) {
    error(res, '耳标激活失败: ' + err.message, 500);
  }
};

const deactivateEarTag = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const earTag = await EarTag.findByPk(id);

    if (!earTag) {
      return error(res, '耳标不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && earTag.farmId !== req.user.farmId) {
      return error(res, '无权停用其他牧场耳标', 403);
    }

    const updateData = { status: 'inactive' };

    if (reason === 'lost') {
      updateData.status = 'lost';
    } else if (reason === 'damaged') {
      updateData.status = 'damaged';
    }

    if (earTag.cowId) {
      await Cow.update({ earTagId: null }, { where: { id: earTag.cowId } });
      updateData.cowId = null;
    }

    await earTag.update(updateData);

    success(res, { status: updateData.status }, '耳标已停用');
  } catch (err) {
    error(res, '耳标停用失败: ' + err.message, 500);
  }
};

module.exports = {
  getEarTags,
  createEarTag,
  updateEarTag,
  deleteEarTag,
  getEarTagLogs,
  activateEarTag,
  deactivateEarTag
};
