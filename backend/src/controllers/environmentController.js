const { Op, fn, col, literal } = require('sequelize');
const {
  EnvironmentMonitor,
  EnvironmentThreshold,
  Equipment,
  Alert,
  Barn
} = require('../models');
const {
  success,
  error,
  paginate,
  getPaginationParams,
  buildWhereClause,
  parseJSON,
  generateEquipmentNo
} = require('../utils');
const EnvironmentService = require('../services/EnvironmentService');
const AlertService = require('../services/AlertService');

const getMonitorData = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { farmId, barnId, deviceId, startDate, endDate, isAbnormal } = req.query;

    const filters = { farmId, barnId, deviceId };
    const where = buildWhereClause(filters);

    if (startDate && endDate) {
      where.timestamp = { [Op.between]: [startDate, endDate] };
    }
    if (isAbnormal !== undefined) {
      where.isAbnormal = isAbnormal === 'true';
    }

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await EnvironmentMonitor.findAndCountAll({
      where,
      offset,
      limit,
      order: [['timestamp', 'DESC']],
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] }
      ]
    });

    paginate(res, rows, count, page, pageSize, '获取环境监测数据成功');
  } catch (err) {
    error(res, '获取环境监测数据失败: ' + err.message, 500);
  }
};

const createMonitorData = async (req, res) => {
  try {
    const {
      farmId, barnId, deviceId, temperature, humidity, ammonia,
      hydrogenSulfide, carbonDioxide, pm25, pm10, windSpeed,
      windDirection, lightIntensity, noise, timestamp,
      deviceStatus, signalStrength, batteryLevel
    } = req.body;

    if (!barnId) {
      return error(res, '牛舍ID为必填项', 400);
    }

    const barn = await Barn.findByPk(barnId);
    if (!barn) {
      return error(res, '牛舍不存在', 404);
    }

    const dataFarmId = farmId || barn.farmId;

    const monitorData = {
      farmId: dataFarmId,
      barnId,
      deviceId,
      temperature,
      humidity,
      ammonia,
      hydrogenSulfide,
      carbonDioxide,
      pm25,
      pm10,
      windSpeed,
      windDirection,
      lightIntensity,
      noise,
      timestamp: timestamp || new Date(),
      deviceStatus: deviceStatus || 'online',
      signalStrength,
      batteryLevel
    };

    const monitor = await EnvironmentService.processSensorData(monitorData);

    if (monitor.isAbnormal) {
      await EnvironmentService.checkEnvironmentAndStopEquipment(barnId);
    }

    const result = await EnvironmentMonitor.findByPk(monitor.id, {
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] }
      ]
    });

    success(res, result, '传感器数据上报成功', 201);
  } catch (err) {
    error(res, '传感器数据上报失败: ' + err.message, 500);
  }
};

const getEnvironmentThresholds = async (req, res) => {
  try {
    const { farmId, barnId, barnType } = req.query;

    const where = {};
    if (farmId) where.farmId = farmId;
    if (barnId) where.barnId = barnId;
    if (barnType) where.barnType = barnType;

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const thresholds = await EnvironmentThreshold.findAll({
      where,
      order: [['createdAt', 'DESC']],
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name', 'type'] },
        { association: 'setter', attributes: ['id', 'realName', 'role'] }
      ]
    });

    const formattedThresholds = thresholds.map(t => ({
      ...t.toJSON(),
      coolingDeviceIds: parseJSON(t.coolingDeviceIds, []),
      heatingDeviceIds: parseJSON(t.heatingDeviceIds, []),
      ventilationDeviceIds: parseJSON(t.ventilationDeviceIds, []),
      humidifyingDeviceIds: parseJSON(t.humidifyingDeviceIds, []),
      dehumidifyingDeviceIds: parseJSON(t.dehumidifyingDeviceIds, [])
    }));

    success(res, formattedThresholds, '获取阈值配置成功');
  } catch (err) {
    error(res, '获取阈值配置失败: ' + err.message, 500);
  }
};

