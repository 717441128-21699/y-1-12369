const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const {
  User, Farm, Barn, Cow, EarTag,
  CowSensorData, HealthPrediction, HealthRecord,
  MilkingRecord, MilkBatch, MilkRequirement,
  TransportVehicle, TransportOrder,
  EnvironmentMonitor, EnvironmentThreshold, Equipment,
  Alert, Message, FinanceReport, Traceability,
  FeedRecord, MedicationRecord
} = require('../models');

const { generateOrderNo, generateBatchNo, generateReportNo } = require('../utils');

const hashPassword = (password) => bcrypt.hashSync(password, 10);

const farmNames = [
  { name: '阳光牧场', address: '河北省石家庄市正定县', province: '河北省', city: '石家庄市', lng: 114.52, lat: 38.15 },
  { name: '绿洲奶牛场', address: '内蒙古呼和浩特市土默特左旗', province: '内蒙古', city: '呼和浩特', lng: 111.68, lat: 40.82 },
  { name: '绿源牧场', address: '山东省滨州市邹平县', province: '山东省', city: '滨州市', lng: 117.76, lat: 36.89 }
];

const cowBreeds = ['荷斯坦奶牛', '娟姗牛', '西门塔尔牛', '夏洛莱牛'];
const barnTypes = ['泌乳牛舍', '干奶牛舍', '青年牛舍', '犊牛舍'];
const earTagTypes = ['RFID', 'NFC', 'BLE'];

const generateRandom = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const generateRandomFloat = (min, max, decimals = 2) => parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const generateDate = (daysAgo, fromDate = new Date()) => {
  const date = new Date(fromDate);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(generateRandom(0, 23), generateRandom(0, 59), generateRandom(0, 59));
  return date;
};

