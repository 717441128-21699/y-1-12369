const { Op } = require('sequelize');
const {
  EnvironmentMonitor,
  EnvironmentThreshold,
  Equipment,
  Alert,
  Barn
} = require('../models');
const { generateAlertNo } = require('../utils');
const AlertService = require('./AlertService');

class EnvironmentService {
  static async processSensorData(data) {
    const { barnId, temperature, humidity, timestamp } = data;

    const monitor = await EnvironmentMonitor.create({
      ...data,
      isTempNormal: true,
      isHumidityNormal: true,
      isAirNormal: true,
      isAbnormal: false
    });

    const threshold = await this.getEffectiveThreshold(barnId);
    if (!threshold) {
      return monitor;
    }

    const analysis = this.analyzeEnvironment(data, threshold);
    
    if (analysis.isAbnormal) {
      await monitor.update({
        isTempNormal: analysis.isTempNormal,
        isHumidityNormal: analysis.isHumidityNormal,
        isAirNormal: analysis.isAirNormal,
        isAbnormal: true,
        abnormalType: analysis.abnormalType
      });

      if (threshold.autoControlEnabled) {
        await this.controlEquipment(barnId, analysis, threshold);
      }

      if (threshold.alertEnabled) {
        await this.sendEnvironmentAlert(barnId, analysis, threshold);
      }
    }

    return monitor;
  }

  static async getEffectiveThreshold(barnId) {
    const barn = await Barn.findByPk(barnId);
    if (!barn) return null;

    let threshold = await EnvironmentThreshold.findOne({
      where: { farmId: barn.farmId, barnId }
    });

    if (!threshold && barn.type) {
      threshold = await EnvironmentThreshold.findOne({
        where: { farmId: barn.farmId, barnType: barn.type }
      });
    }

    if (!threshold) {
      threshold = await EnvironmentThreshold.findOne({
        where: { farmId: barn.farmId, barnId: null, barnType: null }
      });
    }

    return threshold;
  }

  static analyzeEnvironment(data, threshold) {
    const result = {
      isTempNormal: true,
      isHumidityNormal: true,
      isAirNormal: true,
      isAbnormal: false,
      abnormalType: [],
      issues: [],
      actions: []
    };

    if (data.temperature !== undefined && data.temperature !== null) {
      if (data.temperature < threshold.tempMin) {
        result.isTempNormal = false;
        result.isAbnormal = true;
        result.abnormalType.push('low_temp');
        result.issues.push(`温度过低: ${data.temperature}℃ < ${threshold.tempMin}℃`);
        result.actions.push('需要加热');
      } else if (data.temperature > threshold.tempMax) {
        result.isTempNormal = false;
        result.isAbnormal = true;
        result.abnormalType.push('high_temp');
        result.issues.push(`温度过高: ${data.temperature}℃ > ${threshold.tempMax}℃`);
        result.actions.push('需要降温');
      }
    }

    if (data.humidity !== undefined && data.humidity !== null) {
      if (data.humidity < threshold.humidityMin) {
        result.isHumidityNormal = false;
        result.isAbnormal = true;
        result.abnormalType.push('low_humidity');
        result.issues.push(`湿度过低: ${data.humidity}% < ${threshold.humidityMin}%`);
        result.actions.push('需要加湿');
      } else if (data.humidity > threshold.humidityMax) {
        result.isHumidityNormal = false;
        result.isAbnormal = true;
        result.abnormalType.push('high_humidity');
        result.issues.push(`湿度过高: ${data.humidity}% > ${threshold.humidityMax}%`);
        result.actions.push('需要除湿');
      }
    }

    if (data.ammonia !== undefined && data.ammonia > threshold.ammoniaMax) {
      result.isAirNormal = false;
      result.isAbnormal = true;
      result.abnormalType.push('high_ammonia');
      result.issues.push(`氨气浓度过高: ${data.ammonia}ppm > ${threshold.ammoniaMax}ppm`);
      result.actions.push('需要通风');
    }

    if (data.hydrogenSulfide !== undefined && data.hydrogenSulfide > threshold.hydrogenSulfideMax) {
      result.isAirNormal = false;
      result.isAbnormal = true;
      result.abnormalType.push('high_h2s');
      result.issues.push(`硫化氢浓度过高: ${data.hydrogenSulfide}ppm > ${threshold.hydrogenSulfideMax}ppm`);
      result.actions.push('需要通风');
    }

    if (data.carbonDioxide !== undefined && data.carbonDioxide > threshold.carbonDioxideMax) {
      result.isAirNormal = false;
      result.isAbnormal = true;
      result.abnormalType.push('high_co2');
      result.issues.push(`二氧化碳浓度过高: ${data.carbonDioxide}ppm > ${threshold.carbonDioxideMax}ppm`);
      result.actions.push('需要通风');
    }

    return result;
  }