const setEnvironmentThreshold = async (req, res) => {
  try {
    const {
      farmId, barnId, barnType, tempMin, tempMax, humidityMin, humidityMax,
      ammoniaMax, hydrogenSulfideMax, carbonDioxideMax, pm25Max,
      autoControlEnabled, coolingDeviceIds, heatingDeviceIds,
      ventilationDeviceIds, humidifyingDeviceIds, dehumidifyingDeviceIds,
      alertEnabled, alertLevel, alertInterval
    } = req.body;

    const targetFarmId = farmId || (req.user.role !== 'admin' ? req.user.farmId : null);
    if (!targetFarmId) {
      return error(res, '牧场ID为必填项', 400);
    }

    if (req.user.role !== 'admin' && req.user.farmId && targetFarmId !== req.user.farmId) {
      return error(res, '无权设置其他牧场阈值', 403);
    }

    const thresholdData = {
      barnId: barnId || null,
      barnType: barnType || null,
      tempMin,
      tempMax,
      humidityMin,
      humidityMax,
      ammoniaMax,
      hydrogenSulfideMax,
      carbonDioxideMax,
      pm25Max,
      autoControlEnabled,
      coolingDeviceIds: JSON.stringify(coolingDeviceIds || []),
      heatingDeviceIds: JSON.stringify(heatingDeviceIds || []),
      ventilationDeviceIds: JSON.stringify(ventilationDeviceIds || []),
      humidifyingDeviceIds: JSON.stringify(humidifyingDeviceIds || []),
      dehumidifyingDeviceIds: JSON.stringify(dehumidifyingDeviceIds || []),
      alertEnabled,
      alertLevel,
      alertInterval
    };

    const threshold = await EnvironmentService.setThreshold(
      targetFarmId,
      thresholdData,
      req.user.id
    );

    const result = await EnvironmentThreshold.findByPk(threshold.id, {
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name', 'type'] },
        { association: 'setter', attributes: ['id', 'realName', 'role'] }
      ]
    });

    const formattedResult = {
      ...result.toJSON(),
      coolingDeviceIds: parseJSON(result.coolingDeviceIds, []),
      heatingDeviceIds: parseJSON(result.heatingDeviceIds, []),
      ventilationDeviceIds: parseJSON(result.ventilationDeviceIds, []),
      humidifyingDeviceIds: parseJSON(result.humidifyingDeviceIds, []),
      dehumidifyingDeviceIds: parseJSON(result.dehumidifyingDeviceIds, [])
    };

    success(res, formattedResult, '设置阈值成功');
  } catch (err) {
    error(res, '设置阈值失败: ' + err.message, 500);
  }
};

const getEquipmentList = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { farmId, barnId, category, status, keyword } = req.query;

    const filters = { farmId, barnId, category, status };
    const operators = {};

    if (keyword) {
      operators[Op.or] = [
        { equipmentNo: { [Op.like]: `%${keyword}%` } },
        { name: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const where = buildWhereClause(filters, operators);

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await Equipment.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] },
        { association: 'farm', attributes: ['id', 'name'] }
      ]
    });

    const formattedRows = rows.map(row => ({
      ...row.toJSON(),
      autoControlRule: parseJSON(row.autoControlRule, {}),
      currentState: parseJSON(row.currentState, {})
    }));

    paginate(res, formattedRows, count, page, pageSize, '获取设备列表成功');
  } catch (err) {
    error(res, '获取设备列表失败: ' + err.message, 500);
  }
};

const createEquipment = async (req, res) => {
  try {
    const {
      equipmentNo, name, category, type, model, brand, farmId, barnId,
      location, manufacturer, supplier, purchaseDate, installationDate,
      warrantyEndDate, power, capacity, controlMode, hasRemoteControl,
      ipAddress, port, protocol, isAutoControlled, autoControlRule,
      maintenanceInterval, cost, remark
    } = req.body;

    if (!name || !category) {
      return error(res, '设备名称和类别为必填项', 400);
    }

    const targetFarmId = farmId || (req.user.role !== 'admin' ? req.user.farmId : null);
    if (!targetFarmId) {
      return error(res, '牧场ID为必填项', 400);
    }

    if (req.user.role !== 'admin' && req.user.farmId && targetFarmId !== req.user.farmId) {
      return error(res, '无权在其他牧场创建设备', 403);
    }

    const newEquipmentNo = equipmentNo || generateEquipmentNo();

    const existingEquipment = await Equipment.findOne({ where: { equipmentNo: newEquipmentNo } });
    if (existingEquipment) {
      return error(res, '设备编号已存在', 400);
    }

    const equipmentData = {
      equipmentNo: newEquipmentNo,
      name,
      category,
      type,
      model,
      brand,
      farmId: targetFarmId,
      barnId,
      location,
      manufacturer,
      supplier,
      purchaseDate,
      installationDate,
      warrantyEndDate,
      power,
      capacity,
      controlMode: controlMode || 'both',
      hasRemoteControl: hasRemoteControl !== undefined ? hasRemoteControl : true,
      ipAddress,
      port,
      protocol,
      status: 'idle',
      isAutoControlled: isAutoControlled !== undefined ? isAutoControlled : true,
      autoControlRule: JSON.stringify(autoControlRule || {}),
      maintenanceInterval: maintenanceInterval || 90,
      cost,
      remark
    };

    const equipment = await Equipment.create(equipmentData);

    const result = await Equipment.findByPk(equipment.id, {
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] },
        { association: 'farm', attributes: ['id', 'name'] }
      ]
    });

    const formattedResult = {
      ...result.toJSON(),
      autoControlRule: parseJSON(result.autoControlRule, {}),
      currentState: parseJSON(result.currentState, {})
    };

    success(res, formattedResult, '创建设备成功', 201);
  } catch (err) {
    error(res, '创建设备失败: ' + err.message, 500);
  }
};

