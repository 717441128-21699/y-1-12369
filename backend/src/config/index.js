require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 3000,
  HOST: process.env.HOST || '0.0.0.0',
  SOCKET_PORT: process.env.SOCKET_PORT || 3001,
  JWT_SECRET: process.env.JWT_SECRET || 'default-secret-key-change-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  UPLOAD_PATH: process.env.UPLOAD_PATH || './uploads',
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024,
  
  SMTP: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },

  COW: {
    NORMAL_TEMP_MIN: 38.0,
    NORMAL_TEMP_MAX: 39.5,
    ACTIVITY_LOW_THRESHOLD: 50,
    ACTIVITY_HIGH_THRESHOLD: 200,
    ESTRUS_ACTIVITY_THRESHOLD: 150,
    SICK_TEMP_THRESHOLD: 40.0
  },

  MILKING: {
    FAT_MIN: 3.2,
    FAT_MAX: 5.0,
    PROTEIN_MIN: 3.0,
    PROTEIN_MAX: 3.8,
    SOMATIC_CELL_MAX: 400000,
    BACTERIA_MAX: 100000
  },

  ENVIRONMENT: {
    TEMP_MIN: 5,
    TEMP_MAX: 28,
    HUMIDITY_MIN: 40,
    HUMIDITY_MAX: 80
  },

  ALERT_LEVELS: {
    INFO: 'info',
    WARNING: 'warning',
    DANGER: 'danger'
  },

  MESSAGE_TYPES: {
    ALERT: 'alert',
    TRANSPORT: 'transport',
    REPORT: 'report',
    SYSTEM: 'system'
  }
};
