# 大型奶牛牧场智慧养殖与乳品质量追溯平台 - API文档

## 基础信息

- **基础URL**: `http://localhost:3000/api`
- **认证方式**: JWT Bearer Token
- **请求格式**: JSON
- **响应格式**: `{ code: number, message: string, data: any }`

---

## 统一响应格式

### 成功响应
```json
{
  "code": 200,
  "message": "success",
  "data": { ... }
}
```

### 失败响应
```json
{
  "code": 400,
  "message": "错误信息",
  "data": null
}
```

### 分页响应
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [...],
    "total": 100,
    "page": 1,
    "pageSize": 10,
    "totalPages": 10
  }
}
```

---

## 认证接口

### 1. 用户注册
- **URL**: `POST /auth/register`
- **权限**: 公开
- **描述**: 注册新用户

**请求体**:
```json
{
  "username": "testuser",
  "password": "test123456",
  "realName": "测试用户",
  "phone": "13800000001",
  "email": "test@example.com",
  "role": "farmer"
}
```

### 2. 用户登录
- **URL**: `POST /auth/login`
- **权限**: 公开
- **描述**: 用户登录获取Token

**请求体**:
```json
{
  "username": "testuser",
  "password": "test123456"
}
```

**响应**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "testuser",
      "realName": "测试用户",
      "role": "farmer",
      "farmId": 1
    }
  }
}
```

### 3. 获取当前用户信息
- **URL**: `GET /auth/me`
- **权限**: 需要登录
- **Header**: `Authorization: Bearer {token}`

### 4. 退出登录
- **URL**: `POST /auth/logout`
- **权限**: 需要登录

---

## 用户管理接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/users` | user:manage | 获取用户列表 |
| GET | `/users/:id` | user:manage | 获取用户详情 |
| POST | `/users` | user:manage | 创建用户 |
| PUT | `/users/:id` | user:manage | 更新用户 |
| DELETE | `/users/:id` | admin | 删除用户 |
| PATCH | `/users/:id/status` | user:manage | 更新用户状态 |
| GET | `/users/role/:role` | user:manage | 按角色获取用户 |

---

## 牛只管理接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/cows` | cow:view | 获取牛只列表 |
| GET | `/cows/:id` | cow:view | 获取牛只详情 |
| POST | `/cows` | cow:create | 创建牛只 |
| PUT | `/cows/:id` | cow:update | 更新牛只 |
| DELETE | `/cows/:id` | admin | 删除牛只 |
| PATCH | `/cows/:id/ear-tag` | cow:update | 绑定/解绑耳标 |
| GET | `/cows/:id/health-records` | cow:view | 获取健康记录 |
| POST | `/cows/:id/health-records` | health:manage | 添加健康记录 |
| POST | `/cows/:id/analyze-health` | health:manage | 健康分析预测 |
| GET | `/cows/:id/sensor-data` | cow:view | 获取传感器数据 |
| GET | `/cows/:id/predictions` | cow:view | 获取预测历史 |

---

## 耳标管理接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/ear-tags` | cow:view | 获取耳标列表 |
| GET | `/ear-tags/:id/logs` | cow:view | 获取耳标日志 |
| POST | `/ear-tags` | cow:create | 创建耳标 |
| PUT | `/ear-tags/:id` | cow:update | 更新耳标 |
| DELETE | `/ear-tags/:id` | admin | 删除耳标 |
| PATCH | `/ear-tags/:id/activate` | cow:update | 激活耳标 |
| PATCH | `/ear-tags/:id/deactivate` | cow:update | 停用耳标 |

---

## 挤奶管理接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/milking/records` | milking:view | 挤奶记录列表 |
| GET | `/milking/records/:id` | milking:view | 挤奶记录详情 |
| POST | `/milking/records` | milking:create | 创建挤奶记录 |
| PUT | `/milking/records/:id` | milking:update | 更新挤奶记录 |
| DELETE | `/milking/records/:id` | admin | 删除挤奶记录 |
| GET | `/milking/batches/:batchId/records` | milking:view | 批次挤奶记录 |
| GET | `/milking/batches` | milking:view | 批次列表 |
| GET | `/milking/batches/:id` | milking:view | 批次详情 |
| POST | `/milking/batches` | milking:create | 创建批次 |
| PATCH | `/milking/batches/:id/status` | milking:update | 更新批次状态 |
| GET | `/milking/quality/analysis` | milking:view | 质量分析报告 |
| GET | `/milking/quality/statistics` | milking:view | 质量统计 |

---

