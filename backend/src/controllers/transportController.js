const { Op } = require('sequelize');
const PDFDocument = require('pdfkit');
const {
  TransportVehicle,
  MilkRequirement,
  TransportOrder,
  MilkBatch,
  Farm,
  User
} = require('../models');
const AllocationService = require('../services/AllocationService');
const MessageService = require('../services/MessageService');
const {
  success,
  error,
  paginate,
  getPaginationParams,
  buildWhereClause,
  generateRequirementNo,
  parseJSON,
  formatDate
} = require('../utils');

const getVehicles = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { plateNo, vehicleType, status, isOwned, farmId } = req.query;

    const filters = { vehicleType, status, isOwned, farmId };
    const operators = {};

    if (plateNo) {
      operators.plateNo = { [Op.like]: `%${plateNo}%` };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await TransportVehicle.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name']
        }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取车辆列表成功');
  } catch (err) {
    error(res, '获取车辆列表失败: ' + err.message, 500);
  }
};

const createVehicle = async (req, res) => {
  try {
    const {
      plateNo,
      vehicleType,
      capacity,
      unit,
      owner,
      driverName,
      driverPhone,
      driverLicense,
      temperatureRange,
      hasGps,
      hasTemperatureMonitor,
      inspectionDate,
      insuranceDate,
      mileage,
      farmId,
      isOwned,
      remark
    } = req.body;

    if (!plateNo) {
      return error(res, '车牌号为必填项', 400);
    }

    if (!vehicleType) {
      return error(res, '车辆类型为必填项', 400);
    }

    if (!capacity) {
      return error(res, '容量为必填项', 400);
    }

    const existingVehicle = await TransportVehicle.findOne({
      where: { plateNo }
    });

    if (existingVehicle) {
      return error(res, '该车牌号已存在', 400);
    }

    const vehicleData = {
      plateNo,
      vehicleType,
      capacity,
      unit: unit || 'ton',
      owner,
      driverName,
      driverPhone,
      driverLicense,
      temperatureRange,
      hasGps: hasGps !== undefined ? hasGps : true,
      hasTemperatureMonitor: hasTemperatureMonitor !== undefined ? hasTemperatureMonitor : true,
      inspectionDate,
      insuranceDate,
      mileage,
      isOwned: isOwned !== undefined ? isOwned : true,
      remark
    };

    if (req.user.role !== 'admin' && req.user.farmId) {
      vehicleData.farmId = req.user.farmId;
    } else {
      vehicleData.farmId = farmId;
    }

    const vehicle = await TransportVehicle.create(vehicleData);

    success(res, vehicle, '创建车辆成功', 201);
  } catch (err) {
    error(res, '创建车辆失败: ' + err.message, 500);
  }
};

const updateVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      plateNo,
      vehicleType,
      capacity,
      unit,
      owner,
      driverName,
      driverPhone,
      driverLicense,
      temperatureRange,
      hasGps,
      hasTemperatureMonitor,
      status,
      inspectionDate,
      insuranceDate,
      mileage,
      farmId,
      isOwned,
      remark
    } = req.body;

    const vehicle = await TransportVehicle.findByPk(id);

    if (!vehicle) {
      return error(res, '车辆不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && vehicle.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场车辆信息', 403);
    }

    if (plateNo && plateNo !== vehicle.plateNo) {
      const existingVehicle = await TransportVehicle.findOne({
        where: { plateNo, id: { [Op.ne]: id } }
      });

      if (existingVehicle) {
        return error(res, '该车牌号已存在', 400);
      }
    }

    const updateData = {
      plateNo,
      vehicleType,
      capacity,
      unit,
      owner,
      driverName,
      driverPhone,
      driverLicense,
      temperatureRange,
      hasGps,
      hasTemperatureMonitor,
      status,
      inspectionDate,
      insuranceDate,
      mileage,
      isOwned,
      remark
    };

    if (req.user.role === 'admin') {
      updateData.farmId = farmId;
    }

    await vehicle.update(updateData);

    success(res, vehicle, '更新车辆成功');
  } catch (err) {
    error(res, '更新车辆失败: ' + err.message, 500);
  }
};

