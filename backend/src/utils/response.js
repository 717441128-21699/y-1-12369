const success = (res, data = null, message = '操作成功', code = 200) => {
  res.status(code).json({
    code,
    message,
    data
  });
};

const error = (res, message = '操作失败', code = 400, errors = null) => {
  res.status(code).json({
    code,
    message,
    errors,
    data: null
  });
};

const paginate = (res, list, total, page = 1, pageSize = 10, message = '查询成功') => {
  res.status(200).json({
    code: 200,
    message,
    data: {
      list,
      total,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(total / pageSize)
    }
  });
};

module.exports = {
  success,
  error,
  paginate
};
