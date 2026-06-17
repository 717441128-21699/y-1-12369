const { Op } = require('sequelize');
const {
  MilkRequirement,
  MilkBatch,
  TransportVehicle,
  TransportOrder,
  Farm,
  User
} = require('../models');
const { calculateDistance, generateOrderNo, round } = require('../utils');

class AllocationService {
  static async allocateTransport(requirementId) {
    const requirement = await MilkRequirement.findByPk(requirementId, {
      include: [{ model: User, as: 'processor' }]
    });

    if (!requirement) {
      throw new Error('需求单不存在');
    }

    if (requirement.status !== 'pending' && requirement.status !== 'processing') {
      throw new Error('需求单状态不允许分配');
    }

    await requirement.update({ status: 'processing' });

    const processor = requirement.processor;
    if (!processor) {
      throw new Error('加工厂信息不存在');
    }

    const availableBatches = await this.findAvailableBatches(requirement);
    if (availableBatches.length === 0) {
      await requirement.update({ status: 'pending' });
      return { success: false, message: '暂无符合条件的批次', orders: [] };
    }

    const availableVehicles = await this.findAvailableVehicles(requirement);
    if (availableVehicles.length === 0) {
      await requirement.update({ status: 'pending' });
      return { success: false, message: '暂无可用运输车辆', orders: [] };
    }

    const allocationResult = await this.calculateOptimalAllocation(
      requirement,
      availableBatches,
      availableVehicles,
      processor
    );

    const orders = await this.createTransportOrders(requirement, allocationResult);

    await requirement.update({
      status: orders.length > 0 ? 'allocated' : 'pending',
      allocatedWeight: allocationResult.totalAllocatedWeight,
      allocatedOrders: JSON.stringify(orders.map(o => o.id))
    });

    return {
      success: true,
      message: `成功创建 ${orders.length} 个运输调拨单`,
      orders,
      totalAllocatedWeight: allocationResult.totalAllocatedWeight
    };
  }

  static async findAvailableBatches(requirement) {
    const where = {
      farmId: { [Op.ne]: null },
      status: 'stored',
      isLocked: false
    };

    if (requirement.qualityRequirement && requirement.qualityRequirement !== 'any') {
      where.qualityGrade = requirement.qualityRequirement;
    }

    if (requirement.minFat) {
      where.avgFat = { [Op.gte]: requirement.minFat };
    }

    if (requirement.minProtein) {
      where.avgProtein = { [Op.gte]: requirement.minProtein };
    }

    if (requirement.maxSomaticCell) {
      where.avgSomaticCell = { [Op.lte]: requirement.maxSomaticCell };
    }

    if (requirement.preferredFarmIds) {
      const preferredIds = JSON.parse(requirement.preferredFarmIds || '[]');
      if (preferredIds.length > 0) {
        where.farmId = { [Op.in]: preferredIds };
      }
    }

    if (requirement.excludedFarmIds) {
      const excludedIds = JSON.parse(requirement.excludedFarmIds || '[]');
      if (excludedIds.length > 0) {
        where.farmId = { ...where.farmId, [Op.notIn]: excludedIds };
      }
    }

    const batches = await MilkBatch.findAll({
      where,
      include: [
        {
          model: Farm,
          as: 'farm',
          attributes: ['id', 'name', 'latitude', 'longitude', 'address']
        }
      ],
      order: [['totalWeight', 'DESC']]
    });

    return batches.filter(batch => {
      if (requirement.maxDistance && batch.farm.latitude && batch.farm.longitude) {
        const distance = calculateDistance(
          30.0, 120.0,
          batch.farm.latitude, batch.farm.longitude
        );
        return distance <= requirement.maxDistance;
      }
      return true;
    });
  }

  static async findAvailableVehicles(requirement) {
    const where = {
      status: 'idle'
    };

    if (requirement.preferredVehicleType) {
      where.vehicleType = requirement.preferredVehicleType;
    }

    where.capacity = { [Op.gte]: 5 };

    return await TransportVehicle.findAll({
      where,
      order: [['capacity', 'DESC']]
    });
  }

