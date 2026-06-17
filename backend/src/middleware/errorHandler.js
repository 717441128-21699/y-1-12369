const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  let statusCode = err.statusCode || 500;
  let message = err.message || '服务器内部错误';
  let errors = err.errors || null;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = '数据验证失败';
    errors = Object.values(err.errors).map(e => e.message);
  }

  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = '无效的认证令牌';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = '认证令牌已过期';
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 400;
    message = '数据已存在';
    errors = err.errors.map(e => e.message);
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    message = '关联数据不存在或无法删除';
  }

  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 400;
    message = '数据已存在，请勿重复提交';
  }

  if (process.env.NODE_ENV === 'development') {
    return res.status(statusCode).json({
      code: statusCode,
      message,
      errors,
      stack: err.stack,
      data: null
    });
  }

  res.status(statusCode).json({
    code: statusCode,
    message,
    errors,
    data: null
  });
};

const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    code: 404,
    message: '请求的资源不存在',
    data: null
  });
};

module.exports = {
  errorHandler,
  notFoundHandler
};
