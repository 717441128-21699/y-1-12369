const { Op } = require('sequelize');
const {
  Traceability,
  MilkBatch,
  MilkingRecord,
  Cow,
  Farm,
  FeedRecord,
  MedicationRecord,
  EnvironmentMonitor,
  TransportOrder,
  User,
  HealthRecord
} = require('../models');
const { generateTraceCode, round } = require('../utils');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

class TraceabilityService {
  static async generateTraceability(batchId) {
    const batch = await MilkBatch.findByPk(batchId, {
      include: [
        { association: 'farm' },
        { association: 'processor' },
        {
          association: 'milkingRecords',
          include: [
            {
              association: 'cow',
              include: [
                { association: 'earTag' }
              ]
            }
          ]
        }
      ]
    });

    if (!batch) throw new Error('批次不存在');

    const existing = await Traceability.findOne({ where: { batchId } });
    if (existing) return existing;

    const cowIds = [...new Set(batch.milkingRecords.map(r => r.cowId))];
    const traceCode = generateTraceCode(batch.farmId, batchId);

    const traceData = await this.collectTraceData(batch, cowIds);

    const qrcodePath = await this.generateQRCode(traceCode, batchId);

    const traceability = await Traceability.create({
      traceCode,
      qrcodeImage: qrcodePath,
      productType: 'raw_milk',
      productName: '生鲜牛乳',
      productNo: batch.batchNo,
      productionDate: batch.batchDate,
      expirationDate: new Date(batch.batchDate.getTime() + 7 * 24 * 60 * 60 * 1000),
      batchId,
      batchNo: batch.batchNo,
      farmId: batch.farmId,
      farmName: batch.farm?.name,
      processorId: batch.processorId,
      processorName: batch.processor?.companyName || batch.processor?.realName,
      cowIds: JSON.stringify(cowIds),
      cowCount: cowIds.length,
      milkingStartDate: traceData.milkingPeriod.start,
      milkingEndDate: traceData.milkingPeriod.end,
      milkWeight: batch.totalWeight,
      milkQuality: JSON.stringify(traceData.quality),
      feedInfo: JSON.stringify(traceData.feed),
      medicationInfo: JSON.stringify(traceData.medication),
      healthInfo: JSON.stringify(traceData.health),
      environmentInfo: JSON.stringify(traceData.environment),
      transportInfo: JSON.stringify(traceData.transport),
      processingInfo: JSON.stringify(traceData.processing),
      inspectionInfo: JSON.stringify(traceData.inspection),
      certificationInfo: JSON.stringify(traceData.certification),
      fullChain: JSON.stringify(traceData.fullChain),
      status: 'active'
    });

    await batch.update({
      traceabilityCode: traceCode,
      qrcodeImage: qrcodePath
    });

    return traceability;
  }