  static async calculateOptimalAllocation(requirement, batches, vehicles, processor) {
    const result = {
      allocations: [],
      totalAllocatedWeight: 0
    };

    const scoredBatches = batches.map(batch => {
      const distance = batch.farm.latitude && batch.farm.longitude
        ? calculateDistance(30.0, 120.0, batch.farm.latitude, batch.farm.longitude)
        : 50;

      const qualityScore = this.getQualityScore(batch.qualityGrade);
      const distanceScore = Math.max(0, 100 - distance);
      const weightScore = Math.min(100, (batch.totalWeight / requirement.requiredWeight) * 100);
      const freshnessScore = 100;

      const totalScore = round(
        qualityScore * 0.4 +
        distanceScore * 0.3 +
        weightScore * 0.2 +
        freshnessScore * 0.1,
        2
      );

      return {
        batch,
        distance,
        qualityScore,
        distanceScore,
        totalScore
      };
    }).sort((a, b) => b.totalScore - a.totalScore);

    let remainingWeight = requirement.requiredWeight;
    let vehicleIndex = 0;

    for (const scored of scoredBatches) {
      if (remainingWeight <= 0 || vehicleIndex >= vehicles.length) break;

      const allocateWeight = Math.min(
        scored.batch.totalWeight,
        remainingWeight,
        vehicles[vehicleIndex].capacity * 1000
      );

      if (allocateWeight >= (requirement.minWeight || 100)) {
        result.allocations.push({
          batch: scored.batch,
          vehicle: vehicles[vehicleIndex],
          weight: allocateWeight,
          distance: scored.distance,
          score: scored.totalScore,
          allocationReason: `综合评分: ${scored.totalScore}分, 距离: ${round(scored.distance, 1)}km, 质量等级: ${this.getQualityName(scored.batch.qualityGrade)}`
        });

        result.totalAllocatedWeight += allocateWeight;
        remainingWeight -= allocateWeight;
        vehicleIndex++;
      }
    }

    result.algorithm = 'weighted_score_v1';
    return result;
  }

  static getQualityScore(grade) {
    const scores = {
      'premium': 100,
      'grade_a': 80,
      'grade_b': 60,
      'rejected': 0
    };
    return scores[grade] || 50;
  }

  static getQualityName(grade) {
    const names = {
      'premium': '特级',
      'grade_a': 'A级',
      'grade_b': 'B级',
      'rejected': '不合格'
    };
    return names[grade] || grade;
  }

  static async createTransportOrders(requirement, allocationResult) {
    const orders = [];

    for (const alloc of allocationResult.allocations) {
      const estimatedDeparture = new Date(requirement.requiredDeliveryDate);
      estimatedDeparture.setHours(estimatedDeparture.getHours() - 4);

      const estimatedArrival = new Date(requirement.requiredDeliveryDate);

      const order = await TransportOrder.create({
        orderNo: generateOrderNo(),
        processorId: requirement.processorId,
        farmId: alloc.batch.farmId,
        batchId: alloc.batch.id,
        vehicleId: alloc.vehicle.id,
        requirementId: requirement.id,
        requiredWeight: alloc.weight,
        actualWeight: alloc.weight,
        qualityRequirement: requirement.qualityRequirement,
        requiredDeliveryDate: requirement.requiredDeliveryDate,
        estimatedDepartureTime: estimatedDeparture,
        estimatedArrivalTime: estimatedArrival,
        estimatedDistance: round(alloc.distance, 2),
        transportCost: round(alloc.distance * 3.5 * (alloc.weight / 1000), 2),
        allocationAlgorithm: allocationResult.algorithm,
        allocationScore: alloc.score,
        allocationReason: alloc.allocationReason,
        status: 'allocated',
        statusUpdatedAt: new Date()
      });

      await alloc.batch.update({
        status: 'transporting',
        processorId: requirement.processorId
      });

      await alloc.vehicle.update({
        status: 'transporting',
        currentLoad: alloc.weight
      });

      orders.push(order);
    }

    return orders;
  }

  static async processPendingRequirements() {
    const pendingRequirements = await MilkRequirement.findAll({
      where: {
        status: ['pending', 'processing'],
        requiredDeliveryDate: {
          [Op.gte]: new Date()
        }
      },
      order: [['priority', 'DESC'], ['requiredDeliveryDate', 'ASC']]
    });

    const results = [];
    for (const req of pendingRequirements) {
      try {
        const result = await this.allocateTransport(req.id);
        results.push({
          requirementId: req.id,
          requirementNo: req.requirementNo,
          ...result
        });
      } catch (e) {
        console.error(`处理需求单 ${req.requirementNo} 失败:`, e.message);
        results.push({
          requirementId: req.id,
          requirementNo: req.requirementNo,
          success: false,
          error: e.message
        });
      }
    }

    return results;
  }
}

module.exports = AllocationService;