  static async controlEquipment(barnId, analysis, threshold) {
    const barn = await Barn.findByPk(barnId);
    if (!barn) return;

    const actions = analysis.actions;
    const controlledEquipment = [];

    if (actions.includes('需要降温')) {
      const deviceIds = JSON.parse(threshold.coolingDeviceIds || '[]');
      for (const deviceId of deviceIds) {
        const equipment = await Equipment.findByPk(deviceId);
        if (equipment && equipment.status !== 'running' && equipment.isAutoControlled) {
          await equipment.update({
            status: 'running',
            lastStatusChange: new Date(),
            currentState: JSON.stringify({ mode: 'cooling', power: 100 })
          });
          controlledEquipment.push({ id: deviceId, name: equipment.name, action: 'start_cooling' });
        }
      }
    }

    if (actions.includes('需要加热')) {
      const deviceIds = JSON.parse(threshold.heatingDeviceIds || '[]');
      for (const deviceId of deviceIds) {
        const equipment = await Equipment.findByPk(deviceId);
        if (equipment && equipment.status !== 'running' && equipment.isAutoControlled) {
          await equipment.update({
            status: 'running',
            lastStatusChange: new Date(),
            currentState: JSON.stringify({ mode: 'heating', power: 100 })
          });
          controlledEquipment.push({ id: deviceId, name: equipment.name, action: 'start_heating' });
        }
      }
    }

    if (actions.includes('需要通风')) {
      const deviceIds = JSON.parse(threshold.ventilationDeviceIds || '[]');
      for (const deviceId of deviceIds) {
        const equipment = await Equipment.findByPk(deviceId);
        if (equipment && equipment.status !== 'running' && equipment.isAutoControlled) {
          await equipment.update({
            status: 'running',
            lastStatusChange: new Date(),
            currentState: JSON.stringify({ mode: 'ventilation', power: 100 })
          });
          controlledEquipment.push({ id: deviceId, name: equipment.name, action: 'start_ventilation' });
        }
      }
    }

    if (actions.includes('需要加湿')) {
      const deviceIds = JSON.parse(threshold.humidifyingDeviceIds || '[]');
      for (const deviceId of deviceIds) {
        const equipment = await Equipment.findByPk(deviceId);
        if (equipment && equipment.status !== 'running' && equipment.isAutoControlled) {
          await equipment.update({
            status: 'running',
            lastStatusChange: new Date(),
            currentState: JSON.stringify({ mode: 'humidifying', power: 100 })
          });
          controlledEquipment.push({ id: deviceId, name: equipment.name, action: 'start_humidifying' });
        }
      }
    }

    if (actions.includes('需要除湿')) {
      const deviceIds = JSON.parse(threshold.dehumidifyingDeviceIds || '[]');
      for (const deviceId of deviceIds) {
        const equipment = await Equipment.findByPk(deviceId);
        if (equipment && equipment.status !== 'running' && equipment.isAutoControlled) {
          await equipment.update({
            status: 'running',
            lastStatusChange: new Date(),
            currentState: JSON.stringify({ mode: 'dehumidifying', power: 100 })
          });
          controlledEquipment.push({ id: deviceId, name: equipment.name, action: 'start_dehumidifying' });
        }
      }
    }

    return controlledEquipment;
  }

