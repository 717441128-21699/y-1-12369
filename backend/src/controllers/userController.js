const { Op } = require('sequelize');
const { User } = require('../models');
const { success, error, paginate, getPaginationParams, buildWhereClause } = require('../utils');

const getUsers = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { username, realName, role, status, phone, farmId } = req.query;

    const filters = { username, realName, role, status, phone, farmId };
    const operators = {};

    if (username) {
      operators.username = { [Op.like]: `%${username}%` };
    }
    if (realName) {
      operators.realName = { [Op.like]: `%${realName}%` };
    }
    if (phone) {
      operators.phone = { [Op.like]: `%${phone}%` };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['password'] }
    });

    paginate(res, rows, count, page, pageSize, '获取用户列表成功');
  } catch (err) {
    error(res, '获取用户列表失败: ' + err.message, 500);
  }
};

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      return error(res, '用户不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && user.farmId !== req.user.farmId) {
      return error(res, '无权访问其他牧场用户信息', 403);
    }

    success(res, user, '获取用户信息成功');
  } catch (err) {
    error(res, '获取用户信息失败: ' + err.message, 500);
  }
};

const createUser = async (req, res) => {
  try {
    const { username, password, realName, phone, email, role, farmId, companyName, avatar, status } = req.body;

    if (!username || !password || !realName || !role) {
      return error(res, '用户名、密码、真实姓名和角色为必填项', 400);
    }

    const validRoles = ['admin', 'vet', 'farmer', 'processor', 'consumer'];
    if (!validRoles.includes(role)) {
      return error(res, '无效的角色类型', 400);
    }

    if (req.user.role !== 'admin' && role === 'admin') {
      return error(res, '无权创建管理员账号', 403);
    }

    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ username }, { phone }, { email }]
      }
    });

    if (existingUser) {
      if (existingUser.username === username) {
        return error(res, '用户名已存在', 400);
      }
      if (existingUser.phone === phone) {
        return error(res, '手机号已被注册', 400);
      }
      if (existingUser.email === email) {
        return error(res, '邮箱已被注册', 400);
      }
    }

    const userData = {
      username,
      password,
      realName,
      phone,
      email,
      role,
      avatar,
      status: status !== undefined ? status : 1
    };

    if (['admin', 'vet', 'farmer'].includes(role)) {
      userData.farmId = farmId || (req.user.role !== 'admin' ? req.user.farmId : null);
    }
    if (role === 'processor') {
      userData.companyName = companyName;
    }

    const user = await User.create(userData);

    const userResponse = user.toJSON();
    delete userResponse.password;

    success(res, userResponse, '创建用户成功', 201);
  } catch (err) {
    error(res, '创建用户失败: ' + err.message, 500);
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { realName, phone, email, role, farmId, companyName, avatar, status, password } = req.body;

    const user = await User.findByPk(id);

    if (!user) {
      return error(res, '用户不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && user.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场用户信息', 403);
    }

    if (role && req.user.role !== 'admin' && role === 'admin') {
      return error(res, '无权将用户角色改为管理员', 403);
    }

    if (role) {
      const validRoles = ['admin', 'vet', 'farmer', 'processor', 'consumer'];
      if (!validRoles.includes(role)) {
        return error(res, '无效的角色类型', 400);
      }
    }

    if (phone || email) {
      const where = { id: { [Op.ne]: id } };
      if (phone) where.phone = phone;
      if (email) where.email = email;

      const existingUser = await User.findOne({ where });
      if (existingUser) {
        if (existingUser.phone === phone) {
          return error(res, '手机号已被使用', 400);
        }
        if (existingUser.email === email) {
          return error(res, '邮箱已被使用', 400);
        }
      }
    }

    const updateData = { realName, phone, email, role, avatar, status };

    if (password) {
      updateData.password = password;
    }

    if (role && ['admin', 'vet', 'farmer'].includes(role)) {
      updateData.farmId = farmId || user.farmId;
    }
    if (role === 'processor') {
      updateData.companyName = companyName || user.companyName;
    }

    await user.update(updateData);

    const userResponse = user.toJSON();
    delete userResponse.password;

    success(res, userResponse, '更新用户成功');
  } catch (err) {
    error(res, '更新用户失败: ' + err.message, 500);
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);

    if (!user) {
      return error(res, '用户不存在', 404);
    }

    if (req.user.id === parseInt(id)) {
      return error(res, '不能删除自己的账号', 400);
    }

    if (req.user.role !== 'admin' && req.user.farmId && user.farmId !== req.user.farmId) {
      return error(res, '无权删除其他牧场用户', 403);
    }

    if (user.role === 'admin' && req.user.role !== 'admin') {
      return error(res, '无权删除管理员账号', 403);
    }

    await user.destroy();

    success(res, null, '删除用户成功');
  } catch (err) {
    error(res, '删除用户失败: ' + err.message, 500);
  }
};

const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (status === undefined || ![0, 1].includes(status)) {
      return error(res, '状态值无效，必须为0或1', 400);
    }

    const user = await User.findByPk(id);

    if (!user) {
      return error(res, '用户不存在', 404);
    }

    if (req.user.id === parseInt(id)) {
      return error(res, '不能禁用自己的账号', 400);
    }

    if (req.user.role !== 'admin' && req.user.farmId && user.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场用户状态', 403);
    }

    if (user.role === 'admin' && req.user.role !== 'admin') {
      return error(res, '无权修改管理员账号状态', 403);
    }

    await user.update({ status });

    const userResponse = user.toJSON();
    delete userResponse.password;

    success(res, userResponse, status === 1 ? '用户已启用' : '用户已禁用');
  } catch (err) {
    error(res, '更新用户状态失败: ' + err.message, 500);
  }
};

const getUsersByRole = async (req, res) => {
  try {
    const { role } = req.params;

    const validRoles = ['admin', 'vet', 'farmer', 'processor', 'consumer'];
    if (!validRoles.includes(role)) {
      return error(res, '无效的角色类型', 400);
    }

    const where = { role };
    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const users = await User.findAll({
      where,
      order: [['createdAt', 'DESC']],
      attributes: { exclude: ['password'] }
    });

    success(res, users, '获取用户列表成功');
  } catch (err) {
    error(res, '获取用户列表失败: ' + err.message, 500);
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updateUserStatus,
  getUsersByRole
};