  static async collectTraceData(batch, cowIds) {
    const milkingRecords = batch.milkingRecords || [];

    const milkingDates = milkingRecords.map(r => r.milkingDate).sort();
    const milkingPeriod = {
      start: milkingDates[0],
      end: milkingDates[milkingDates.length - 1]
    };

    const quality = {
      avgFat: batch.avgFat,
      avgProtein: batch.avgProtein,
      avgLactose: batch.avgLactose,
      avgSomaticCell: batch.avgSomaticCell,
      avgBacteria: batch.avgBacteria,
      qualityGrade: batch.qualityGrade,
      inspectionStatus: batch.inspectionStatus,
      inspectionReport: batch.inspectionReport
    };

    const dateRange = {
      [Op.between]: [milkingPeriod.start, milkingPeriod.end]
    };

    const feedRecords = await FeedRecord.findAll({
      where: { farmId: batch.farmId, feedDate: dateRange },
      attributes: ['id', 'feedDate', 'feedName', 'feedType', 'quantity', 'nutritionInfo', 'supplier', 'feedBatch']
    });

    const feed = {
      records: feedRecords.map(f => ({
        date: f.feedDate,
        name: f.feedName,
        type: f.feedType,
        quantity: f.quantity,
        batch: f.feedBatch,
        supplier: f.supplier,
        nutrition: f.nutritionInfo ? JSON.parse(f.nutritionInfo) : null
      })),
      summary: `饲喂${feedRecords.length}次，涉及${feedRecords.map(f => f.feedName).filter((v,i,a)=>a.indexOf(v)===i).join('、')}`
    };

    const medicationRecords = await MedicationRecord.findAll({
      where: {
        farmId: batch.farmId,
        cowId: { [Op.in]: cowIds },
        medicationDate: {
          [Op.gte]: new Date(milkingPeriod.start.getTime() - 30 * 24 * 60 * 60 * 1000)
        }
      },
      attributes: ['id', 'cowId', 'medicationDate', 'medicineName', 'medicineCategory', 'dosage', 'withdrawalPeriod', 'milkWithholdDays', 'manufacturer', 'medicineBatch']
    });

    const medication = {
      records: medicationRecords.map(m => ({
        cowId: m.cowId,
        date: m.medicationDate,
        medicine: m.medicineName,
        category: m.medicineCategory,
        dosage: m.dosage,
        withdrawalPeriod: m.withdrawalPeriod,
        milkWithholdDays: m.milkWithholdDays,
        batch: m.medicineBatch
      })),
      hasAntibiotics: medicationRecords.some(m => m.medicineCategory === 'antibiotic' || m.isAntibiotic),
      hasHormones: medicationRecords.some(m => m.isHormone),
      summary: medicationRecords.length > 0 
        ? `涉及${medicationRecords.length}条用药记录，${medicationRecords.some(m => m.isAntibiotic) ? '含抗生素' : '无抗生素'}`
        : '无用药记录'
    };

    const healthRecords = await HealthRecord.findAll({
      where: {
        farmId: batch.farmId,
        cowId: { [Op.in]: cowIds },
        recordDate: dateRange
      },
      attributes: ['id', 'cowId', 'recordType', 'recordDate', 'diagnosis', 'status']
    });

    const health = {
      records: healthRecords.map(h => ({
        cowId: h.cowId,
        type: h.recordType,
        date: h.recordDate,
        diagnosis: h.diagnosis,
        status: h.status
      })),
      sickCount: healthRecords.filter(h => h.recordType === 'treatment').length,
      summary: healthRecords.length > 0
        ? `涉及${healthRecords.length}条健康记录，其中治疗记录${healthRecords.filter(h => h.recordType === 'treatment').length}条`
        : '健康状况良好'
    };

    const envRecords = await EnvironmentMonitor.findAll({
      where: { barnId: batch.barnId, timestamp: dateRange },
      attributes: ['timestamp', 'temperature', 'humidity', 'ammonia'],
      limit: 100,
      order: [['timestamp', 'DESC']]
    });

    const environment = {
      avgTemp: envRecords.length > 0
        ? round(envRecords.reduce((s, r) => s + r.temperature, 0) / envRecords.length, 2)
        : null,
      avgHumidity: envRecords.length > 0
        ? round(envRecords.reduce((s, r) => s + r.humidity, 0) / envRecords.length, 2)
        : null,
      avgAmmonia: envRecords.length > 0
        ? round(envRecords.reduce((s, r) => s + (r.ammonia || 0), 0) / envRecords.length, 2)
        : null,
      abnormalCount: envRecords.filter(r => r.isAbnormal).length,
      summary: envRecords.length > 0
        ? `环境温度${envRecords[0].temperature}℃，湿度${envRecords[0].humidity}%`
        : '无环境数据'
    };

    const transport = await TransportOrder.findOne({
      where: { batchId: batch.id },
      include: [
        { association: 'vehicle', attributes: ['plateNo', 'vehicleType', 'driverName'] }
      ],
      attributes: ['id', 'orderNo', 'status', 'actualDepartureTime', 'actualArrivalTime', 'actualWeight', 'temperatureLog']
    });

    const transportInfo = transport ? {
      orderNo: transport.orderNo,
      status: transport.status,
      plateNo: transport.vehicle?.plateNo,
      driver: transport.vehicle?.driverName,
      departureTime: transport.actualDepartureTime,
      arrivalTime: transport.actualArrivalTime,
      weight: transport.actualWeight,
      temperatureLog: transport.temperatureLog ? JSON.parse(transport.temperatureLog) : null,
      summary: `运输车辆${transport.vehicle?.plateNo || '未分配'}，状态${transport.status}`
    } : { summary: '暂无运输信息' };

    const processing = batch.processorId ? {
      processor: batch.processor?.companyName || batch.processor?.realName,
      receivedAt: batch.receivedAt,
      receivedWeight: batch.receivedWeight,
      summary: '待加工'
    } : { summary: '未分配加工厂' };

    const inspection = {
      status: batch.inspectionStatus,
      report: batch.inspectionReport,
      summary: batch.inspectionStatus === 'qualified' ? '检测合格' :
               batch.inspectionStatus === 'unqualified' ? '检测不合格' : '待检测'
    };

    const certification = {
      farmCertified: batch.farm?.certified,
      certificationNo: batch.farm?.certificationNo,
      summary: batch.farm?.certified ? '牧场已认证' : '牧场未认证'
    };

    const fullChain = {
      basic: {
        productName: '生鲜牛乳',
        batchNo: batch.batchNo,
        productionDate: batch.batchDate,
        weight: batch.totalWeight + 'kg',
        qualityGrade: batch.qualityGrade
      },
      farm: {
        name: batch.farm?.name,
        address: batch.farm?.address,
        certified: batch.farm?.certified
      },
      cows: {
        count: cowIds.length,
        milkingPeriod: milkingPeriod
      },
      quality,
      feed,
      medication,
      health,
      environment,
      transport: transportInfo,
      processing,
      inspection,
      certification
    };

    return {
      milkingPeriod,
      quality,
      feed,
      medication,
      health,
      environment,
      transport: transportInfo,
      processing,
      inspection,
      certification,
      fullChain
    };
  }