const deleteVehicle = async (req, res) => {
  try {
    const { id } = req.params;

    const vehicle = await TransportVehicle.findByPk(id);

    if (!vehicle) {
      return error(res, '车辆不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && vehicle.farmId !== req.user.farmId) {
      return error(res, '无权删除其他牧场车辆', 403);
    }

    const activeOrders = await TransportOrder.count({
      where: {
        vehicleId: id,
        status: { [Op.in]: ['allocated', 'loading', 'departed', 'in_transit', 'arrived', 'unloaded'] }
      }
    });

    if (activeOrders > 0) {
      return error(res, '该车辆存在未完成的运输任务，无法删除', 400);
    }

    await vehicle.destroy();

    success(res, null, '删除车辆成功');
  } catch (err) {
    error(res, '删除车辆失败: ' + err.message, 500);
  }
};

const getRequirements = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { requirementNo, status, processorId, priority, startDate, endDate } = req.query;

    const filters = { status, processorId, priority };
    const operators = {};

    if (requirementNo) {
      operators.requirementNo = { [Op.like]: `%${requirementNo}%` };
    }

    if (startDate && endDate) {
      operators.requiredDeliveryDate = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role === 'processor') {
      where.processorId = req.user.id;
    }

    const { count, rows } = await MilkRequirement.findAndCountAll({
      where,
      offset,
      limit,
      order: [['priority', 'DESC'], ['requiredDeliveryDate', 'ASC']],
      include: [
        {
          model: User,
          as: 'processor',
          attributes: ['id', 'realName', 'companyName', 'phone']
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'realName']
        }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取需求列表成功');
  } catch (err) {
    error(res, '获取需求列表失败: ' + err.message, 500);
  }
};

const createRequirement = async (req, res) => {
  try {
    const {
      requiredWeight,
      minWeight,
      maxWeight,
      qualityRequirement,
      minFat,
      minProtein,
      maxSomaticCell,
      maxBacteria,
      requiredDeliveryDate,
      earliestDeliveryDate,
      latestDeliveryDate,
      preferredFarmIds,
      excludedFarmIds,
      maxDistance,
      preferredVehicleType,
      temperatureRequirement,
      priority,
      specialInstructions,
      pricePerKg,
      remark
    } = req.body;

    if (!requiredWeight) {
      return error(res, '需求重量为必填项', 400);
    }

    if (!requiredDeliveryDate) {
      return error(res, '要求送达日期为必填项', 400);
    }

    const processorId = req.user.role === 'processor' ? req.user.id : req.body.processorId;

    if (!processorId) {
      return error(res, '加工厂ID为必填项', 400);
    }

    const requirementData = {
      requirementNo: generateRequirementNo(),
      processorId,
      requiredWeight,
      minWeight,
      maxWeight,
      qualityRequirement: qualityRequirement || 'any',
      minFat,
      minProtein,
      maxSomaticCell,
      maxBacteria,
      requiredDeliveryDate: new Date(requiredDeliveryDate),
      earliestDeliveryDate: earliestDeliveryDate ? new Date(earliestDeliveryDate) : null,
      latestDeliveryDate: latestDeliveryDate ? new Date(latestDeliveryDate) : null,
      preferredFarmIds: preferredFarmIds ? JSON.stringify(preferredFarmIds) : null,
      excludedFarmIds: excludedFarmIds ? JSON.stringify(excludedFarmIds) : null,
      maxDistance,
      preferredVehicleType,
      temperatureRequirement,
      priority: priority || 5,
      specialInstructions,
      pricePerKg,
      totalAmount: pricePerKg && requiredWeight ? pricePerKg * requiredWeight : null,
      createdBy: req.user.id,
      status: 'pending',
      remark
    };

    const requirement = await MilkRequirement.create(requirementData);

    success(res, requirement, '创建需求成功', 201);
  } catch (err) {
    error(res, '创建需求失败: ' + err.message, 500);
  }
};

const updateRequirement = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      requiredWeight,
      minWeight,
      maxWeight,
      qualityRequirement,
      minFat,
      minProtein,
      maxSomaticCell,
      maxBacteria,
      requiredDeliveryDate,
      earliestDeliveryDate,
      latestDeliveryDate,
      preferredFarmIds,
      excludedFarmIds,
      maxDistance,
      preferredVehicleType,
      temperatureRequirement,
      priority,
      specialInstructions,
      status,
      pricePerKg,
      remark
    } = req.body;

    const requirement = await MilkRequirement.findByPk(id);

    if (!requirement) {
      return error(res, '需求单不存在', 404);
    }

    if (req.user.role === 'processor' && requirement.processorId !== req.user.id) {
      return error(res, '无权修改其他加工厂的需求单', 403);
    }

    if (requirement.status === 'completed' || requirement.status === 'cancelled') {
      return error(res, '已完成或已取消的需求单无法修改', 400);
    }

    if (status && !['pending', 'processing', 'allocated', 'partial_allocated', 'completed', 'cancelled', 'expired'].includes(status)) {
      return error(res, '无效的状态值', 400);
    }

    const updateData = {
      requiredWeight,
      minWeight,
      maxWeight,
      qualityRequirement,
      minFat,
      minProtein,
      maxSomaticCell,
      maxBacteria,
      requiredDeliveryDate: requiredDeliveryDate ? new Date(requiredDeliveryDate) : undefined,
      earliestDeliveryDate: earliestDeliveryDate ? new Date(earliestDeliveryDate) : undefined,
      latestDeliveryDate: latestDeliveryDate ? new Date(latestDeliveryDate) : undefined,
      preferredFarmIds: preferredFarmIds ? JSON.stringify(preferredFarmIds) : undefined,
      excludedFarmIds: excludedFarmIds ? JSON.stringify(excludedFarmIds) : undefined,
      maxDistance,
      preferredVehicleType,
      temperatureRequirement,
      priority,
      specialInstructions,
      status,
      pricePerKg,
      totalAmount: pricePerKg && requiredWeight ? pricePerKg * requiredWeight : requirement.totalAmount,
      remark
    };

    await requirement.update(updateData);

    success(res, requirement, '更新需求成功');
  } catch (err) {
    error(res, '更新需求失败: ' + err.message, 500);
  }
};

