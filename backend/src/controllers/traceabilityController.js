const { Op } = require('sequelize');
const fs = require('fs');
const path = require('path');
const {
  Traceability,
  MilkBatch,
  Farm,
  User
} = require('../models');
const TraceabilityService = require('../services/TraceabilityService');
const {
  success,
  error,
  paginate,
  getPaginationParams,
  buildWhereClause,
  parseJSON,
  formatDate
} = require('../utils');

const generateTraceability = async (req, res) => {
  try {
    const { batchId } = req.body;

    if (!batchId) {
      return error(res, '批次ID为必填项', 400);
    }

    const batch = await MilkBatch.findByPk(batchId);
    if (!batch) {
      return error(res, '批次不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && batch.farmId !== req.user.farmId) {
      return error(res, '无权为其他牧场的批次生成溯源码', 403);
    }

    const traceability = await TraceabilityService.generateTraceability(batchId);

    success(res, traceability, '生成溯源码成功', 201);
  } catch (err) {
    error(res, '生成溯源码失败: ' + err.message, 500);
  }
};

const generateBatchTraceability = async (req, res) => {
  try {
    const { farmId, startDate, endDate } = req.body;

    if (!farmId || !startDate || !endDate) {
      return error(res, '牧场ID、开始日期和结束日期为必填项', 400);
    }

    if (req.user.role !== 'admin' && req.user.farmId && parseInt(farmId) !== req.user.farmId) {
      return error(res, '无权为其他牧场批量生成溯源码', 403);
    }

    const results = await TraceabilityService.batchGenerate(
      parseInt(farmId),
      new Date(startDate),
      new Date(endDate)
    );

    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    success(res, {
      results,
      successCount,
      failCount,
      total: results.length
    }, `批量生成完成：成功${successCount}个，失败${failCount}个`);
  } catch (err) {
    error(res, '批量生成溯源码失败: ' + err.message, 500);
  }
};

const getTraceabilityList = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { traceCode, batchNo, farmId, productType, status, startDate, endDate } = req.query;

    const filters = { productType, status, farmId };
    const operators = {};

    if (traceCode) {
      operators.traceCode = { [Op.like]: `%${traceCode}%` };
    }

    if (batchNo) {
      operators.batchNo = { [Op.like]: `%${batchNo}%` };
    }

    if (startDate && endDate) {
      operators.productionDate = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await Traceability.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name']
        },
        {
          model: MilkBatch,
          as: 'batch',
          attributes: ['id', 'batchNo', 'qualityGrade', 'status']
        },
        {
          model: User,
          as: 'processor',
          attributes: ['id', 'realName', 'companyName']
        }
      ]
    });

    const list = rows.map(row => {
      const data = row.toJSON();
      data.milkQuality = parseJSON(data.milkQuality);
      return data;
    });

    paginate(res, list, count, page, pageSize, '获取溯源码列表成功');
  } catch (err) {
    error(res, '获取溯源码列表失败: ' + err.message, 500);
  }
};

const queryTraceability = async (req, res) => {
  try {
    const { traceCode } = req.params;

    if (!traceCode) {
      return error(res, '溯源码为必填项', 400);
    }

    const queryInfo = {
      ip: req.ip || req.connection.remoteAddress
    };

    const data = await TraceabilityService.queryTraceability(traceCode, queryInfo);

    success(res, data, '查询成功');
  } catch (err) {
    error(res, err.message, 404);
  }
};

const getConsumerTraceInfo = async (req, res) => {
  try {
    const { traceCode } = req.params;

    if (!traceCode) {
      return error(res, '溯源码为必填项', 400);
    }

    const data = await TraceabilityService.getConsumerTraceInfo(traceCode);

    success(res, data, '获取溯源信息成功');
  } catch (err) {
    error(res, err.message, 404);
  }
};

const getTraceabilityDetail = async (req, res) => {
  try {
    const { id } = req.params;

    const traceability = await Traceability.findByPk(id, {
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name', 'address', 'phone']
        },
        {
          model: MilkBatch,
          as: 'batch',
          attributes: ['id', 'batchNo', 'qualityGrade', 'totalWeight', 'status']
        },
        {
          model: User,
          as: 'processor',
          attributes: ['id', 'realName', 'companyName', 'phone']
        }
      ]
    });

    if (!traceability) {
      return error(res, '溯源记录不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && traceability.farmId !== req.user.farmId) {
      return error(res, '无权查看其他牧场的溯源信息', 403);
    }

    const data = traceability.toJSON();
    data.cowIds = parseJSON(data.cowIds);
    data.milkQuality = parseJSON(data.milkQuality);
    data.feedInfo = parseJSON(data.feedInfo);
    data.medicationInfo = parseJSON(data.medicationInfo);
    data.healthInfo = parseJSON(data.healthInfo);
    data.environmentInfo = parseJSON(data.environmentInfo);
    data.transportInfo = parseJSON(data.transportInfo);
    data.processingInfo = parseJSON(data.processingInfo);
    data.inspectionInfo = parseJSON(data.inspectionInfo);
    data.certificationInfo = parseJSON(data.certificationInfo);
    data.fullChain = parseJSON(data.fullChain);

    success(res, data, '获取溯源详情成功');
  } catch (err) {
    error(res, '获取溯源详情失败: ' + err.message, 500);
  }
};

