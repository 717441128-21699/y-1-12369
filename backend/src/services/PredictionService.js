const { COW, MILKING } = require('../config');
const { Cow, CowSensorData, HealthPrediction } = require('../models');
const { generateAlertNo } = require('../utils');

class PredictionService {
  static async analyzeCowHealth(cowId) {
    const cow = await Cow.findByPk(cowId);
    if (!cow) throw new Error('牛只不存在');

    const recentData = await CowSensorData.findAll({
      where: { cowId },
      order: [['timestamp', 'DESC']],
      limit: 24
    });

    if (recentData.length === 0) {
      return { status: 'normal', message: '暂无传感器数据' };
    }

    const result = {
      cowId,
      cowNo: cow.cowNo,
      predictions: [],
      overallStatus: 'healthy',
      suggestions: []
    };

    const healthPrediction = await this.analyzeHealthRisk(cow, recentData);
    if (healthPrediction) {
      result.predictions.push(healthPrediction);
      if (healthPrediction.riskLevel === 'high' || healthPrediction.riskLevel === 'critical') {
        result.overallStatus = 'needs_attention';
      }
      result.suggestions.push(healthPrediction.suggestion);
    }

    const estrusPrediction = await this.analyzeEstrus(cow, recentData);
    if (estrusPrediction) {
      result.predictions.push(estrusPrediction);
      result.suggestions.push(estrusPrediction.suggestion);
    }

    await this.savePredictions(cowId, result.predictions);

    return result;
  }

  static async analyzeHealthRisk(cow, sensorData) {
    const avgTemp = sensorData.reduce((sum, d) => sum + (d.temperature || 0), 0) / sensorData.length;
    const avgActivity = sensorData.reduce((sum, d) => sum + (d.activity || 0), 0) / sensorData.length;
    const avgRumination = sensorData.reduce((sum, d) => sum + (d.ruminationTime || 0), 0) / sensorData.length;

    let riskLevel = 'low';
    let symptoms = [];
    let predictedCondition = '正常';
    let suggestion = '牛只健康状况良好，继续保持观察';
    let suggestionType = 'normal';
    let confidence = 85;

    if (avgTemp >= COW.SICK_TEMP_THRESHOLD) {
      riskLevel = 'critical';
      symptoms.push(`体温偏高: ${avgTemp.toFixed(1)}℃`);
      predictedCondition = '疑似感染/发热';
      suggestion = '牛只体温异常偏高，疑似感染，请立即隔离并安排兽医检查治疗';
      suggestionType = 'isolation';
      confidence = 92;
    } else if (avgTemp > COW.NORMAL_TEMP_MAX) {
      riskLevel = 'high';
      symptoms.push(`体温偏高: ${avgTemp.toFixed(1)}℃`);
      predictedCondition = '体温异常';
      suggestion = '牛只体温偏高，建议增加观察频率，必要时进行检查';
      suggestionType = 'monitoring';
      confidence = 80;
    }

    if (avgActivity < COW.ACTIVITY_LOW_THRESHOLD) {
      riskLevel = riskLevel === 'low' ? 'medium' : riskLevel;
      symptoms.push(`活动量偏低: ${avgActivity.toFixed(0)}步/时`);
      if (predictedCondition === '正常') {
        predictedCondition = '活动量不足';
        suggestion = '牛只活动量偏低，可能存在健康问题，建议兽医检查';
        suggestionType = 'monitoring';
      }
      confidence = Math.min(confidence + 5, 95);
    }

    if (avgRumination < 30) {
      riskLevel = riskLevel === 'low' ? 'medium' : riskLevel;
      symptoms.push(`反刍时间不足: ${avgRumination.toFixed(0)}分钟`);
      if (predictedCondition === '正常') {
        predictedCondition = '反刍异常';
        suggestion = '牛只反刍时间不足，可能存在消化系统问题，建议检查饲料和健康状况';
        suggestionType = 'monitoring';
      }
    }

    if (riskLevel === 'low' && symptoms.length === 0) {
      return null;
    }

    return {
      predictionType: 'health',
      riskLevel,
      confidence,
      predictedCondition,
      symptoms: JSON.stringify(symptoms),
      suggestion,
      suggestionType,
      basisData: JSON.stringify({
        avgTemp,
        avgActivity,
        avgRumination,
        dataPoints: sensorData.length
      })
    };
  }

