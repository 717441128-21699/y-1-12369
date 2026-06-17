const { Op } = require('sequelize');
const { Barn, Cow, Farm, User } = require('../models');
const { success, error, paginate, getPaginationParams, buildWhereClause } = require('../utils');

const getBarns = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { barnNo, name, type, status, farmId } = req.query;

    const filters = { barnNo, name, type, status, farmId };
    const operators = {};

    if (barnNo) {
      operators.barnNo = { [Op.like]: `%${barnNo}%` };
    }
    if (name) {
      operators.name = { [Op.like]: `%${name}%` };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await Barn.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        { association: 'farm', attributes: ['id', 'name'] },
        { association: 'cows', attributes: ['id', 'cowNo', 'name', 'healthStatus'], limit: 5 }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取牛舍列表成功');
  } catch (err) {
    error(res, '获取牛舍列表失败: ' + err.message, 500);
  }
};

const getBarnById = async (req, res) => {
  try {
    const { id } = req.params;

    const barn = await Barn.findByPk(id, {
      include: [
        { association: 'farm', attributes: ['id', 'name'] },
        { association: 'cows', attributes: ['id', 'cowNo', 'name', 'healthStatus', 'status'] }
      ]
    });

    if (!barn) {
      return error(res, '牛舍不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && barn.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场牛舍信息', 403);
    }

    success(res, barn, '获取牛舍信息成功');
  } catch (err) {
    error(res, '获取牛舍信息失败: ' + err.message, 500);
  }
};

const createBarn = async (req, res) => {
  try {
    const {
      barnNo, name, type, capacity, area, managerId, farmId, status
    } = req.body;

    if (!barnNo || !name) {
      return error(res, '牛舍编号和名称为必填项', 400);
    }

    const barnFarmId = farmId || (req.user.role !== 'admin' ? req.user.farmId : null);

    if (!barnFarmId) {
      return error(res, '牧场ID为必填项', 400);
    }

    if (req.user.role !== 'admin' && req.user.farmId && barnFarmId !== req.user.farmId) {
      return error(res, '无权在其他牧场创建牛舍', 403);
    }

    const existingBarn = await Barn.findOne({ where: { barnNo } });
    if (existingBarn) {
      return error(res, '牛舍编号已存在', 400);
    }

    if (managerId) {
      const manager = await User.findByPk(managerId);
      if (!manager) {
        return error(res, '指定的管理员不存在', 400);
      }
    }

    const barnData = {
      barnNo,
      name,
      type: type || 'cow',
      capacity,
      area,
      managerId,
      farmId: barnFarmId,
      currentCount: 0,
      status: status || 1
    };

    const barn = await Barn.create(barnData);

    success(res, barn, '创建牛舍成功', 201);
  } catch (err) {
    error(res, '创建牛舍失败: ' + err.message, 500);
  }
};

const updateBarn = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      barnNo, name, type, capacity, area, managerId, farmId, status
    } = req.body;

    const barn = await Barn.findByPk(id);
    if (!barn) {
      return error(res, '牛舍不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && barn.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场牛舍信息', 403);
    }

    if (barnNo && barnNo !== barn.barnNo) {
      const existingBarn = await Barn.findOne({ where: { barnNo } });
      if (existingBarn) {
        return error(res, '牛舍编号已存在', 400);
      }
    }

    if (managerId) {
      const manager = await User.findByPk(managerId);
      if (!manager) {
        return error(res, '指定的管理员不存在', 400);
      }
    }

    const updateData = {
      barnNo,
      name,
      type,
      capacity,
      area,
      managerId,
      status
    };

    if (farmId && req.user.role === 'admin') {
      updateData.farmId = farmId;
    }

    await barn.update(updateData);

    success(res, barn, '更新牛舍信息成功');
  } catch (err) {
    error(res, '更新牛舍信息失败: ' + err.message, 500);
  }
};

const deleteBarn = async (req, res) => {
  try {
    const { id } = req.params;

    const barn = await Barn.findByPk(id);
    if (!barn) {
      return error(res, '牛舍不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && barn.farmId !== req.user.farmId) {
      return error(res, '无权删除其他牧场牛舍', 403);
    }

    const cowCount = await Cow.count({ where: { barnId: id, status: 'active' } });
    if (cowCount > 0) {
      return error(res, '该牛舍下存在牛只，无法删除', 400);
    }

    await barn.destroy();

    success(res, null, '删除牛舍成功');
  } catch (err) {
    error(res, '删除牛舍失败: ' + err.message, 500);
  }
};

const getBarnCapacity = async (req, res) => {
  try {
    const { id } = req.params;

    const barn = await Barn.findByPk(id);
    if (!barn) {
      return error(res, '牛舍不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && barn.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场牛舍容量信息', 403);
    }

    const currentCount = await Cow.count({
      where: { barnId: id, status: 'active' }
    });

    await barn.update({ currentCount });

    const capacityData = {
      barnId: barn.id,
      barnNo: barn.barnNo,
      name: barn.name,
      capacity: barn.capacity,
      currentCount,
      available: barn.capacity ? barn.capacity - currentCount : null,
      usageRate: barn.capacity ? ((currentCount / barn.capacity) * 100).toFixed(2) : null
    };

    success(res, capacityData, '获取牛舍容量统计成功');
  } catch (err) {
    error(res, '获取牛舍容量统计失败: ' + err.message, 500);
  }
};

module.exports = {
  getBarns,
  getBarnById,
  createBarn,
  updateBarn,
  deleteBarn,
  getBarnCapacity
};
