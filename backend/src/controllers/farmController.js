const { Op } = require('sequelize');
const { Farm, Barn, Cow, User } = require('../models');
const { success, error, paginate, getPaginationParams, buildWhereClause } = require('../utils');

const getFarms = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { name, province, city, status, certified } = req.query;

    const filters = { name, province, city, status, certified };
    const operators = {};

    if (name) {
      operators.name = { [Op.like]: `%${name}%` };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.id = req.user.farmId;
    }

    const { count, rows } = await Farm.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']]
    });

    paginate(res, rows, count, page, pageSize, '获取牧场列表成功');
  } catch (err) {
    error(res, '获取牧场列表失败: ' + err.message, 500);
  }
};

const getFarmById = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'admin' && req.user.farmId && parseInt(id) !== req.user.farmId) {
      return error(res, '无权访问其他牧场信息', 403);
    }

    const farm = await Farm.findByPk(id, {
      include: [
        { association: 'barns', attributes: ['id', 'barnNo', 'name', 'type', 'capacity', 'currentCount'] },
        { association: 'users', attributes: ['id', 'username', 'realName', 'role', 'status'] }
      ]
    });

    if (!farm) {
      return error(res, '牧场不存在', 404);
    }

    success(res, farm, '获取牧场信息成功');
  } catch (err) {
    error(res, '获取牧场信息失败: ' + err.message, 500);
  }
};

const createFarm = async (req, res) => {
  try {
    const {
      name, address, province, city, district, latitude, longitude,
      phone, contactPerson, scale, certified, certificationNo, status
    } = req.body;

    if (!name || !address) {
      return error(res, '牧场名称和地址为必填项', 400);
    }

    const existingFarm = await Farm.findOne({ where: { name } });
    if (existingFarm) {
      return error(res, '牧场名称已存在', 400);
    }

    const farmData = {
      name,
      address,
      province,
      city,
      district,
      latitude,
      longitude,
      phone,
      contactPerson,
      scale,
      certified: certified || false,
      certificationNo,
      status: status || 1
    };

    const farm = await Farm.create(farmData);

    success(res, farm, '创建牧场成功', 201);
  } catch (err) {
    error(res, '创建牧场失败: ' + err.message, 500);
  }
};

const updateFarm = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, address, province, city, district, latitude, longitude,
      phone, contactPerson, scale, certified, certificationNo, status
    } = req.body;

    if (req.user.role !== 'admin' && req.user.farmId && parseInt(id) !== req.user.farmId) {
      return error(res, '无权修改其他牧场信息', 403);
    }

    const farm = await Farm.findByPk(id);
    if (!farm) {
      return error(res, '牧场不存在', 404);
    }

    if (name && name !== farm.name) {
      const existingFarm = await Farm.findOne({ where: { name } });
      if (existingFarm) {
        return error(res, '牧场名称已存在', 400);
      }
    }

    const updateData = {
      name,
      address,
      province,
      city,
      district,
      latitude,
      longitude,
      phone,
      contactPerson,
      scale,
      certified,
      certificationNo,
      status
    };

    await farm.update(updateData);

    success(res, farm, '更新牧场信息成功');
  } catch (err) {
    error(res, '更新牧场信息失败: ' + err.message, 500);
  }
};

const deleteFarm = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'admin') {
      return error(res, '只有管理员可以删除牧场', 403);
    }

    const farm = await Farm.findByPk(id);
    if (!farm) {
      return error(res, '牧场不存在', 404);
    }

    const barnCount = await Barn.count({ where: { farmId: id } });
    if (barnCount > 0) {
      return error(res, '该牧场下存在牛舍，无法删除', 400);
    }

    const cowCount = await Cow.count({ where: { farmId: id } });
    if (cowCount > 0) {
      return error(res, '该牧场下存在牛只，无法删除', 400);
    }

    const userCount = await User.count({ where: { farmId: id } });
    if (userCount > 0) {
      return error(res, '该牧场下存在用户，无法删除', 400);
    }

    await farm.destroy();

    success(res, null, '删除牧场成功');
  } catch (err) {
    error(res, '删除牧场失败: ' + err.message, 500);
  }
};

const getFarmStatistics = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'admin' && req.user.farmId && parseInt(id) !== req.user.farmId) {
      return error(res, '无权访问其他牧场统计数据', 403);
    }

    const farm = await Farm.findByPk(id);
    if (!farm) {
      return error(res, '牧场不存在', 404);
    }

    const barnCount = await Barn.count({ where: { farmId: id, status: 1 } });
    const cowCount = await Cow.count({ where: { farmId: id, status: 'active' } });
    const userCount = await User.count({ where: { farmId: id, status: 1 } });

    const barns = await Barn.findAll({
      where: { farmId: id, status: 1 },
      attributes: ['id', 'barnNo', 'name', 'type', 'capacity', 'currentCount']
    });

    const cowsByHealth = await Cow.count({
      where: { farmId: id, status: 'active' },
      group: ['healthStatus']
    });

    const healthStatistics = {};
    cowsByHealth.forEach(item => {
      healthStatistics[item.healthStatus] = item.count;
    });

    const statistics = {
      farmInfo: {
        id: farm.id,
        name: farm.name,
        address: farm.address,
        scale: farm.scale
      },
      summary: {
        barnCount,
        cowCount,
        userCount
      },
      barns,
      healthStatistics: {
        healthy: healthStatistics.healthy || 0,
        sick: healthStatistics.sick || 0,
        quarantine: healthStatistics.quarantine || 0
      }
    };

    success(res, statistics, '获取牧场统计数据成功');
  } catch (err) {
    error(res, '获取牧场统计数据失败: ' + err.message, 500);
  }
};

module.exports = {
  getFarms,
  getFarmById,
  createFarm,
  updateFarm,
  deleteFarm,
  getFarmStatistics
};
