const { sequelize, connectDB } = require('../config/database');
const setupAssociations = require('./associations');

const User = require('./User');
const Farm = require('./Farm');
const Barn = require('./Barn');
const Cow = require('./Cow');
const EarTag = require('./EarTag');
const CowSensorData = require('./CowSensorData');
const HealthPrediction = require('./HealthPrediction');
const HealthRecord = require('./HealthRecord');
const MilkingRecord = require('./MilkingRecord');
const MilkBatch = require('./MilkBatch');
const MilkRequirement = require('./MilkRequirement');
const TransportVehicle = require('./TransportVehicle');
const TransportOrder = require('./TransportOrder');
const EnvironmentMonitor = require('./EnvironmentMonitor');
const EnvironmentThreshold = require('./EnvironmentThreshold');
const Equipment = require('./Equipment');
const Alert = require('./Alert');
const Message = require('./Message');
const FinanceReport = require('./FinanceReport');
const Traceability = require('./Traceability');
const FeedRecord = require('./FeedRecord');
const MedicationRecord = require('./MedicationRecord');

setupAssociations();

const syncDB = async (force = false) => {
  try {
    await sequelize.sync({ force });
    console.log('✓ 数据库同步成功');
  } catch (error) {
    console.error('✗ 数据库同步失败:', error.message);
    throw error;
  }
};

module.exports = {
  sequelize,
  connectDB,
  syncDB,
  User,
  Farm,
  Barn,
  Cow,
  EarTag,
  CowSensorData,
  HealthPrediction,
  HealthRecord,
  MilkingRecord,
  MilkBatch,
  MilkRequirement,
  TransportVehicle,
  TransportOrder,
  EnvironmentMonitor,
  EnvironmentThreshold,
  Equipment,
  Alert,
  Message,
  FinanceReport,
  Traceability,
  FeedRecord,
  MedicationRecord
};