  static async analyzeEstrus(cow, sensorData) {
    if (cow.gender !== 'female' || cow.reproductionStatus === 'pregnant' || cow.reproductionStatus === 'dry') {
      return null;
    }

    const avgActivity = sensorData.reduce((sum, d) => sum + (d.activity || 0), 0) / sensorData.length;
    const activityTrend = this.calculateTrend(sensorData.map(d => d.activity || 0));

    let riskLevel = 'low';
    let symptoms = [];
    let predictedCondition = '正常';
    let suggestion = '暂无发情迹象';
    let suggestionType = 'normal';
    let confidence = 70;

    if (avgActivity >= COW.ESTRUS_ACTIVITY_THRESHOLD && activityTrend > 0.3) {
      riskLevel = 'high';
      symptoms.push(`活动量显著增加: ${avgActivity.toFixed(0)}步/时`);
      symptoms.push(`活动量上升趋势: ${(activityTrend * 100).toFixed(0)}%`);
      predictedCondition = '发情期';
      suggestion = '牛只表现出发情特征，建议尽快安排配种';
      suggestionType = 'breeding';
      confidence = 88;
    } else if (avgActivity >= COW.ESTRUS_ACTIVITY_THRESHOLD * 0.8) {
      riskLevel = 'medium';
      symptoms.push(`活动量偏高: ${avgActivity.toFixed(0)}步/时`);
      predictedCondition = '疑似发情前期';
      suggestion = '牛只活动量偏高，可能即将进入发情期，建议密切观察';
      suggestionType = 'monitoring';
      confidence = 75;
    }

    if (riskLevel === 'low') {
      return null;
    }

    return {
      predictionType: 'estrus',
      riskLevel,
      confidence,
      predictedCondition,
      symptoms: JSON.stringify(symptoms),
      suggestion,
      suggestionType,
      basisData: JSON.stringify({
        avgActivity,
        activityTrend,
        reproductionStatus: cow.reproductionStatus
      })
    };
  }

  static calculateTrend(values) {
    if (values.length < 2) return 0;
    const n = values.length;
    const xSum = values.reduce((sum, _, i) => sum + i, 0);
    const ySum = values.reduce((sum, v) => sum + v, 0);
    const xySum = values.reduce((sum, v, i) => sum + i * v, 0);
    const x2Sum = values.reduce((sum, _, i) => sum + i * i, 0);
    
    const slope = (n * xySum - xSum * ySum) / (n * x2Sum - xSum * xSum);
    const avgY = ySum / n;
    
    return avgY > 0 ? slope / avgY : 0;
  }

  static async analyzeMilkQuality(milkingRecord) {
    const issues = [];
    let isAbnormal = false;
    let qualityGrade = 'grade_a';
    let abnormalType = [];

    if (milkingRecord.fatContent !== undefined) {
      if (milkingRecord.fatContent < MILKING.FAT_MIN) {
        issues.push(`乳脂率偏低: ${milkingRecord.fatContent}%`);
        isAbnormal = true;
        abnormalType.push('low_fat');
      } else if (milkingRecord.fatContent > MILKING.FAT_MAX) {
        issues.push(`乳脂率偏高: ${milkingRecord.fatContent}%`);
        abnormalType.push('high_fat');
      }
    }

    if (milkingRecord.proteinContent !== undefined) {
      if (milkingRecord.proteinContent < MILKING.PROTEIN_MIN) {
        issues.push(`蛋白率偏低: ${milkingRecord.proteinContent}%`);
        isAbnormal = true;
        abnormalType.push('low_protein');
      } else if (milkingRecord.proteinContent > MILKING.PROTEIN_MAX) {
        issues.push(`蛋白率偏高: ${milkingRecord.proteinContent}%`);
        abnormalType.push('high_protein');
      }
    }

    if (milkingRecord.somaticCellCount !== undefined) {
      if (milkingRecord.somaticCellCount > MILKING.SOMATIC_CELL_MAX) {
        issues.push(`体细胞数超标: ${milkingRecord.somaticCellCount}个/毫升`);
        isAbnormal = true;
        abnormalType.push('high_somatic');
        qualityGrade = 'rejected';
      }
    }

    if (milkingRecord.bacteriaCount !== undefined) {
      if (milkingRecord.bacteriaCount > MILKING.BACTERIA_MAX) {
        issues.push(`细菌数超标: ${milkingRecord.bacteriaCount}个/毫升`);
        isAbnormal = true;
        abnormalType.push('high_bacteria');
        qualityGrade = 'rejected';
      }
    }

    if (!isAbnormal) {
      if ((milkingRecord.fatContent || 0) >= 4.0 && (milkingRecord.proteinContent || 0) >= 3.5) {
        qualityGrade = 'premium';
      }
    }

    return {
      isAbnormal,
      qualityGrade,
      abnormalType: abnormalType.join(','),
      issues,
      shouldLock: qualityGrade === 'rejected' || isAbnormal
    };
  }

  static async savePredictions(cowId, predictions) {
    const records = predictions.map(p => ({
      cowId,
      predictionDate: new Date(),
      ...p,
      status: 'pending',
      modelVersion: 'v1.0.0'
    }));

    if (records.length > 0) {
      await HealthPrediction.bulkCreate(records);
    }
  }

  static async batchAnalyzeFarm(farmId) {
    const cows = await Cow.findAll({
      where: { farmId, status: 'active' }
    });

    const results = [];
    for (const cow of cows) {
      try {
        const result = await this.analyzeCowHealth(cow.id);
        if (result.overallStatus !== 'healthy') {
          results.push(result);
        }
      } catch (e) {
        console.error(`分析牛只 ${cow.cowNo} 失败:`, e.message);
      }
    }

    return results;
  }
}

module.exports = PredictionService;