  static async sendEnvironmentAlert(barnId, analysis, threshold) {
    const now = new Date();
    const lastAlert = await Alert.findOne({
      where: {
        barnId,
        alertType: 'environment',
        createdAt: {
          [Op.gte]: new Date(now.getTime() - threshold.alertInterval * 60 * 1000)
        }
      },
      order: [['createdAt', 'DESC']]
    });

    if (lastAlert) {
      return null;
    }

    const barn = await Barn.findByPk(barnId);
    const alertLevel = this.determineAlertLevel(analysis);

    const alert = await Alert.create({
      alertNo: generateAlertNo(),
      farmId: barn.farmId,
      barnId,
      alertType: 'environment',
      alertSubType: analysis.abnormalType[0],
      alertLevel,
      title: `${barn.name} 环境异常告警`,
      content: analysis.issues.join('; '),
      suggestion: `请检查环境设备状态: ${analysis.actions.join('; ')}`,
      assigneeRole: 'admin',
      status: 'pending',
      relatedData: JSON.stringify({
        issues: analysis.issues,
        actions: analysis.actions,
        abnormalType: analysis.abnormalType
      })
    });

    await threshold.update({ lastAlertAt: now });

    await AlertService.processAlert(alert);

    return alert;
  }

  static determineAlertLevel(analysis) {
    const severityScores = {
      'high_temp': 2,
      'low_temp': 2,
      'high_humidity': 1,
      'low_humidity': 1,
      'high_ammonia': 3,
      'high_h2s': 3,
      'high_co2': 2
    };

    let maxScore = 0;
    for (const type of analysis.abnormalType) {
      maxScore = Math.max(maxScore, severityScores[type] || 1);
    }

    if (maxScore >= 3) return 'danger';
    if (maxScore >= 2) return 'warning';
    return 'info';
  }

  static async checkEnvironmentAndStopEquipment(barnId) {
    const latestData = await EnvironmentMonitor.findOne({
      where: { barnId },
      order: [['timestamp', 'DESC']]
    });

    if (!latestData) return [];

    const threshold = await this.getEffectiveThreshold(barnId);
    if (!threshold) return [];

    const analysis = this.analyzeEnvironment(latestData, threshold);
    
    if (!analysis.isAbnormal) {
      return await this.stopAllAutoEquipment(barnId, threshold);
    }

    return [];
  }

  static async stopAllAutoEquipment(barnId, threshold) {
    const stoppedEquipment = [];
    const allDeviceIds = [
      ...JSON.parse(threshold.coolingDeviceIds || '[]'),
      ...JSON.parse(threshold.heatingDeviceIds || '[]'),
      ...JSON.parse(threshold.ventilationDeviceIds || '[]'),
      ...JSON.parse(threshold.humidifyingDeviceIds || '[]'),
      ...JSON.parse(threshold.dehumidifyingDeviceIds || '[]')
    ];

    for (const deviceId of allDeviceIds) {
      const equipment = await Equipment.findByPk(deviceId);
      if (equipment && equipment.status === 'running' && equipment.isAutoControlled) {
        await equipment.update({
          status: 'idle',
          lastStatusChange: new Date(),
          currentState: JSON.stringify({ mode: 'idle', power: 0 })
        });
        stoppedEquipment.push({ id: deviceId, name: equipment.name, action: 'stopped' });
      }
    }

    return stoppedEquipment;
  }

  static async setThreshold(farmId, data, userId) {
    const { barnId, barnType, ...thresholdData } = data;

    const [threshold, created] = await EnvironmentThreshold.findOrCreate({
      where: { farmId, barnId: barnId || null, barnType: barnType || null },
      defaults: {
        ...thresholdData,
        farmId,
        barnId: barnId || null,
        barnType: barnType || null,
        setBy: userId
      }
    });

    if (!created) {
      await threshold.update({
        ...thresholdData,
        setBy: userId
      });
    }

    return threshold;
  }

  static async getCurrentEnvironment(barnId) {
    const latest = await EnvironmentMonitor.findOne({
      where: { barnId },
      order: [['timestamp', 'DESC']]
    });

    const threshold = await this.getEffectiveThreshold(barnId);

    return {
      current: latest,
      threshold,
      status: latest ? this.analyzeEnvironment(latest, threshold || {}) : null
    };
  }
}

module.exports = EnvironmentService;