## 运输管理接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/transport/vehicles` | transport:view | 车辆列表 |
| POST | `/transport/vehicles` | transport:create | 创建车辆 |
| PUT | `/transport/vehicles/:id` | transport:update | 更新车辆 |
| DELETE | `/transport/vehicles/:id` | admin | 删除车辆 |
| GET | `/transport/requirements` | transport:view | 需求列表 |
| POST | `/transport/requirements` | transport:create | 创建需求 |
| PUT | `/transport/requirements/:id` | transport:update | 更新需求 |
| POST | `/transport/requirements/:id/allocate` | transport:update | 智能分配 |
| GET | `/transport/orders` | transport:view | 调拨单列表 |
| GET | `/transport/orders/:id` | transport:view | 调拨单详情 |
| PATCH | `/transport/orders/:id/status` | transport:update | 更新运输状态 |
| GET | `/transport/orders/:id/voucher` | transport:view | 下载凭证PDF |
| POST | `/transport/orders/:id/confirm` | transport:update | 确认送达 |

---

## 环境监控接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/environment/monitor` | environment:view | 监测数据列表 |
| POST | `/environment/monitor` | environment:manage | 上报传感器数据 |
| GET | `/environment/thresholds` | environment:view | 阈值配置列表 |
| POST | `/environment/thresholds` | environment:manage | 设置阈值 |
| GET | `/environment/equipment` | equipment:view | 设备列表 |
| POST | `/environment/equipment` | equipment:manage | 创建设备 |
| PUT | `/environment/equipment/:id` | equipment:update | 更新设备 |
| DELETE | `/environment/equipment/:id` | admin | 删除设备 |
| POST | `/environment/equipment/:id/control` | equipment:control | 手动控制设备 |
| GET | `/environment/equipment/:id/status` | equipment:view | 设备状态 |
| GET | `/environment/alerts` | alert:view | 环境预警列表 |
| GET | `/environment/statistics` | environment:view | 环境统计 |
| GET | `/environment/real-time` | environment:view | 实时数据 |

---

## 财务报表接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/finance/reports` | finance:view | 报表列表 |
| GET | `/finance/reports/:id` | finance:view | 报表详情 |
| POST | `/finance/reports/generate` | finance:manage | 生成月度报表 |
| POST | `/finance/reports/generate-all` | admin | 批量生成报表 |
| GET | `/finance/reports/:id/download` | finance:view | 下载报表PDF |
| GET | `/finance/statistics` | finance:view | 统计指标 |
| GET | `/finance/comparison` | finance:view | 多牧场对比 |
| GET | `/finance/trend` | finance:view | 指标趋势 |
| GET | `/finance/dashboard` | finance:view | 仪表盘数据 |
| POST | `/finance/reports/:id/notify` | finance:manage | 推送报表通知 |
| POST | `/finance/check-and-generate` | admin | 检查生成月报 |
| GET | `/finance/cost-analysis` | finance:view | 成本分析 |

---

## 预警管理接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/alerts` | alert:view | 预警列表 |
| GET | `/alerts/statistics` | alert:view | 预警统计 |
| GET | `/alerts/:id` | alert:view | 预警详情 |
| GET | `/alerts/:id/history` | alert:view | 处理历史 |
| PATCH | `/alerts/:id/status` | alert:update | 更新状态 |
| PATCH | `/alerts/:id/assign` | alert:manage | 分配处理人 |
| PATCH | `/alerts/batch/assign` | alert:manage | 批量分配 |
| PATCH | `/alerts/:id/resolve` | alert:update | 处理预警 |
| PATCH | `/alerts/:id/close` | alert:manage | 关闭预警 |

---

## 消息中心接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/messages` | 需要登录 | 消息列表 |
| GET | `/messages/unread-count` | 需要登录 | 未读消息数 |
| GET | `/messages/statistics` | 需要登录 | 消息统计 |
| GET | `/messages/:id` | 需要登录 | 消息详情 |
| GET | `/messages/:id/voucher` | 需要登录 | 下载凭证 |
| PATCH | `/messages/:id/read` | 需要登录 | 标记已读 |
| PATCH | `/messages/read-all` | 需要登录 | 全部标记已读 |
| POST | `/messages/send` | message:manage | 发送消息 |
| POST | `/messages/:id/push` | message:manage | 推送消息 |
| POST | `/messages/:id/resend` | message:manage | 重新发送 |

---

## 溯源管理接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/traceability/query/:code` | 公开 | 扫码查询溯源 |
| GET | `/traceability/consumer/:code` | 公开 | 消费者溯源视图 |
| GET | `/traceability` | traceability:view | 溯源列表 |
| GET | `/traceability/statistics` | traceability:view | 溯源统计 |
| GET | `/traceability/:id` | traceability:view | 溯源详情 |
| GET | `/traceability/:id/qrcode` | traceability:view | 下载二维码 |
| POST | `/traceability/generate` | admin | 生成溯源码 |
| POST | `/traceability/batch-generate` | admin | 批量生成 |
| POST | `/traceability/:id/recall` | admin | 产品召回 |
| PATCH | `/traceability/:id/status` | admin | 更新状态 |