  static async generateQRCode(traceCode, batchId) {
    const url = `${process.env.FRONTEND_URL || 'http://localhost:8080'}/traceability/${traceCode}`;
    
    const uploadDir = './uploads/qrcodes';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, `${traceCode}.png`);
    
    await QRCode.toFile(filePath, url, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    });

    return `/uploads/qrcodes/${traceCode}.png`;
  }

  static async queryTraceability(traceCode, queryInfo = {}) {
    const traceability = await Traceability.findOne({
      where: { traceCode },
      include: [
        { association: 'farm' },
        { association: 'batch' },
        { association: 'processor' }
      ]
    });

    if (!traceability) {
      throw new Error('溯源码不存在或已失效');
    }

    if (traceability.status !== 'active') {
      throw new Error(`该产品已${traceability.status === 'recalled' ? '召回' : traceability.status === 'expired' ? '过期' : '冻结'}`);
    }

    await traceability.update({
      queryCount: traceability.queryCount + 1,
      lastQueryAt: new Date(),
      lastQueryIp: queryInfo.ip
    });

    return {
      traceCode: traceability.traceCode,
      productName: traceability.productName,
      productionDate: traceability.productionDate,
      expirationDate: traceability.expirationDate,
      status: traceability.status,
      farmName: traceability.farmName,
      processorName: traceability.processorName,
      cowCount: traceability.cowCount,
      milkWeight: traceability.milkWeight,
      queryCount: traceability.queryCount,
      milkQuality: traceability.milkQuality ? JSON.parse(traceability.milkQuality) : null,
      feedInfo: traceability.feedInfo ? JSON.parse(traceability.feedInfo) : null,
      medicationInfo: traceability.medicationInfo ? JSON.parse(traceability.medicationInfo) : null,
      healthInfo: traceability.healthInfo ? JSON.parse(traceability.healthInfo) : null,
      environmentInfo: traceability.environmentInfo ? JSON.parse(traceability.environmentInfo) : null,
      transportInfo: traceability.transportInfo ? JSON.parse(traceability.transportInfo) : null,
      processingInfo: traceability.processingInfo ? JSON.parse(traceability.processingInfo) : null,
      inspectionInfo: traceability.inspectionInfo ? JSON.parse(traceability.inspectionInfo) : null,
      certificationInfo: traceability.certificationInfo ? JSON.parse(traceability.certificationInfo) : null,
      fullChain: traceability.fullChain ? JSON.parse(traceability.fullChain) : null,
      qrcodeImage: traceability.qrcodeImage,
      createdAt: traceability.createdAt
    };
  }

  static async getConsumerTraceInfo(traceCode) {
    const data = await this.queryTraceability(traceCode);
    
    return {
      product: {
        name: data.productName,
        productionDate: data.productionDate,
        expirationDate: data.expirationDate,
        weight: data.milkWeight + 'kg'
      },
      origin: {
        farmName: data.farmName,
        cowCount: data.cowCount
      },
      quality: data.milkQuality,
      timeline: [
        {
          stage: '养殖',
          icon: 'cow',
          time: data.milkingStartDate,
          title: '奶牛养殖',
          description: `来自${data.farmName}，涉及${data.cowCount}头奶牛`,
          details: {
            feed: data.feedInfo?.summary,
            health: data.healthInfo?.summary,
            environment: data.environmentInfo?.summary
          }
        },
        {
          stage: '挤奶',
          icon: 'milking',
          time: data.milkingEndDate,
          title: '挤奶检测',
          description: `乳脂率${data.milkQuality?.avgFat || '-'}%，蛋白率${data.milkQuality?.avgProtein || '-'}%`,
          details: data.milkQuality
        },
        {
          stage: 'transport',
          icon: 'truck',
          time: data.transportInfo?.departureTime,
          title: '冷链运输',
          description: data.transportInfo?.summary || '运输中',
          details: data.transportInfo
        },
        {
          stage: 'processing',
          icon: 'factory',
          time: data.processingInfo ? new Date() : null,
          title: '加工检测',
          description: data.processingInfo?.summary || '待加工',
          details: data.inspectionInfo
        }
      ],
      certifications: data.certificationInfo,
      queryCount: data.queryCount,
      lastQueryAt: data.lastQueryAt
    };
  }

  static async batchGenerate(farmId, startDate, endDate) {
    const batches = await MilkBatch.findAll({
      where: {
        farmId,
        batchDate: { [Op.between]: [startDate, endDate] },
        status: 'stored'
      }
    });

    const results = [];
    for (const batch of batches) {
      try {
        const trace = await this.generateTraceability(batch.id);
        results.push({ batchId: batch.id, success: true, traceCode: trace.traceCode });
      } catch (e) {
        results.push({ batchId: batch.id, success: false, error: e.message });
      }
    }

    return results;
  }
}

module.exports = TraceabilityService;