const updateEquipment = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, category, type, model, brand, barnId, location,
      manufacturer, supplier, purchaseDate, installationDate,
      warrantyEndDate, power, capacity, controlMode, hasRemoteControl,
      ipAddress, port, protocol, status, isAutoControlled,
      autoControlRule, maintenanceInterval, cost, remark
    } = req.body;

    const equipment = await Equipment.findByPk(id);
    if (!equipment) {
      return error(res, '设备不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && equipment.farmId !== req.user.farmId) {
      return error(res, '无权修改其他牧场设备', 403);
    }

    const updateData = {
      name,
      category,
      type,
      model,
      brand,
      barnId,
      location,
      manufacturer,
      supplier,
      purchaseDate,
      installationDate,
      warrantyEndDate,
      power,
      capacity,
      controlMode,
      hasRemoteControl,
      ipAddress,
      port,
      protocol,
      isAutoControlled,
      autoControlRule: autoControlRule !== undefined ? JSON.stringify(autoControlRule) : undefined,
      maintenanceInterval,
      cost,
      remark
    };

    if (status && status !== equipment.status) {
      updateData.status = status;
      updateData.lastStatusChange = new Date();
    }

    await equipment.update(updateData);

    const result = await Equipment.findByPk(id, {
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] },
        { association: 'farm', attributes: ['id', 'name'] }
      ]
    });

    const formattedResult = {
      ...result.toJSON(),
      autoControlRule: parseJSON(result.autoControlRule, {}),
      currentState: parseJSON(result.currentState, {})
    };

    success(res, formattedResult, '更新设备成功');
  } catch (err) {
    error(res, '更新设备失败: ' + err.message, 500);
  }
};

const deleteEquipment = async (req, res) => {
  try {
    const { id } = req.params;

    const equipment = await Equipment.findByPk(id);
    if (!equipment) {
      return error(res, '设备不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && equipment.farmId !== req.user.farmId) {
      return error(res, '无权删除其他牧场设备', 403);
    }

    await equipment.destroy();

    success(res, null, '删除设备成功');
  } catch (err) {
    error(res, '删除设备失败: ' + err.message, 500);
  }
};

const controlEquipment = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, power, mode, parameters } = req.body;

    const equipment = await Equipment.findByPk(id);
    if (!equipment) {
      return error(res, '设备不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && equipment.farmId !== req.user.farmId) {
      return error(res, '无权控制其他牧场设备', 403);
    }

    if (equipment.controlMode === 'auto' && !equipment.hasRemoteControl) {
      return error(res, '该设备不支持手动控制', 400);
    }

    const validActions = ['start', 'stop', 'pause', 'resume', 'set_mode'];
    if (!validActions.includes(action)) {
      return error(res, '无效的控制操作', 400);
    }

    let newStatus = equipment.status;
    const currentState = parseJSON(equipment.currentState, {});

    if (action === 'start') {
      newStatus = 'running';
      currentState.mode = mode || 'manual';
      currentState.power = power || 100;
      currentState.parameters = parameters || {};
      currentState.controlledBy = 'manual';
      currentState.controlledAt = new Date().toISOString();
    } else if (action === 'stop') {
      newStatus = 'idle';
      currentState.mode = 'idle';
      currentState.power = 0;
      currentState.controlledBy = 'manual';
      currentState.controlledAt = new Date().toISOString();
    } else if (action === 'set_mode') {
      currentState.mode = mode || currentState.mode;
      currentState.power = power !== undefined ? power : currentState.power;
      currentState.parameters = parameters || currentState.parameters;
      currentState.controlledBy = 'manual';
      currentState.controlledAt = new Date().toISOString();
    }

    const updateData = {
      status: newStatus,
      lastStatusChange: new Date(),
      lastDataAt: new Date(),
      currentState: JSON.stringify(currentState)
    };

    if (action === 'start' && equipment.power) {
      updateData.operationHours = (equipment.operationHours || 0) + 1;
      updateData.energyConsumption = (equipment.energyConsumption || 0) + equipment.power;
    }

    await equipment.update(updateData);

    const result = await Equipment.findByPk(id, {
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] }
      ]
    });

    const formattedResult = {
      ...result.toJSON(),
      autoControlRule: parseJSON(result.autoControlRule, {}),
      currentState: parseJSON(result.currentState, {})
    };

    success(res, formattedResult, '设备控制成功');
  } catch (err) {
    error(res, '设备控制失败: ' + err.message, 500);
  }
};

const getEquipmentStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const equipment = await Equipment.findByPk(id, {
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] }
      ]
    });

    if (!equipment) {
      return error(res, '设备不存在', 404);
    }

    if (req.user.role !== 'admin' && req.user.farmId && equipment.farmId !== req.user.farmId) {
      return error(res, '无权查看其他牧场设备状态', 403);
    }

    const now = new Date();
    const lastDataAt = equipment.lastDataAt;
    const isOnline = lastDataAt && (now - new Date(lastDataAt)) < 5 * 60 * 1000;

    const status = {
      id: equipment.id,
      equipmentNo: equipment.equipmentNo,
      name: equipment.name,
      category: equipment.category,
      status: equipment.status,
      isOnline,
      lastDataAt,
      lastStatusChange: equipment.lastStatusChange,
      operationHours: equipment.operationHours,
      energyConsumption: equipment.energyConsumption,
      isAutoControlled: equipment.isAutoControlled,
      currentState: parseJSON(equipment.currentState, {}),
      autoControlRule: parseJSON(equipment.autoControlRule, {}),
      maintenanceInfo: {
        lastMaintenanceDate: equipment.lastMaintenanceDate,
        nextMaintenanceDate: equipment.nextMaintenanceDate,
        maintenanceInterval: equipment.maintenanceInterval,
        needsMaintenance: equipment.nextMaintenanceDate && new Date(equipment.nextMaintenanceDate) <= now
      }
    };

    success(res, status, '获取设备状态成功');
  } catch (err) {
    error(res, '获取设备状态失败: ' + err.message, 500);
  }
};

const getEnvironmentAlerts = async (req, res) => {
  try {
    const { page, pageSize, offset, limit } = getPaginationParams(req.query);
    const { farmId, barnId, alertLevel, status, startDate, endDate } = req.query;

    const where = {
      alertType: 'environment'
    };

    if (farmId) where.farmId = farmId;
    if (barnId) where.barnId = barnId;
    if (alertLevel) where.alertLevel = alertLevel;
    if (status) where.status = status;
    if (startDate && endDate) {
      where.createdAt = { [Op.between]: [startDate, endDate] };
    }

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const { count, rows } = await Alert.findAndCountAll({
      where,
      offset,
      limit,
      order: [['createdAt', 'DESC']],
      include: [
        { association: 'barn', attributes: ['id', 'barnNo', 'name'] },
        { association: 'assignee', attributes: ['id', 'realName', 'role'] }
      ]
    });

    const formattedRows = rows.map(row => ({
      ...row.toJSON(),
      relatedData: parseJSON(row.relatedData, {}),
      pushChannels: parseJSON(row.pushChannels, [])
    }));

    paginate(res, formattedRows, count, page, pageSize, '获取环境预警成功');
  } catch (err) {
    error(res, '获取环境预警失败: ' + err.message, 500);
  }
};

