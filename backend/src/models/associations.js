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

const setupAssociations = () => {
  // Farm 关联
  Farm.hasMany(User, { foreignKey: 'farmId', as: 'users' });
  Farm.hasMany(Barn, { foreignKey: 'farmId', as: 'barns' });
  Farm.hasMany(Cow, { foreignKey: 'farmId', as: 'cows' });
  Farm.hasMany(EarTag, { foreignKey: 'farmId', as: 'earTags' });
  Farm.hasMany(HealthRecord, { foreignKey: 'farmId', as: 'healthRecords' });
  Farm.hasMany(MilkingRecord, { foreignKey: 'farmId', as: 'milkingRecords' });
  Farm.hasMany(MilkBatch, { foreignKey: 'farmId', as: 'milkBatches' });
  Farm.hasMany(TransportOrder, { foreignKey: 'farmId', as: 'transportOrders' });
  Farm.hasMany(EnvironmentMonitor, { foreignKey: 'farmId', as: 'environmentMonitors' });
  Farm.hasMany(EnvironmentThreshold, { foreignKey: 'farmId', as: 'environmentThresholds' });
  Farm.hasMany(Equipment, { foreignKey: 'farmId', as: 'equipment' });
  Farm.hasMany(Alert, { foreignKey: 'farmId', as: 'alerts' });
  Farm.hasMany(FinanceReport, { foreignKey: 'farmId', as: 'financeReports' });
  Farm.hasMany(Traceability, { foreignKey: 'farmId', as: 'traceabilityRecords' });
  Farm.hasMany(FeedRecord, { foreignKey: 'farmId', as: 'feedRecords' });
  Farm.hasMany(MedicationRecord, { foreignKey: 'farmId', as: 'medicationRecords' });
  Farm.hasMany(TransportVehicle, { foreignKey: 'farmId', as: 'transportVehicles' });

  // Barn 关联
  Barn.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  Barn.hasMany(Cow, { foreignKey: 'barnId', as: 'cows' });
  Barn.hasMany(MilkingRecord, { foreignKey: 'barnId', as: 'milkingRecords' });
  Barn.hasMany(MilkBatch, { foreignKey: 'barnId', as: 'milkBatches' });
  Barn.hasMany(EnvironmentMonitor, { foreignKey: 'barnId', as: 'environmentMonitors' });
  Barn.hasMany(EnvironmentThreshold, { foreignKey: 'barnId', as: 'environmentThresholds' });
  Barn.hasMany(Equipment, { foreignKey: 'barnId', as: 'equipment' });
  Barn.hasMany(Alert, { foreignKey: 'barnId', as: 'alerts' });
  Barn.hasMany(FeedRecord, { foreignKey: 'barnId', as: 'feedRecords' });

  // Cow 关联
  Cow.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  Cow.belongsTo(Barn, { foreignKey: 'barnId', as: 'barn' });
  Cow.belongsTo(EarTag, { foreignKey: 'earTagId', as: 'earTag' });
  Cow.hasMany(CowSensorData, { foreignKey: 'cowId', as: 'sensorData' });
  Cow.hasMany(HealthPrediction, { foreignKey: 'cowId', as: 'healthPredictions' });
  Cow.hasMany(HealthRecord, { foreignKey: 'cowId', as: 'healthRecords' });
  Cow.hasMany(MilkingRecord, { foreignKey: 'cowId', as: 'milkingRecords' });
  Cow.hasMany(Alert, { foreignKey: 'cowId', as: 'alerts' });
  Cow.hasMany(FeedRecord, { foreignKey: 'cowId', as: 'feedRecords' });
  Cow.hasMany(MedicationRecord, { foreignKey: 'cowId', as: 'medicationRecords' });

  // EarTag 关联
  EarTag.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  EarTag.belongsTo(Cow, { foreignKey: 'cowId', as: 'cow' });
  EarTag.hasMany(CowSensorData, { foreignKey: 'earTagId', as: 'sensorData' });

  // CowSensorData 关联
  CowSensorData.belongsTo(Cow, { foreignKey: 'cowId', as: 'cow' });
  CowSensorData.belongsTo(EarTag, { foreignKey: 'earTagId', as: 'earTag' });

  // HealthPrediction 关联
  HealthPrediction.belongsTo(Cow, { foreignKey: 'cowId', as: 'cow' });
  HealthPrediction.belongsTo(User, { foreignKey: 'vetId', as: 'vet' });

  // HealthRecord 关联
  HealthRecord.belongsTo(Cow, { foreignKey: 'cowId', as: 'cow' });
  HealthRecord.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  HealthRecord.belongsTo(User, { foreignKey: 'vetId', as: 'vet' });
  HealthRecord.hasMany(MedicationRecord, { foreignKey: 'healthRecordId', as: 'medications' });

  // MilkingRecord 关联
  MilkingRecord.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  MilkingRecord.belongsTo(Barn, { foreignKey: 'barnId', as: 'barn' });
  MilkingRecord.belongsTo(Cow, { foreignKey: 'cowId', as: 'cow' });
  MilkingRecord.belongsTo(MilkBatch, { foreignKey: 'batchId', as: 'batch' });
  MilkingRecord.belongsTo(User, { foreignKey: 'milkerId', as: 'milker' });

  // MilkBatch 关联
  MilkBatch.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  MilkBatch.belongsTo(Barn, { foreignKey: 'barnId', as: 'barn' });
  MilkBatch.belongsTo(User, { foreignKey: 'processorId', as: 'processor' });
  MilkBatch.hasMany(MilkingRecord, { foreignKey: 'batchId', as: 'milkingRecords' });
  MilkBatch.hasMany(TransportOrder, { foreignKey: 'batchId', as: 'transportOrders' });
  MilkBatch.hasMany(Alert, { foreignKey: 'batchId', as: 'alerts' });
  MilkBatch.hasOne(Traceability, { foreignKey: 'batchId', as: 'traceability' });

  // MilkRequirement 关联
  MilkRequirement.belongsTo(User, { foreignKey: 'processorId', as: 'processor' });
  MilkRequirement.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
  MilkRequirement.belongsTo(User, { foreignKey: 'approvedBy', as: 'approver' });
  MilkRequirement.hasMany(TransportOrder, { foreignKey: 'requirementId', as: 'transportOrders' });

  // TransportVehicle 关联
  TransportVehicle.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  TransportVehicle.hasMany(TransportOrder, { foreignKey: 'vehicleId', as: 'transportOrders' });

  // TransportOrder 关联
  TransportOrder.belongsTo(User, { foreignKey: 'processorId', as: 'processor' });
  TransportOrder.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  TransportOrder.belongsTo(MilkBatch, { foreignKey: 'batchId', as: 'batch' });
  TransportOrder.belongsTo(TransportVehicle, { foreignKey: 'vehicleId', as: 'vehicle' });
  TransportOrder.belongsTo(MilkRequirement, { foreignKey: 'requirementId', as: 'requirement' });

  // EnvironmentMonitor 关联
  EnvironmentMonitor.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  EnvironmentMonitor.belongsTo(Barn, { foreignKey: 'barnId', as: 'barn' });

  // EnvironmentThreshold 关联
  EnvironmentThreshold.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  EnvironmentThreshold.belongsTo(Barn, { foreignKey: 'barnId', as: 'barn' });
  EnvironmentThreshold.belongsTo(User, { foreignKey: 'setBy', as: 'setter' });

  // Equipment 关联
  Equipment.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  Equipment.belongsTo(Barn, { foreignKey: 'barnId', as: 'barn' });

  // Alert 关联
  Alert.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  Alert.belongsTo(Barn, { foreignKey: 'barnId', as: 'barn' });
  Alert.belongsTo(Cow, { foreignKey: 'cowId', as: 'cow' });
  Alert.belongsTo(MilkBatch, { foreignKey: 'batchId', as: 'batch' });
  Alert.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' });
  Alert.belongsTo(User, { foreignKey: 'viewedBy', as: 'viewer' });
  Alert.belongsTo(User, { foreignKey: 'processedBy', as: 'processor' });
  Alert.belongsTo(User, { foreignKey: 'closedBy', as: 'closer' });

  // Message 关联
  Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
  Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });
  Message.belongsTo(User, { foreignKey: 'ackedBy', as: 'acker' });

  // FinanceReport 关联
  FinanceReport.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  FinanceReport.belongsTo(User, { foreignKey: 'generatedBy', as: 'generator' });

  // Traceability 关联
  Traceability.belongsTo(MilkBatch, { foreignKey: 'batchId', as: 'batch' });
  Traceability.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  Traceability.belongsTo(User, { foreignKey: 'processorId', as: 'processor' });

  // FeedRecord 关联
  FeedRecord.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  FeedRecord.belongsTo(Barn, { foreignKey: 'barnId', as: 'barn' });
  FeedRecord.belongsTo(Cow, { foreignKey: 'cowId', as: 'cow' });
  FeedRecord.belongsTo(User, { foreignKey: 'operatorId', as: 'operator' });

  // MedicationRecord 关联
  MedicationRecord.belongsTo(Farm, { foreignKey: 'farmId', as: 'farm' });
  MedicationRecord.belongsTo(Cow, { foreignKey: 'cowId', as: 'cow' });
  MedicationRecord.belongsTo(HealthRecord, { foreignKey: 'healthRecordId', as: 'healthRecord' });
  MedicationRecord.belongsTo(User, { foreignKey: 'vetId', as: 'vet' });
  MedicationRecord.belongsTo(User, { foreignKey: 'operatorId', as: 'operator' });
};

module.exports = setupAssociations;
