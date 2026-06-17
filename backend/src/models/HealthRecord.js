const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const HealthRecord = sequelize.define('HealthRecord', {
  id: {
    type: DataTypes.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true
  },
  cowId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  farmId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  recordType: {
    type: DataTypes.ENUM('checkup', 'vaccination', 'treatment', 'deworming', 'insemination', 'pregnancy_check', 'calving'),
    allowNull: false,
    comment: '记录类型：体检、疫苗、治疗、驱虫、配种、孕检、产犊'
  },
  recordDate: {
    type: DataTypes.DATE,
    allowNull: false
  },
  vetId: {
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false
  },
  temperature: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '体温'
  },
  weight: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '体重'
  },
  diagnosis: {
    type: DataTypes.STRING(255),
    comment: '诊断结果'
  },
  symptoms: {
    type: DataTypes.TEXT,
    comment: '症状'
  },
  prescription: {
    type: DataTypes.TEXT,
    comment: '处方（JSON格式）'
  },
  medicine: {
    type: DataTypes.TEXT,
    comment: '用药详情'
  },
  dosage: {
    type: DataTypes.STRING(255),
    comment: '用量'
  },
  treatmentDays: {
    type: DataTypes.INTEGER,
    comment: '治疗天数'
  },
  withdrawalPeriod: {
    type: DataTypes.INTEGER,
    comment: '休药期（天）'
  },
  milkWithholdDays: {
    type: DataTypes.INTEGER,
    comment: '弃奶期（天）'
  },
  vaccineName: {
    type: DataTypes.STRING(100),
    comment: '疫苗名称'
  },
  vaccineBatch: {
    type: DataTypes.STRING(50),
    comment: '疫苗批号'
  },
  semenBrand: {
    type: DataTypes.STRING(100),
    comment: '精液品牌'
  },
  semenBatch: {
    type: DataTypes.STRING(50),
    comment: '精液批号'
  },
  bullNo: {
    type: DataTypes.STRING(50),
    comment: '公牛编号'
  },
  pregnancyResult: {
    type: DataTypes.ENUM('positive', 'negative', 'suspicious'),
    comment: '孕检结果'
  },
  pregnancyDays: {
    type: DataTypes.INTEGER,
    comment: '妊娠天数'
  },
  calvingType: {
    type: DataTypes.ENUM('natural', 'assisted', 'cesarean'),
    comment: '产犊方式'
  },
  calfCount: {
    type: DataTypes.INTEGER,
    comment: '产犊数量'
  },
  calfGender: {
    type: DataTypes.ENUM('male', 'female', 'both'),
    comment: '犊牛性别'
  },
  calfWeight: {
    type: DataTypes.DECIMAL(8, 2),
    comment: '犊牛体重'
  },
  cost: {
    type: DataTypes.DECIMAL(12, 2),
    comment: '费用'
  },
  status: {
    type: DataTypes.ENUM('ongoing', 'completed', 'cancelled'),
    defaultValue: 'completed'
  },
  remark: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'health_records',
  timestamps: true,
  indexes: [
    { fields: ['cowId'] },
    { fields: ['farmId'] },
    { fields: ['recordType'] },
    { fields: ['recordDate'] },
    { fields: ['vetId'] }
  ]
});

module.exports = HealthRecord;
