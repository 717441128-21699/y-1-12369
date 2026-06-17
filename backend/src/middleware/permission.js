const { ROLE_PERMISSIONS } = require('../config/roles');

const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        code: 401,
        message: '请先登录',
        data: null
      });
    }

    const userPermissions = ROLE_PERMISSIONS[req.user.role] || [];
    
    if (!userPermissions.includes(permission)) {
      return res.status(403).json({
        code: 403,
        message: '权限不足，无法执行此操作',
        data: null
      });
    }

    next();
  };
};

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        code: 401,
        message: '请先登录',
        data: null
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        code: 403,
        message: '角色权限不足',
        data: null
      });
    }

    next();
  };
};

const requireFarmPermission = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      code: 401,
      message: '请先登录',
      data: null
    });
  }

  if (req.user.role === 'admin') {
    return next();
  }

  const farmId = req.params.farmId || req.body.farmId || req.query.farmId;
  
  if (farmId && req.user.farmId && parseInt(farmId) === parseInt(req.user.farmId)) {
    return next();
  }

  return res.status(403).json({
    code: 403,
    message: '无权访问其他牧场数据',
    data: null
  });
};

module.exports = {
  requirePermission,
  requireRole,
  requireFarmPermission
};