const downloadQRCode = async (req, res) => {
  try {
    const { id } = req.params;

    const traceability = await Traceability.findByPk(id);

    if (!traceability) {
      return error(res, '溯源记录不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && traceability.farmId !== req.user.farmId) {
      return error(res, '无权下载其他牧场的溯源二维码', 403);
    }

    const qrcodePath = traceability.qrcodeImage;
    if (!qrcodePath) {
      return error(res, '二维码图片不存在', 404);
    }

    const fullPath = path.join(process.cwd(), qrcodePath);
    
    if (!fs.existsSync(fullPath)) {
      return error(res, '二维码图片文件不存在', 404);
    }

    const filename = `溯源码_${traceability.traceCode}.png`;
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    const fileStream = fs.createReadStream(fullPath);
    fileStream.pipe(res);
  } catch (err) {
    error(res, '下载二维码失败: ' + err.message, 500);
  }
};

const getTraceStatistics = async (req, res) => {
  try {
    const { farmId, startDate, endDate } = req.query;

    const where = {};

    if (farmId) {
      where.farmId = farmId;
    }

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    if (startDate && endDate) {
      where.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const totalCount = await Traceability.count({ where });

    const statusWhere = { ...where };
    const activeCount = await Traceability.count({ where: { ...statusWhere, status: 'active' } });
    const recalledCount = await Traceability.count({ where: { ...statusWhere, status: 'recalled' } });
    const expiredCount = await Traceability.count({ where: { ...statusWhere, status: 'expired' } });
    const frozenCount = await Traceability.count({ where: { ...statusWhere, status: 'frozen' } });

    const traceabilities = await Traceability.findAll({
      where,
      attributes: ['queryCount', 'lastQueryAt']
    });

    const totalQueryCount = traceabilities.reduce((sum, t) => sum + (t.queryCount || 0), 0);
    const recentlyQueried = traceabilities.filter(t => {
      if (!t.lastQueryAt) return false;
      const daysDiff = (new Date() - new Date(t.lastQueryAt)) / (1000 * 60 * 60 * 24);
      return daysDiff <= 7;
    }).length;

    const farmStats = [];
    if (req.user.role === 'admin') {
      const farms = await Farm.findAll({
        attributes: ['id', 'name'],
        include: [{
          model: Traceability,
          as: 'traceabilityRecords',
          attributes: ['id', 'queryCount']
        }]
      });

      for (const farm of farms) {
        const records = farm.traceabilityRecords || [];
        farmStats.push({
          farmId: farm.id,
          farmName: farm.name,
          traceCount: records.length,
          totalQueries: records.reduce((sum, r) => sum + (r.queryCount || 0), 0)
        });
      }
    }

    success(res, {
      overview: {
        totalCount,
        activeCount,
        recalledCount,
        expiredCount,
        frozenCount,
        totalQueryCount,
        recentlyQueried
      },
      farmStats: req.user.role === 'admin' ? farmStats : undefined
    }, '获取溯源统计成功');
  } catch (err) {
    error(res, '获取溯源统计失败: ' + err.message, 500);
  }
};

const recallProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return error(res, '召回原因为必填项', 400);
    }

    const traceability = await Traceability.findByPk(id);

    if (!traceability) {
      return error(res, '溯源记录不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && traceability.farmId !== req.user.farmId) {
      return error(res, '无权召回其他牧场的产品', 403);
    }

    if (traceability.status === 'recalled') {
      return error(res, '该产品已被召回', 400);
    }

    await traceability.update({
      status: 'recalled',
      recallReason: reason,
      recalledAt: new Date()
    });

    success(res, traceability, '产品召回成功');
  } catch (err) {
    error(res, '产品召回失败: ' + err.message, 500);
  }
};

const updateTraceabilityStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remark } = req.body;

    const validStatuses = ['active', 'expired', 'recalled', 'frozen'];

    if (!status || !validStatuses.includes(status)) {
      return error(res, '无效的状态值', 400);
    }

    const traceability = await Traceability.findByPk(id);

    if (!traceability) {
      return error(res, '溯源记录不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && traceability.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场的溯源状态', 403);
    }

    const updateData = {
      status,
      remark
    };

    if (status === 'recalled') {
      updateData.recalledAt = new Date();
    }

    await traceability.update(updateData);

    success(res, traceability, '更新溯源状态成功');
  } catch (err) {
    error(res, '更新溯源状态失败: ' + err.message, 500);
  }
};

module.exports = {
  generateTraceability,
  generateBatchTraceability,
  getTraceabilityList,
  queryTraceability,
  getConsumerTraceInfo,
  getTraceabilityDetail,
  downloadQRCode,
  getTraceStatistics,
  recallProduct,
  updateTraceabilityStatus
};