const getEnvironmentStatistics = async (req, res) => {
  try {
    const { farmId, barnId, startDate, endDate, period = 'day' } = req.query;

    const where = {};
    if (farmId) where.farmId = farmId;
    if (barnId) where.barnId = barnId;
    if (startDate && endDate) {
      where.timestamp = { [Op.between]: [startDate, endDate] };
    }

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const dateFormat = period === 'hour'
      ? '%Y-%m-%d %H:00:00'
      : period === 'week'
        ? '%Y-%u'
        : period === 'month'
          ? '%Y-%m'
          : '%Y-%m-%d';

    const statistics = await EnvironmentMonitor.findAll({
      where,
      attributes: [
        [fn('DATE_FORMAT', col('timestamp'), dateFormat), 'period'],
        [fn('AVG', col('temperature')), 'avgTemperature'],
        [fn('MIN', col('temperature')), 'minTemperature'],
        [fn('MAX', col('temperature')), 'maxTemperature'],
        [fn('AVG', col('humidity')), 'avgHumidity'],
        [fn('MIN', col('humidity')), 'minHumidity'],
        [fn('MAX', col('humidity')), 'maxHumidity'],
        [fn('AVG', col('ammonia')), 'avgAmmonia'],
        [fn('MAX', col('ammonia')), 'maxAmmonia'],
        [fn('COUNT', col('id')), 'totalRecords'],
        [fn('SUM', literal('CASE WHEN isAbnormal = 1 THEN 1 ELSE 0 END')), 'abnormalCount']
      ],
      group: ['period'],
      order: [[literal('period'), 'ASC']]
    });

    const totalRecords = await EnvironmentMonitor.count({ where });
    const totalAbnormal = await EnvironmentMonitor.count({
      where: { ...where, isAbnormal: true }
    });

    const alertStats = await Alert.count({
      where: {
        alertType: 'environment',
        farmId: where.farmId,
        ...(startDate && endDate && { createdAt: { [Op.between]: [startDate, endDate] } })
      }
    });

    const latestData = await EnvironmentMonitor.findOne({
      where,
      order: [['timestamp', 'DESC']]
    });

    const result = {
      overview: {
        totalRecords,
        totalAbnormal,
        abnormalRate: totalRecords > 0 ? (totalAbnormal / totalRecords * 100).toFixed(2) : 0,
        alertCount: alertStats,
        latestData: latestData ? {
          temperature: latestData.temperature,
          humidity: latestData.humidity,
          ammonia: latestData.ammonia,
          timestamp: latestData.timestamp,
          isAbnormal: latestData.isAbnormal
        } : null
      },
      timeSeries: statistics,
      period
    };

    success(res, result, '获取环境统计报表成功');
  } catch (err) {
    error(res, '获取环境统计报表失败: ' + err.message, 500);
  }
};

const getRealTimeData = async (req, res) => {
  try {
    const { farmId, barnId } = req.query;

    const where = {};
    if (farmId) where.farmId = farmId;
    if (barnId) where.barnId = barnId;

    if (req.user.role !== 'admin' && req.user.farmId) {
      where.farmId = req.user.farmId;
    }

    const barns = await Barn.findAll({
      where: { farmId: where.farmId, ...(barnId && { id: barnId }) },
      attributes: ['id', 'barnNo', 'name', 'type']
    });

    const realTimeData = [];

    for (const barn of barns) {
      const latestMonitor = await EnvironmentMonitor.findOne({
        where: { barnId: barn.id },
        order: [['timestamp', 'DESC']]
      });

      const threshold = await EnvironmentService.getEffectiveThreshold(barn.id);

      let status = null;
      if (latestMonitor && threshold) {
        status = EnvironmentService.analyzeEnvironment(latestMonitor, threshold);
      }

      const equipment = await Equipment.findAll({
        where: { barnId: barn.id, category: { [Op.in]: ['cooling', 'heating', 'ventilation', 'humidifying', 'dehumidifying'] } },
        attributes: ['id', 'name', 'category', 'status', 'isAutoControlled']
      });

      realTimeData.push({
        barn: {
          id: barn.id,
          barnNo: barn.barnNo,
          name: barn.name,
          type: barn.type
        },
        current: latestMonitor ? {
          temperature: latestMonitor.temperature,
          humidity: latestMonitor.humidity,
          ammonia: latestMonitor.ammonia,
          hydrogenSulfide: latestMonitor.hydrogenSulfide,
          carbonDioxide: latestMonitor.carbonDioxide,
          pm25: latestMonitor.pm25,
          timestamp: latestMonitor.timestamp,
          deviceStatus: latestMonitor.deviceStatus
        } : null,
        threshold: threshold ? {
          tempMin: threshold.tempMin,
          tempMax: threshold.tempMax,
          humidityMin: threshold.humidityMin,
          humidityMax: threshold.humidityMax,
          ammoniaMax: threshold.ammoniaMax,
          autoControlEnabled: threshold.autoControlEnabled,
          alertEnabled: threshold.alertEnabled
        } : null,
        status: status ? {
          isAbnormal: status.isAbnormal,
          abnormalType: status.abnormalType,
          issues: status.issues,
          actions: status.actions
        } : null,
        equipment: equipment.map(e => ({
          id: e.id,
          name: e.name,
          category: e.category,
          status: e.status,
          isAutoControlled: e.isAutoControlled
        }))
      });
    }

    success(res, realTimeData, '获取实时数据成功');
  } catch (err) {
    error(res, '获取实时数据失败: ' + err.message, 500);
  }
};

module.exports = {
  getMonitorData,
  createMonitorData,
  getEnvironmentThresholds,
  setEnvironmentThreshold,
  getEquipmentList,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  controlEquipment,
  getEquipmentStatus,
  getEnvironmentAlerts,
  getEnvironmentStatistics,
  getRealTimeData
};
