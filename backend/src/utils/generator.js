const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

const generateNo = (prefix = '', length = 8) => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, length).toUpperCase();
  return `${prefix}${timestamp}${random}`;
};

const generateUUID = () => {
  return uuidv4();
};

const generateTraceCode = (farmId, batchId) => {
  const base = `${farmId}-${batchId}-${Date.now()}`;
  return crypto.createHash('md5').update(base).digest('hex').toUpperCase();
};

const generatePassword = (length = 8) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

const generateBatchNo = (farmId, date = new Date()) => {
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `B${farmId}${dateStr}${random}`;
};

const generateAlertNo = () => {
  return generateNo('ALT');
};

const generateOrderNo = () => {
  return generateNo('ORD');
};

const generateReportNo = () => {
  return generateNo('RPT');
};

const generateMessageNo = () => {
  return generateNo('MSG');
};

const generateRequirementNo = () => {
  return generateNo('REQ');
};

const generateEquipmentNo = () => {
  return generateNo('EQP');
};

module.exports = {
  generateNo,
  generateUUID,
  generateTraceCode,
  generatePassword,
  generateBatchNo,
  generateAlertNo,
  generateOrderNo,
  generateReportNo,
  generateMessageNo,
  generateRequirementNo,
  generateEquipmentNo
};