---

## 牧场管理接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/farms` | farm:view | 牧场列表 |
| GET | `/farms/:id` | farm:view | 牧场详情 |
| POST | `/farms` | admin | 创建牧场 |
| PUT | `/farms/:id` | farm:update | 更新牧场 |
| DELETE | `/farms/:id` | admin | 删除牧场 |
| GET | `/farms/:id/statistics` | farm:view | 牧场统计 |

---

## 牛舍管理接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/barns` | barn:view | 牛舍列表 |
| GET | `/barns/:id` | barn:view | 牛舍详情 |
| POST | `/barns` | barn:create | 创建牛舍 |
| PUT | `/barns/:id` | barn:update | 更新牛舍 |
| DELETE | `/barns/:id` | admin | 删除牛舍 |
| GET | `/barns/:id/capacity` | barn:view | 容量统计 |

---

## 传感器数据接口

| 方法 | URL | 权限 | 描述 |
|------|-----|------|------|
| GET | `/sensors/data` | sensor:view | 传感器数据列表 |
| POST | `/sensors/data` | sensor:create | 上报传感器数据 |
| GET | `/sensors/data/cow/:cowId` | sensor:view | 牛只传感器数据 |
| GET | `/sensors/data/tag/:tagId` | sensor:view | 耳标传感器数据 |
| GET | `/sensors/statistics` | sensor:view | 数据统计 |

---

## 数据字典

### 用户角色 (role)
| 值 | 名称 | 描述 |
|----|------|------|
| admin | 牧场管理员 | 系统最高权限 |
| vet | 兽医 | 负责牛只健康管理 |
| farmer | 奶农 | 负责日常挤奶、饲喂 |
| processor | 乳品加工厂 | 负责采购和加工 |
| consumer | 消费者 | 溯源查询 |

### 预警类型 (alertType)
| 值 | 名称 |
|----|------|
| health | 健康预警 |
| estrus | 发情预警 |
| milk_quality | 奶质预警 |
| environment | 环境预警 |
| equipment | 设备预警 |
| transport | 运输预警 |
| system | 系统通知 |

### 预警级别 (alertLevel)
| 值 | 名称 | 颜色 |
|----|------|------|
| info | 信息 | 蓝色 |
| warning | 警告 | 黄色 |
| danger | 危险 | 橙色 |
| critical | 紧急 | 红色 |

### 预警状态 (status)
| 值 | 名称 |
|----|------|
| pending | 待处理 |
| viewed | 已查看 |
| processing | 处理中 |
| resolved | 已解决 |
| closed | 已关闭 |

### 牛奶质量等级 (qualityGrade)
| 值 | 名称 | 说明 |
|----|------|------|
| excellent | 特优级 | 乳脂≥3.8%，蛋白≥3.4% |
| good | 优质级 | 乳脂≥3.5%，蛋白≥3.2% |
| qualified | 合格级 | 乳脂≥3.2%，蛋白≥3.0% |
| unqualified | 不合格 | 低于合格标准 |

---

## 演示账号

| 账号 | 密码 | 角色 | 说明 |
|------|------|------|------|
| admin | 123456 | 系统管理员 | 全局管理员 |
| farmadmin1 | 123456 | 牧场管理员 | 阳光牧场管理员 |
| farmadmin2 | 123456 | 牧场管理员 | 绿洲奶牛场管理员 |
| vet1 | 123456 | 兽医 | 阳光牧场兽医 |
| farmer1 | 123456 | 奶农 | 阳光牧场奶农 |
| processor1 | 123456 | 加工厂 | 蒙牛乳业采购 |
| processor2 | 123456 | 加工厂 | 伊利乳业采购 |
| consumer1 | 123456 | 消费者 | 普通消费者 |

---

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 参数错误 |
| 401 | 未授权或Token无效 |
| 403 | 无权限访问 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## Socket.IO 事件

### 客户端发送事件
```javascript
// 连接时加入房间
socket.emit('join', { userId: 1, role: 'admin', farmId: 1 })

// 标记消息已读
socket.emit('markAsRead', { messageIds: [1, 2, 3] })

// 获取未读消息数
socket.emit('getUnreadCount')

// 心跳
socket.emit('ping')
```

### 服务端推送事件
```javascript
// 新消息通知
socket.on('newMessage', (message) => { ... })

// 新预警通知
socket.on('newAlert', (alert) => { ... })

// 未读消息数更新
socket.on('unreadCount', ({ count }) => { ... })

// 运输状态更新
socket.on('transportStatusUpdate', (order) => { ... })

// 设备状态变更
socket.on('equipmentStatusChange', (equipment) => { ... })
```