const allocateTransport = async (req, res) => {
  try {
    const { requirementId } = req.params;

    const requirement = await MilkRequirement.findByPk(requirementId);

    if (!requirement) {
      return error(res, '需求单不存在', 404);
    }

    if (req.user.role === 'processor' && requirement.processorId !== req.user.id) {
      return error(res, '无权为其他加工厂的需求单执行分配', 403);
    }

    const result = await AllocationService.allocateTransport(requirementId);

    if (result.success && result.orders.length > 0) {
      for (const order of result.orders) {
        await MessageService.sendTransportMessage(order, 'created');
      }
    }

    success(res, result, result.message);
  } catch (err) {
    error(res, '执行智能分配失败: ' + err.message, 500);
  }
};

const getTransportOrders = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { orderNo, status, processorId, farmId, vehicleId, requirementId, startDate, endDate } = req.query;

    const filters = { status, processorId, farmId, vehicleId, requirementId };
    const operators = {};

    if (orderNo) {
      operators.orderNo = { [Op.like]: `%${orderNo}%` };
    }

    if (startDate && endDate) {
      operators.requiredDeliveryDate = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role === 'processor') {
      where.processorId = req.user.id;
    }

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await TransportOrder.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          as: 'processor',
          attributes: ['id', 'realName', 'companyName']
        },
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name']
        },
        {
          model: MilkBatch,
          as: 'batch',
          attributes: ['id', 'batchNo', 'qualityGrade']
        },
        {
          model: TransportVehicle,
          as: 'vehicle',
          attributes: ['id', 'plateNo', 'driverName', 'driverPhone']
        },
        {
          model: MilkRequirement,
          as: 'requirement',
          attributes: ['id', 'requirementNo']
        }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取调拨单列表成功');
  } catch (err) {
    error(res, '获取调拨单列表失败: ' + err.message, 500);
  }
};

const getTransportOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await TransportOrder.findByPk(id, {
      include: [
        {
          model: User,
          as: 'processor',
          attributes: ['id', 'realName', 'companyName', 'phone']
        },
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name', 'address', 'latitude', 'longitude']
        },
        {
          model: MilkBatch,
          as: 'batch',
          attributes: ['id', 'batchNo', 'qualityGrade', 'totalWeight', 'avgFat', 'avgProtein']
        },
        {
          model: TransportVehicle,
          as: 'vehicle',
          attributes: ['id', 'plateNo', 'vehicleType', 'driverName', 'driverPhone', 'temperatureRange']
        },
        {
          model: MilkRequirement,
          as: 'requirement',
          attributes: ['id', 'requirementNo', 'qualityRequirement', 'specialInstructions']
        }
      ]
    });

    if (!order) {
      return error(res, '调拨单不存在', 404);
    }

    if (req.user.role === 'processor' && order.processorId !== req.user.id) {
      return error(res, '无权查看其他加工厂的调拨单', 403);
    }

    if (req.user.role !== 'admin' && req.user.farmId && order.farmId !== req.user.farmId) {
      return error(res, '无权查看其他牧场的调拨单', 403);
    }

    const orderData = order.toJSON();
    orderData.route = parseJSON(order.route);
    orderData.temperatureLog = parseJSON(order.temperatureLog);
    orderData.gpsLog = parseJSON(order.gpsLog);

    success(res, orderData, '获取调拨单详情成功');
  } catch (err) {
    error(res, '获取调拨单详情失败: ' + err.message, 500);
  }
};

const updateTransportStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remark } = req.body;

    const validStatuses = ['pending', 'allocated', 'loading', 'departed', 'in_transit', 'arrived', 'unloaded', 'completed', 'cancelled'];

    if (!status || !validStatuses.includes(status)) {
      return error(res, '无效的运输状态', 400);
    }

    const order = await TransportOrder.findByPk(id, {
      include: [
        { model: TransportVehicle, as: 'vehicle' }
      ]
    });

    if (!order) {
      return error(res, '调拨单不存在', 404);
    }

    const updateData = {
      status,
      statusUpdatedAt: new Date(),
      remark
    };

    if (status === 'departed') {
      updateData.actualDepartureTime = new Date();
    } else if (status === 'arrived') {
      updateData.actualArrivalTime = new Date();
    }

    await order.update(updateData);

    if (['allocated', 'departed', 'arrived', 'completed'].includes(status)) {
      await MessageService.sendTransportMessage(order, status);
    }

    if (status === 'completed' && order.vehicle) {
      await order.vehicle.update({
        status: 'idle',
        currentLoad: 0
      });
    }

    success(res, order, '更新运输状态成功');
  } catch (err) {
    error(res, '更新运输状态失败: ' + err.message, 500);
  }
};

const downloadVoucher = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await TransportOrder.findByPk(id, {
      include: [
        {
          model: User,
          as: 'processor',
          attributes: ['id', 'realName', 'companyName', 'phone', 'email']
        },
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name', 'address', 'phone']
        },
        {
          model: MilkBatch,
          as: 'batch',
          attributes: ['id', 'batchNo', 'qualityGrade', 'totalWeight', 'avgFat', 'avgProtein', 'avgSomaticCell']
        },
        {
          model: TransportVehicle,
          as: 'vehicle',
          attributes: ['id', 'plateNo', 'vehicleType', 'driverName', 'driverPhone']
        },
        {
          model: MilkRequirement,
          as: 'requirement',
          attributes: ['id', 'requirementNo', 'qualityRequirement']
        }
      ]
    });

    if (!order) {
      return error(res, '调拨单不存在', 404);
    }

    if (req.user.role === 'processor' && order.processorId !== req.user.id) {
      return error(res, '无权下载其他加工厂的调拨单凭证', 403);
    }

    if (req.user.role !== 'admin' && req.user.farmId && order.farmId !== req.user.farmId) {
      return error(res, '无权下载其他牧场的调拨单凭证', 403);
    }

    const doc = new PDFDocument({
      size: 'A4',
      margin: 50
    });

    const filename = `运输调拨单_${order.orderNo}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    doc.pipe(res);

    doc.fontSize(20).text('运输调拨单', { align: 'center' });
    doc.moveDown();

    doc.fontSize(12).text(`调拨单号: ${order.orderNo}`, { align: 'left' });
    doc.text(`创建时间: ${formatDate(order.createdAt)}`);
    doc.moveDown();

    doc.fontSize(14).text('一、需求信息', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    if (order.requirement) {
      doc.text(`需求单号: ${order.requirement.requirementNo}`);
    }
    doc.text(`质量要求: ${order.qualityRequirement || '无'}`);
    doc.text(`要求送达日期: ${formatDate(order.requiredDeliveryDate)}`);
    doc.moveDown();

    doc.fontSize(14).text('二、供需双方', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    if (order.farm) {
      doc.text(`供货牧场: ${order.farm.name}`);
      doc.text(`牧场地址: ${order.farm.address || '无'}`);
      doc.text(`联系电话: ${order.farm.phone || '无'}`);
    }
    doc.moveDown(0.5);
    if (order.processor) {
      doc.text(`需求加工厂: ${order.processor.companyName || order.processor.realName}`);
      doc.text(`联系人: ${order.processor.realName}`);
      doc.text(`联系电话: ${order.processor.phone || '无'}`);
    }
    doc.moveDown();

    doc.fontSize(14).text('三、运输信息', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    if (order.vehicle) {
      doc.text(`车牌号: ${order.vehicle.plateNo}`);
      doc.text(`车辆类型: ${order.vehicle.vehicleType}`);
      doc.text(`司机: ${order.vehicle.driverName || '无'}`);
      doc.text(`联系电话: ${order.vehicle.driverPhone || '无'}`);
    }
    doc.moveDown(0.5);
    doc.text(`预计发车时间: ${order.estimatedDepartureTime ? formatDate(order.estimatedDepartureTime) : '待定'}`);
    doc.text(`实际发车时间: ${order.actualDepartureTime ? formatDate(order.actualDepartureTime) : '未发车'}`);
    doc.text(`预计到达时间: ${order.estimatedArrivalTime ? formatDate(order.estimatedArrivalTime) : '待定'}`);
    doc.text(`实际到达时间: ${order.actualArrivalTime ? formatDate(order.actualArrivalTime) : '未到达'}`);
    doc.text(`预估距离: ${order.estimatedDistance ? order.estimatedDistance + ' 公里' : '待计算'}`);
    doc.moveDown();

    doc.fontSize(14).text('四、货物信息', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    if (order.batch) {
      doc.text(`批次号: ${order.batch.batchNo}`);
      doc.text(`质量等级: ${order.batch.qualityGrade || '未检测'}`);
      doc.text(`乳脂率: ${order.batch.avgFat ? order.batch.avgFat + '%' : '未检测'}`);
      doc.text(`蛋白率: ${order.batch.avgProtein ? order.batch.avgProtein + '%' : '未检测'}`);
      doc.text(`体细胞数: ${order.batch.avgSomaticCell ? order.batch.avgSomaticCell + ' 个/mL' : '未检测'}`);
    }
    doc.moveDown(0.5);
    doc.text(`需求重量: ${order.requiredWeight} kg`);
    doc.text(`实际重量: ${order.actualWeight ? order.actualWeight + ' kg' : '待称重'}`);
    doc.text(`运输费用: ${order.transportCost ? '¥' + order.transportCost : '待计算'}`);
    doc.moveDown();

    doc.fontSize(14).text('五、分配信息', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    doc.text(`分配算法: ${order.allocationAlgorithm || '手动分配'}`);
    doc.text(`分配评分: ${order.allocationScore ? order.allocationScore + ' 分' : '无'}`);
    doc.text(`分配理由: ${order.allocationReason || '无'}`);
    doc.moveDown();

    doc.fontSize(14).text('六、状态信息', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    doc.text(`当前状态: ${order.status}`);
    doc.text(`状态更新时间: ${order.statusUpdatedAt ? formatDate(order.statusUpdatedAt) : formatDate(order.createdAt)}`);
    if (order.signatory) {
      doc.text(`签收人: ${order.signatory}`);
      doc.text(`签收时间: ${order.signTime ? formatDate(order.signTime) : '无'}`);
    }
    if (order.remark) {
      doc.text(`备注: ${order.remark}`);
    }
    doc.moveDown(2);

    doc.fontSize(12).text('签收确认:', { underline: true });
    doc.moveDown(1.5);
    doc.text('供货方签字: ____________________    日期: _______________');
    doc.moveDown();
    doc.text('收货方签字: ____________________    日期: _______________');
    doc.moveDown();
    doc.text('司机签字:     ____________________    日期: _______________');

    doc.end();
  } catch (err) {
    error(res, '下载凭证失败: ' + err.message, 500);
  }
};

const confirmDelivery = async (req, res) => {
  try {
    const { id } = req.params;
    const { signatory, signImage, actualWeight, remark } = req.body;

    if (!signatory) {
      return error(res, '签收人为必填项', 400);
    }

    const order = await TransportOrder.findByPk(id, {
      include: [
        { model: TransportVehicle, as: 'vehicle' },
        { model: MilkBatch, as: 'batch' }
      ]
    });

    if (!order) {
      return error(res, '调拨单不存在', 404);
    }

    if (req.user.role === 'processor' && order.processorId !== req.user.id) {
      return error(res, '无权确认其他加工厂的调拨单送达', 403);
    }

    if (!['arrived', 'unloaded'].includes(order.status)) {
      return error(res, '只有已到达或已卸货的调拨单才能确认送达', 400);
    }

    const updateData = {
      status: 'completed',
      statusUpdatedAt: new Date(),
      signatory,
      signTime: new Date(),
      signImage,
      remark
    };

    if (actualWeight) {
      updateData.actualWeight = actualWeight;
    }

    await order.update(updateData);

    if (order.vehicle) {
      await order.vehicle.update({
        status: 'idle',
        currentLoad: 0
      });
    }

    if (order.batch) {
      await order.batch.update({
        status: 'delivered'
      });
    }

    await MessageService.sendTransportMessage(order, 'completed');

    success(res, order, '确认送达成功');
  } catch (err) {
    error(res, '确认送达失败: ' + err.message, 500);
  }
};

module.exports = {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getRequirements,
  createRequirement,
  updateRequirement,
  allocateTransport,
  getTransportOrders,
  getTransportOrderById,
  updateTransportStatus,
  downloadVoucher,
  confirmDelivery
};
