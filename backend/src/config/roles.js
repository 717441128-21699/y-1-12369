const ROLES = {
  ADMIN: 'admin',
  VET: 'vet',
  FARMER: 'farmer',
  PROCESSOR: 'processor',
  CONSUMER: 'consumer'
};

const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    'user:manage',
    'farm:view', 'farm:create', 'farm:update', 'farm:delete',
    'barn:view', 'barn:create', 'barn:update', 'barn:delete',
    'cow:view', 'cow:create', 'cow:update', 'cow:delete',
    'milking:view', 'milking:create', 'milking:update',
    'transport:view', 'transport:create', 'transport:update',
    'environment:view', 'environment:manage',
    'equipment:view', 'equipment:create', 'equipment:update', 'equipment:delete', 'equipment:control',
    'finance:view', 'finance:manage',
    'alert:view', 'alert:manage', 'alert:update',
    'traceability:view', 'traceability:manage',
    'sensor:view', 'sensor:create',
    'message:view', 'message:manage',
    'health:manage'
  ],
  [ROLES.VET]: [
    'cow:view', 'cow:update',
    'barn:view',
    'milking:view',
    'alert:view', 'alert:update',
    'health:manage',
    'sensor:view'
  ],
  [ROLES.FARMER]: [
    'farm:view',
    'barn:view',
    'cow:view',
    'milking:view', 'milking:create',
    'environment:view',
    'equipment:view',
    'alert:view',
    'sensor:view', 'sensor:create'
  ],
  [ROLES.PROCESSOR]: [
    'transport:view', 'transport:create',
    'milking:view',
    'traceability:view'
  ],
  [ROLES.CONSUMER]: [
    'traceability:view'
  ]
};

const ROLE_NAMES = {
  [ROLES.ADMIN]: '牧场管理员',
  [ROLES.VET]: '兽医',
  [ROLES.FARMER]: '奶农',
  [ROLES.PROCESSOR]: '乳品加工厂',
  [ROLES.CONSUMER]: '消费者'
};

module.exports = { ROLES, ROLE_PERMISSIONS, ROLE_NAMES };