const seedDemoData = async () => {
  console.log('🌱 开始生成演示数据...');

  await User.destroy({ where: {}, force: true });
  await Farm.destroy({ where: {}, force: true });
  await Barn.destroy({ where: {}, force: true });
  await Cow.destroy({ where: {}, force: true });
  await EarTag.destroy({ where: {}, force: true });

  const defaultPassword = hashPassword('123456');

  const farms = [];
  for (let i = 0; i < farmNames.length; i++) {
    const farm = await Farm.create({
      farmNo: `FARM${String(i + 1).padStart(4, '0')}`,
      ...farmNames[i],
      area: generateRandomFloat(100, 500),
      scale: generateRandom(100, 500),
      certified: true,
      certificationNo: `CERT${Date.now()}${i}`,
      certifiedAt: generateDate(365),
      status: 'active'
    });
    farms.push(farm);
    console.log(`✅ 创建牧场: ${farm.name}`);
  }

  const users = [];
  
  const admin = await User.create({
    username: 'admin',
    password: defaultPassword,
    realName: '系统管理员',
    phone: '13800138000',
    email: 'admin@example.com',
    role: 'admin',
    status: 'active'
  });
  users.push(admin);
  console.log('✅ 创建管理员: admin / 123456');

  for (let i = 0; i < farms.length; i++) {
    const farmAdmin = await User.create({
      username: `farmadmin${i + 1}`,
      password: defaultPassword,
      realName: `${farms[i].name}管理员`,
      phone: `1380013801${i}`,
      email: `farm${i + 1}@example.com`,
      role: 'admin',
      farmId: farms[i].id,
      status: 'active'
    });
    users.push(farmAdmin);
    console.log(`✅ 创建牧场管理员: farmadmin${i + 1} / 123456`);

    const vet = await User.create({
      username: `vet${i + 1}`,
      password: defaultPassword,
      realName: `${farms[i].name}兽医`,
      phone: `1380013802${i}`,
      email: `vet${i + 1}@example.com`,
      role: 'vet',
      farmId: farms[i].id,
      status: 'active'
    });
    users.push(vet);
    console.log(`✅ 创建兽医: vet${i + 1} / 123456`);

    const farmer = await User.create({
      username: `farmer${i + 1}`,
      password: defaultPassword,
      realName: `${farms[i].name}奶农`,
      phone: `1380013803${i}`,
      email: `farmer${i + 1}@example.com`,
      role: 'farmer',
      farmId: farms[i].id,
      status: 'active'
    });
    users.push(farmer);
    console.log(`✅ 创建奶农: farmer${i + 1} / 123456`);
  }

  const processor = await User.create({
    username: 'processor1',
    password: defaultPassword,
    realName: '蒙牛乳业采购',
    phone: '13800138040',
    email: 'processor1@example.com',
    role: 'processor',
    companyName: '蒙牛乳业集团',
    companyAddress: '内蒙古呼和浩特市和林格尔县',
    status: 'active'
  });
  users.push(processor);
  console.log('✅ 创建加工厂: processor1 / 123456');

  const processor2 = await User.create({
    username: 'processor2',
    password: defaultPassword,
    realName: '伊利乳业采购',
    phone: '13800138041',
    email: 'processor2@example.com',
    role: 'processor',
    companyName: '伊利实业集团',
    companyAddress: '内蒙古呼和浩特市金川开发区',
    status: 'active'
  });
  users.push(processor2);
  console.log('✅ 创建加工厂: processor2 / 123456');

  const consumer = await User.create({
    username: 'consumer1',
    password: defaultPassword,
    realName: '消费者张女士',
    phone: '13800138050',
    email: 'consumer1@example.com',
    role: 'consumer',
    status: 'active'
  });
  users.push(consumer);
  console.log('✅ 创建消费者: consumer1 / 123456');

  const barns = [];
  for (const farm of farms) {
    for (let i = 0; i < 4; i++) {
      const barn = await Barn.create({
        barnNo: `${farm.farmNo}-B${String(i + 1).padStart(3, '0')}`,
        name: `${farm.name}${barnTypes[i]}`,
        barnType: barnTypes[i],
        farmId: farm.id,
        capacity: generateRandom(30, 80),
        currentCount: 0,
        managerId: users.find(u => u.farmId === farm.id && u.role === 'farmer')?.id,
        area: generateRandomFloat(200, 500),
        constructionDate: generateDate(generateRandom(365, 1095)),
        status: 'active'
      });
      barns.push(barn);
      console.log(`✅ 创建牛舍: ${barn.barnNo}`);
    }
  }

  const cows = [];
  const earTags = [];
  for (const farm of farms) {
    const farmBarns = barns.filter(b => b.farmId === farm.id);
    const cowCount = generateRandom(80, 120);
    
    for (let i = 0; i < cowCount; i++) {
      const barn = pickRandom(farmBarns.filter(b => b.barnType === '泌乳牛舍' || b.barnType === '青年牛舍'));
      const breed = pickRandom(cowBreeds);
      
      const cow = await Cow.create({
        cowNo: `${farm.farmNo}-C${String(i + 1).padStart(6, '0')}`,
        name: `奶牛${String(i + 1).padStart(3, '0')}号`,
        breed,
        gender: 'female',
        farmId: farm.id,
        barnId: barn.id,
        birthDate: generateDate(generateRandom(730, 2190)),
        weight: generateRandomFloat(450, 700),
        height: generateRandomFloat(130, 160),
        parity: generateRandom(0, 5),
        healthStatus: pickRandom(['healthy', 'subhealthy', 'sick', 'recovering']),
        reproductionStatus: pickRandom(['empty', 'pregnant', 'lactating', 'dry']),
        lactationDays: generateRandom(0, 305),
        dailyMilkYield: generateRandomFloat(15, 40),
        status: 'active'
      });
      cows.push(cow);

      const earTag = await EarTag.create({
        tagNo: `ET${Date.now()}${String(i).padStart(6, '0')}`,
        tagType: pickRandom(earTagTypes),
        cowId: cow.id,
        farmId: farm.id,
        brand: pickRandom(['阿里云', '华为云', '远望谷', '新大陆']),
        model: pickRandom(['ET-2000', 'ET-3000', 'ET-Pro', 'ET-Mini']),
        frequency: '433MHz',
        batteryLevel: generateRandomFloat(20, 100),
        signalStrength: generateRandom(-80, -40),
        activatedAt: generateDate(generateRandom(30, 180)),
        status: 'active'
      });
      earTags.push(earTag);

      await cow.update({ earTagId: earTag.id });
    }
    
    console.log(`✅ 创建 ${cowCount} 头牛只和耳标: ${farm.name}`);
  }

  for (const barn of barns) {
    const barnCows = cows.filter(c => c.barnId === barn.id);
    await barn.update({ currentCount: barnCows.length });
  }

  console.log('📊 生成传感器数据...');
  for (const cow of cows) {
    const sensorCount = generateRandom(5, 15);
    for (let i = 0; i < sensorCount; i++) {
      await CowSensorData.create({
        earTagId: cow.earTagId,
        cowId: cow.id,
        farmId: cow.farmId,
        timestamp: generateDate(i),
        temperature: generateRandomFloat(38.0, 40.5),
        activity: generateRandom(50, 300),
        rumination: generateRandomFloat(300, 600),
        stepCount: generateRandom(1000, 8000),
        lyingTime: generateRandomFloat(4, 14),
        standingTime: generateRandomFloat(10, 20),
        eatingTime: generateRandomFloat(3, 8),
        isAbnormal: Math.random() < 0.1
      });
    }
  }
  console.log('✅ 传感器数据生成完成');

  console.log('📊 生成健康预测数据...');
  for (const cow of cows.slice(0, 30)) {
    const healthPrediction = await HealthPrediction.create({
      cowId: cow.id,
      farmId: cow.farmId,
      predictionType: pickRandom(['health', 'estrus']),
      predictedCondition: pickRandom(['乳房炎', '酮病', '消化不良', '正常发情', '发情异常']),
      riskLevel: pickRandom(['low', 'medium', 'high', 'critical']),
      confidence: generateRandom(60, 99),
      symptoms: JSON.stringify([pickRandom(['体温升高', '食欲下降', '活动量增加', '反刍减少'])]),
      suggestion: pickRandom(['建议安排兽医检查', '建议配种', '建议隔离观察', '继续监测']),
      analysisData: JSON.stringify({ temperature: generateRandomFloat(38, 40) }),
      status: 'pending'
    });

    if (healthPrediction.riskLevel === 'high' || healthPrediction.riskLevel === 'critical') {
      await Alert.create({
        alertNo: `ALT${Date.now()}${generateRandom(1000, 9999)}`,
        farmId: cow.farmId,
        cowId: cow.id,
        alertType: healthPrediction.predictionType === 'health' ? 'health' : 'estrus',
        alertLevel: healthPrediction.riskLevel === 'critical' ? 'danger' : 'warning',
        title: `${cow.cowNo} ${healthPrediction.predictionType === 'health' ? '健康异常' : '发情预测'}`,
        content: healthPrediction.suggestion,
        assigneeRole: 'vet',
        status: 'pending'
      });
    }
  }
  console.log('✅ 健康预测数据生成完成');

  console.log('📊 生成挤奶记录...');
  const today = new Date();
  for (let day = 0; day < 30; day++) {
    const milkingDate = new Date(today);
    milkingDate.setDate(milkingDate.getDate() - day);

    for (const farm of farms) {
      const farmCows = cows.filter(c => c.farmId === farm.id && c.reproductionStatus === 'lactating');
      
      for (const cow of farmCows.slice(0, 50)) {
        const fat = generateRandomFloat(3.2, 4.2);
        const protein = generateRandomFloat(3.0, 3.8);
        const lactose = generateRandomFloat(4.5, 5.2);
        const somaticCell = generateRandom(50000, 400000);
        const bacteria = generateRandom(1000, 50000);
        const isAbnormal = fat < 3.2 || protein < 3.0 || somaticCell > 300000;

        await MilkingRecord.create({
          farmId: farm.id,
          barnId: cow.barnId,
          cowId: cow.id,
          milkingDate: milkingDate,
          milkingTime: pickRandom(['morning', 'afternoon', 'evening']),
          milkWeight: generateRandomFloat(10, 25),
          flowRate: generateRandomFloat(1.5, 4.0),
          milkingDuration: generateRandom(4, 10),
          fatContent: fat,
          proteinContent: protein,
          lactoseContent: lactose,
          somaticCellCount: somaticCell,
          bacteriaCount: bacteria,
          temperature: generateRandomFloat(35, 38),
          conductivity: generateRandomFloat(8, 12),
          isAbnormal,
          status: isAbnormal ? 'locked' : 'normal',
          operatorId: users.find(u => u.farmId === farm.id && u.role === 'farmer')?.id
        });
      }
    }
  }
  console.log('✅ 挤奶记录生成完成');

  console.log('📊 生成牛奶批次...');
  for (const farm of farms) {
    for (let i = 0; i < 10; i++) {
      const batch = await MilkBatch.create({
        batchNo: generateBatchNo(farm.id),
        farmId: farm.id,
        barnId: barns.find(b => b.farmId === farm.id)?.id,
        processorId: Math.random() > 0.5 ? processor.id : processor2.id,
        batchDate: generateDate(i),
        totalWeight: generateRandomFloat(500, 2000),
        containerCount: generateRandom(5, 20),
        avgFat: generateRandomFloat(3.2, 4.2),
        avgProtein: generateRandomFloat(3.0, 3.8),
        avgLactose: generateRandomFloat(4.5, 5.2),
        avgSomaticCell: generateRandom(100000, 300000),
        avgBacteria: generateRandom(5000, 30000),
        qualityGrade: pickRandom(['excellent', 'good', 'qualified', 'unqualified']),
        inspectionStatus: pickRandom(['pending', 'qualified', 'unqualified']),
        status: pickRandom(['pending', 'testing', 'stored', 'shipped', 'received']),
        storageLocation: `冷藏库${generateRandom(1, 5)}号`,
        operatorId: users.find(u => u.farmId === farm.id && u.role === 'farmer')?.id
      });

      if (batch.status === 'stored') {
        const TraceabilityService = require('../services/TraceabilityService');
        try {
          await TraceabilityService.generateTraceability(batch.id);
        } catch (e) {
          console.log('⚠️  溯源码生成失败:', e.message);
        }
      }
    }
    console.log(`✅ 批次生成完成: ${farm.name}`);
  }

  console.log('📊 生成运输车辆...');
  const vehicles = [];
  const vehicleBrands = ['东风', '解放', '江淮', '福田', '陕汽'];
  for (let i = 0; i < 8; i++) {
    const vehicle = await TransportVehicle.create({
      plateNo: `蒙A${generateRandom(10000, 99999)}`,
      vehicleType: pickRandom(['冷藏车', '罐装车', '保温车']),
      brand: pickRandom(vehicleBrands),
      model: pickRandom(['4.2米冷藏', '6.8米冷藏', '9.6米冷藏']),
      capacity: generateRandomFloat(5000, 20000),
      temperatureRange: '-5℃~5℃',
      hasGps: true,
      hasTemperatureMonitor: true,
      driverName: `司机${String.fromCharCode(65 + i)}师傅`,
      driverPhone: `139001380${String(i).padStart(2, '0')}`,
      status: pickRandom(['available', 'in_transit', 'maintenance']),
      farmId: farms[0].id,
      lastMaintenanceDate: generateDate(generateRandom(30, 180))
    });
    vehicles.push(vehicle);
  }
  console.log('✅ 运输车辆生成完成');

  console.log('📊 生成原料奶需求和运输单...');
  for (let i = 0; i < 6; i++) {
    const requirement = await MilkRequirement.create({
      requirementNo: `REQ${Date.now()}${i}`,
      processorId: i % 2 === 0 ? processor.id : processor2.id,
      farmId: farms[i % farms.length].id,
      requiredWeight: generateRandomFloat(3000, 10000),
      requiredDate: generateDate(-generateRandom(1, 7)),
      qualityRequirements: JSON.stringify({
        minFat: 3.2,
        minProtein: 3.0,
        maxSomaticCell: 300000
      }),
      priority: pickRandom(['normal', 'urgent', 'emergency']),
      status: pickRandom(['pending', 'allocated', 'completed']),
      remark: '常规采购订单'
    });

    if (requirement.status === 'allocated' || requirement.status === 'completed') {
      const batches = await MilkBatch.findAll({
        where: { farmId: requirement.farmId, status: 'stored' },
        limit: 2
      });

      if (batches.length > 0 && vehicles.length > 0) {
        for (const batch of batches) {
          const vehicle = pickRandom(vehicles.filter(v => v.status === 'available')) || vehicles[0];
          
          await TransportOrder.create({
            orderNo: generateOrderNo(),
            requirementId: requirement.id,
            batchId: batch.id,
            farmId: batch.farmId,
            processorId: requirement.processorId,
            vehicleId: vehicle.id,
            plannedWeight: batch.totalWeight,
            actualWeight: batch.totalWeight,
            plannedDepartureTime: generateDate(-generateRandom(1, 3)),
            plannedArrivalTime: generateDate(-generateRandom(0, 2)),
            actualDepartureTime: generateDate(-generateRandom(1, 3)),
            actualArrivalTime: generateDate(-generateRandom(0, 2)),
            temperatureLog: JSON.stringify(Array.from({ length: 5 }, () => ({
              time: new Date().toISOString(),
              temperature: generateRandomFloat(2, 8)
            }))),
            distance: generateRandom(100, 500),
            estimatedDuration: generateRandom(120, 480),
            status: pickRandom(['pending', 'in_transit', 'arrived', 'completed']),
            qualityCheckResult: '合格',
            receiverSignature: '已签收',
            voucherUrl: `/uploads/vouchers/TO${Date.now()}.pdf`
          });
        }
      }
    }
  }
  console.log('✅ 需求和运输单生成完成');

  console.log('📊 生成环境监测数据...');
  for (const barn of barns) {
    for (let i = 0; i < 20; i++) {
      const temp = generateRandomFloat(15, 35);
      const humidity = generateRandomFloat(40, 85);
      await EnvironmentMonitor.create({
        barnId: barn.id,
        farmId: barn.farmId,
        sensorId: `ENV-SENSOR-${barn.id}-001`,
        sensorType: 'temperature_humidity',
        timestamp: generateDate(i),
        temperature: temp,
        humidity: humidity,
        ammonia: generateRandomFloat(5, 30),
        hydrogenSulfide: generateRandomFloat(1, 15),
        carbonDioxide: generateRandomFloat(500, 2500),
        pm25: generateRandom(10, 100),
        pm10: generateRandom(20, 150),
        windSpeed: generateRandomFloat(0.1, 3.0),
        lightIntensity: generateRandom(100, 1000),
        isAbnormal: temp > 30 || temp < 18 || humidity > 80
      });
    }

    await EnvironmentThreshold.create({
      farmId: barn.farmId,
      barnId: barn.id,
      barnType: barn.barnType,
      tempMin: 18,
      tempMax: 28,
      tempControl: true,
      humidityMin: 40,
      humidityMax: 75,
      humidityControl: true,
      ammoniaMax: 20,
      hydrogenSulfideMax: 10,
      autoControl: true,
      alertEnabled: true,
      alertInterval: 30
    });
  }
  console.log('✅ 环境数据生成完成');

  console.log('📊 生成设备数据...');
  const equipmentTypes = ['通风系统', '喷淋降温', '加热设备', '加湿设备', '消毒设备', '照明系统'];
  for (const barn of barns) {
    for (let i = 0; i < 3; i++) {
      await Equipment.create({
        equipmentNo: `EQP${barn.id}-${String(i + 1).padStart(3, '0')}`,
        name: `${barn.barnType}${equipmentTypes[i]}`,
        equipmentType: equipmentTypes[i],
        farmId: barn.farmId,
        barnId: barn.id,
        brand: pickRandom(['格力', '美的', '西门子', '松下']),
        model: `MODEL-${generateRandom(100, 999)}`,
        power: generateRandomFloat(1.5, 15.0),
        controlMode: pickRandom(['auto', 'manual', 'remote']),
        autoControlRule: JSON.stringify({
          condition: 'temperature > 28',
          action: 'start'
        }),
        status: pickRandom(['running', 'standby', 'fault']),
        lastMaintenance: generateDate(generateRandom(30, 180)),
        nextMaintenance: generateDate(-generateRandom(30, 90)),
        runHours: generateRandom(100, 5000),
        ipAddress: `192.168.${generateRandom(1, 255)}.${generateRandom(1, 255)}`
      });
    }
  }
  console.log('✅ 设备数据生成完成');

  console.log('📊 生成消息数据...');
  for (const user of users.filter(u => u.role !== 'consumer')) {
    for (let i = 0; i < 3; i++) {
      await Message.create({
        messageNo: `MSG${Date.now()}${generateRandom(1000, 9999)}`,
        type: pickRandom(['alert', 'transport', 'report', 'system']),
        title: pickRandom(['系统通知', '预警通知', '运输通知', '报表通知']),
        content: '这是一条演示消息，请及时查看处理',
        senderId: admin.id,
        receiverId: user.id,
        pushChannels: JSON.stringify(['socket', 'app']),
        pushStatus: JSON.stringify({ socket: 'sent', app: 'sent' }),
        isRead: Math.random() > 0.5,
        priority: pickRandom(['low', 'normal', 'high']),
        relatedType: pickRandom(['alert', 'transport_order', 'report']),
        relatedId: generateRandom(1, 100)
      });
    }
  }
  console.log('✅ 消息数据生成完成');

  console.log('📊 生成饲喂和用药记录...');
  const feedTypes = ['青贮玉米', '苜蓿干草', '精饲料', '青贮料', '干草'];
  for (const farm of farms) {
    for (let i = 0; i < 15; i++) {
      await FeedRecord.create({
        farmId: farm.id,
        barnId: barns.find(b => b.farmId === farm.id)?.id,
        feedDate: generateDate(i),
        feedName: pickRandom(feedTypes),
        feedType: pickRandom(['roughage', 'concentrate', 'additive']),
        quantity: generateRandomFloat(100, 500),
        unit: 'kg',
        nutritionInfo: JSON.stringify({
          crudeProtein: generateRandomFloat(8, 20),
          crudeFat: generateRandomFloat(2, 8),
          crudeFiber: generateRandomFloat(15, 35),
          calcium: generateRandomFloat(0.5, 2.0),
          phosphorus: generateRandomFloat(0.3, 1.0)
        }),
        supplier: pickRandom(['中粮集团', '新希望集团', '大北农集团']),
        feedBatch: `FB${Date.now()}${i}`,
        operatorId: users.find(u => u.farmId === farm.id && u.role === 'farmer')?.id
      });
    }

    for (let i = 0; i < 8; i++) {
      await MedicationRecord.create({
        farmId: farm.id,
        cowId: pickRandom(cows.filter(c => c.farmId === farm.id)).id,
        medicationDate: generateDate(i),
        medicineName: pickRandom(['青霉素', '头孢菌素', '布洛芬', '维生素', '驱虫药']),
        medicineCategory: pickRandom(['antibiotic', 'anti-inflammatory', 'vitamin', 'deworming']),
        dosage: `${generateRandomFloat(10, 50)}ml`,
        administrationRoute: pickRandom(['injection', 'oral', 'topical']),
        treatingVetId: users.find(u => u.farmId === farm.id && u.role === 'vet')?.id,
        diagnosis: pickRandom(['感冒', '消化不良', '预防接种', '驱虫']),
        withdrawalPeriod: generateRandom(3, 14),
        milkWithholdDays: generateRandom(3, 7),
        isAntibiotic: Math.random() > 0.7,
        manufacturer: pickRandom(['华北制药', '石药集团', '哈药集团']),
        medicineBatch: `MB${Date.now()}${i}`
      });
    }
  }
  console.log('✅ 饲喂和用药记录生成完成');

  console.log('📊 生成健康记录...');
  const recordTypes = ['checkup', 'vaccination', 'treatment', 'deworming', 'insemination', 'pregnancy_check', 'calving'];
  for (const cow of cows.slice(0, 50)) {
    for (let i = 0; i < 3; i++) {
      await HealthRecord.create({
        farmId: cow.farmId,
        cowId: cow.id,
        recordDate: generateDate(generateRandom(30, 180)),
        recordType: pickRandom(recordTypes),
        veterinarianId: users.find(u => u.farmId === cow.farmId && u.role === 'vet')?.id,
        diagnosis: pickRandom(['健康良好', '轻微消化不良', '疫苗接种', '配种成功', '孕检阳性']),
        temperature: generateRandomFloat(38, 40),
        pulse: generateRandom(60, 100),
        respiratoryRate: generateRandom(15, 30),
        treatment: pickRandom(['无需治疗', '药物治疗', '观察随访']),
        notes: '常规检查',
        status: 'completed'
      });
    }
  }
  console.log('✅ 健康记录生成完成');

  console.log('📊 生成财务报表...');
  for (const farm of farms) {
    for (let month = 0; month < 3; month++) {
      const reportDate = new Date();
      reportDate.setMonth(reportDate.getMonth() - month - 1);
      reportDate.setDate(1);

      const totalMilkYield = generateRandomFloat(50000, 150000);
      const milkPrice = generateRandomFloat(3.5, 4.5);
      const milkIncome = round(totalMilkYield * milkPrice, 2);

      await FinanceReport.create({
        reportNo: generateReportNo(),
        reportType: 'monthly',
        reportPeriod: `${reportDate.getFullYear()}-${String(reportDate.getMonth() + 1).padStart(2, '0')}`,
        reportDate: new Date(reportDate.getFullYear(), reportDate.getMonth() + 1, 1),
        farmId: farm.id,
        farmIds: JSON.stringify([farm.id]),
        totalMilkYield,
        avgDailyMilkYield: round(totalMilkYield / 30, 2),
        averageMilkPrice: milkPrice,
        milkIncome,
        totalIncome: round(milkIncome * 1.1, 2),
        totalCost: round(milkIncome * 0.7, 2),
        netProfit: round(milkIncome * 0.3, 2),
        profitMargin: 30,
        totalCows: cows.filter(c => c.farmId === farm.id).length,
        lactatingCows: cows.filter(c => c.farmId === farm.id && c.reproductionStatus === 'lactating').length,
        averageMilkPerCow: generateRandomFloat(20, 35),
        dryCows: generateRandom(20, 40),
        calfCows: generateRandom(15, 30),
        sickCows: generateRandom(0, 10),
        eliminatedCows: generateRandom(0, 5),
        diseaseLossRate: generateRandomFloat(0.5, 5),
        treatmentCost: generateRandomFloat(5000, 20000),
        feedCost: generateRandomFloat(50000, 150000),
        laborCost: generateRandomFloat(30000, 80000),
        equipmentCost: generateRandomFloat(5000, 20000),
        otherCost: generateRandomFloat(3000, 10000),
        indicators: JSON.stringify({
          milkPrice,
          feedCostRatio: 45,
          laborCostRatio: 25,
          veterinaryCostRatio: 5
        }),
        status: 'published',
        generatedBy: admin.id,
        pushReceivers: JSON.stringify(users.filter(u => u.farmId === farm.id || u.role === 'admin').map(u => u.id))
      });
    }
  }
  console.log('✅ 财务报表生成完成');

  console.log('🎉 所有演示数据生成完成！');
  console.log('📋 数据统计:');
  console.log(`  - 用户: ${users.length}`);
  console.log(`  - 牧场: ${farms.length}`);
  console.log(`  - 牛舍: ${barns.length}`);
  console.log(`  - 牛只: ${cows.length}`);
  console.log(`  - 耳标: ${earTags.length}`);

  return {
    users, farms, barns, cows, earTags
  };
};

const round = (num, decimals = 2) => {
  return Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals);
};

if (require.main === module) {
  const { connectDB, syncDB } = require('../models');
  
  (async () => {
    try {
      await connectDB();
      await syncDB({ force: true });
      console.log('✅ 数据库已重置');
      await seedDemoData();
      process.exit(0);
    } catch (error) {
      console.error('❌ 演示数据生成失败:', error);
      process.exit(1);
    }
  })();
}

module.exports = seedDemoData;
