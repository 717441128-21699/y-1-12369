const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { User } = require('../models');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { success, error } = require('../utils/response');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

const register = async (req, res) => {
  try {
    const { username, password, realName, phone, email, role, farmId, companyName } = req.body;

    if (!username || !password || !realName || !role) {
      return error(res, '用户名、密码、真实姓名和角色为必填项', 400);
    }

    const validRoles = ['admin', 'vet', 'farmer', 'processor', 'consumer'];
    if (!validRoles.includes(role)) {
      return error(res, '无效的角色类型', 400);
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

    const user = await User.create({
      username,
      password,
      realName,
      phone,
      email,
      role,
      farmId,
      companyName,
      status: 1
    });

    const userData = user.toJSON();
    delete userData.password;

    success(res, userData, '注册成功', 201);
  } catch (err) {
    error(res, '注册失败: ' + err.message, 500);
  }
};

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return error(res, '用户名和密码为必填项', 400);
    }

    const user = await User.findOne({
      where: { username }
    });

    if (!user) {
      return error(res, '用户名或密码错误', 401);
    }

    if (user.status !== 1) {
      return error(res, '账号已被禁用，请联系管理员', 403);
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return error(res, '用户名或密码错误', 401);
    }

    user.lastLoginAt = new Date();
    user.lastLoginIp = req.ip || req.connection.remoteAddress;
    await user.save();

    const token = generateToken(user);

    const userData = user.toJSON();
    delete userData.password;

    success(res, {
      token,
      user: userData
    }, '登录成功');
  } catch (err) {
    error(res, '登录失败: ' + err.message, 500);
  }
};

const getCurrentUser = async (req, res) => {
  try {
    const user = req.user.toJSON();
    delete user.password;
    success(res, user, '获取用户信息成功');
  } catch (err) {
    error(res, '获取用户信息失败: ' + err.message, 500);
  }
};

const logout = async (req, res) => {
  try {
    success(res, null, '退出登录成功');
  } catch (err) {
    error(res, '退出登录失败: ' + err.message, 500);
  }
};

module.exports = {
  register,
  login,
  getCurrentUser,
  logout
};
