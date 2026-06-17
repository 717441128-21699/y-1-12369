# 大型奶牛牧场智慧养殖与乳品质量追溯平台

## 项目概述

本项目是一个面向大型奶牛牧场的智慧养殖与乳品质量追溯平台，支持五种角色：牧场管理员、兽医、奶农、乳品加工厂和消费者。

## 技术栈

### 后端
- **框架**: Node.js + Express.js
- **数据库**: MySQL + Sequelize ORM
- **认证**: JWT (JSON Web Tokens)
- **密码加密**: bcryptjs
- **实时通信**: Socket.io
- **文件上传**: multer
- **PDF生成**: pdfkit
- **二维码**: qrcode
- **验证**: express-validator
- **日期处理**: moment.js
- **测试**: Jest + Supertest

### 前端
- **框架**: Vue 3 + Vite
- **UI组件**: Element Plus
- **状态管理**: Pinia
- **路由**: Vue Router 4
- **图表**: ECharts + vue-echarts
- **HTTP请求**: Axios
- **实时通信**: Socket.io-client
- **日期处理**: Day.js

## 核心功能

### 1. 牛只管理
- 电子耳标佩戴与管理（RFID/NFC/BLE）
- 实时健康风险预测（基于体温、活动量、反刍时间）
- 发情期自动检测（活动量趋势分析）
- 智能配种/隔离建议生成
- 完整健康档案管理

### 2. 挤奶管理
- 乳脂、蛋白、乳糖、体细胞等指标自动检测
- 异常批次自动锁定
- 质量异常兽医预警推送
- 牛奶质量等级评定（特优级/优质级/合格级/不合格）

### 3. 运输调拨
- 乳品加工厂原料奶需求提交
- 智能运输车辆分配（考虑质量40%、距离30%、重量20%、新鲜度10%）
- 自动生成调拨单
- 运输全程温度监控
- 电子凭证下载（PDF）

### 4. 溯源查询
- 消费者扫码查看全链路信息
- 从饲料、用药到挤奶时间的完整追溯
- 养殖、挤奶、运输、加工时间线展示
- 质量指标透明展示

### 5. 环境监控
- 牛舍温湿度、氨气、硫化氢等实时监测
- 管理员可配置阈值
- 超标自动启动设备（通风/降温/加热/加湿）
- 实时通知推送

### 6. 财务报表
- 每月1号自动统计各牧场运营数据
- 产奶量、收入、疾病损耗率等50+指标
- 多牧场运营对比分析
- PDF报表导出
- 管理层手机端推送

### 7. 消息推送
- 预警消息实时推送
- 调拨单通知
- 报表生成通知
- 多通道支持（Socket/SMS/Email/APP/微信）
- 消息已读回执
- 凭证下载

## 项目结构

```
12369/
├── backend/                           # 后端服务
│   ├── src/
│   │   ├── config/                   # 配置文件
│   │   │   ├── database.js           # 数据库配置
│   │   │   ├── roles.js              # 角色权限配置
│   │   │   ├── index.js              # 系统配置
│   │   │   └── socket.js             # Socket.IO配置
│   │   ├── models/                   # 数据模型 (22个核心表)
│   │   │   ├── User.js
│   │   │   ├── Farm.js
│   │   │   ├── Barn.js
│   │   │   ├── Cow.js
│   │   │   ├── EarTag.js
│   │   │   ├── CowSensorData.js
│   │   │   ├── HealthPrediction.js
│   │   │   ├── HealthRecord.js
│   │   │   ├── MilkingRecord.js
│   │   │   ├── MilkBatch.js
│   │   │   ├── MilkRequirement.js
│   │   │   ├── TransportVehicle.js
│   │   │   ├── TransportOrder.js
│   │   │   ├── EnvironmentMonitor.js
│   │   │   ├── EnvironmentThreshold.js
│   │   │   ├── Equipment.js
│   │   │   ├── Alert.js
│   │   │   ├── Message.js
│   │   │   ├── FinanceReport.js
│   │   │   ├── Traceability.js
│   │   │   ├── FeedRecord.js
│   │   │   ├── MedicationRecord.js
│   │   │   ├── associations.js       # 关联关系
│   │   │   └── index.js              # 模型导出
│   │   ├── controllers/              # 控制器
│   │   │   ├── authController.js
│   │   │   ├── userController.js
│   │   │   ├── cowController.js
│   │   │   ├── earTagController.js
│   │   │   ├── milkingController.js
│   │   │   ├── transportController.js
│   │   │   ├── traceabilityController.js
│   │   │   ├── environmentController.js
│   │   │   ├── financeController.js
│   │   │   ├── alertController.js
│   │   │   ├── messageController.js
│   │   │   ├── farmController.js
│   │   │   ├── barnController.js
│   │   │   └── sensorController.js
│   │   ├── routes/                   # 路由
│   │   │   ├── auth.js
│   │   │   ├── users.js
│   │   │   ├── cows.js
│   │   │   ├── earTags.js
│   │   │   ├── milking.js
│   │   │   ├── transport.js
│   │   │   ├── traceability.js
│   │   │   ├── environment.js
│   │   │   ├── finance.js
│   │   │   ├── alerts.js
│   │   │   ├── messages.js
│   │   │   ├── farms.js
│   │   │   ├── barns.js
│   │   │   └── sensors.js
│   │   ├── middleware/               # 中间件
│   │   │   ├── auth.js               # JWT认证
│   │   │   ├── permission.js         # 权限验证
│   │   │   ├── errorHandler.js       # 错误处理
│   │   │   └── requestLogger.js      # 请求日志
│   │   ├── services/                 # 业务逻辑服务
│   │   │   ├── PredictionService.js  # 健康/发情预测
│   │   │   ├── AlertService.js       # 预警管理
│   │   │   ├── MessageService.js     # 消息推送
│   │   │   ├── AllocationService.js  # 运输智能分配
│   │   │   ├── EnvironmentService.js # 环境监控控制
│   │   │   ├── FinanceService.js     # 财务报表
│   │   │   ├── TraceabilityService.js # 溯源管理
│   │   │   └── SchedulerService.js   # 定时任务
│   │   ├── utils/                    # 工具函数
│   │   │   ├── response.js
│   │   │   ├── date.js
│   │   │   ├── generator.js
│   │   │   └── index.js
│   │   ├── seeders/                  # 数据种子
│   │   │   └── demoData.js           # 演示数据
│   │   ├── app.js                    # 应用入口
│   │   └── main.js
│   ├── tests/                        # 测试用例
│   │   ├── auth.test.js
│   │   ├── cow.test.js
│   │   └── traceability.test.js
│   ├── uploads/                      # 上传文件
│   ├── .env.example                  # 环境变量示例
│   ├── .gitignore
│   ├── jest.config.js
│   ├── package.json
│   └── API_DOCS.md                   # API文档
├── frontend/                         # 前端应用
│   ├── src/
│   │   ├── api/                      # API接口
│   │   │   ├── auth.js
│   │   │   ├── user.js
│   │   │   ├── cow.js
│   │   │   ├── milking.js
│   │   │   ├── transport.js
│   │   │   ├── environment.js
│   │   │   ├── finance.js
│   │   │   ├── alert.js
│   │   │   ├── message.js
│   │   │   ├── traceability.js
│   │   │   ├── farm.js
│   │   │   └── barn.js
│   │   ├── views/                    # 页面组件
│   │   │   ├── login/
│   │   │   ├── dashboard/
│   │   │   ├── traceability/
│   │   │   └── error/
│   │   ├── components/               # 公共组件
│   │   │   ├── Sidebar.vue
│   │   │   └── Header.vue
│   │   ├── layout/
│   │   │   └── index.vue             # 主布局
│   │   ├── router/
│   │   │   └── index.js              # 路由配置
│   │   ├── store/                    # 状态管理
│   │   │   ├── index.js
│   │   │   └── modules/
│   │   │       ├── user.js
│   │   │       ├── socket.js
│   │   │       └── app.js
│   │   ├── utils/                    # 工具函数
│   │   │   ├── request.js            # Axios封装
│   │   │   └── index.js
│   │   ├── styles/                   # 样式
│   │   │   ├── index.scss
│   │   │   ├── variables.scss
│   │   │   ├── common.scss
│   │   │   └── element-ui.scss
│   │   ├── App.vue
│   │   └── main.js
│   ├── public/
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.development
│   ├── .env.production
│   ├── .gitignore
│   └── package.json
└── README.md
```

## 快速开始

### 环境要求

- Node.js >= 16.0.0
- MySQL >= 5.7
- npm >= 6.0.0

### 数据库准备

1. 创建MySQL数据库：
```sql
CREATE DATABASE dairy_farm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. 配置环境变量：
```bash
cd backend
cp .env.example .env
```

编辑 `.env` 文件，配置数据库连接信息：
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=dairy_farm
JWT_SECRET=your_jwt_secret_key
```

### 后端启动

```bash
cd backend

# 安装依赖
npm install

# 生成演示数据（可选，会重置数据库）
npm run seed:force

# 启动开发服务器
npm run dev
```

后端服务将运行在 `http://localhost:3000`

### 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端服务将运行在 `http://localhost:8080`

### 运行测试

```bash
cd backend

# 运行所有测试
npm test

# 运行特定测试
npm run test:auth
npm run test:cow
npm run test:traceability
```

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

## 五种角色权限说明

### 1. 牧场管理员 (admin)
- 系统最高权限，可管理所有数据
- 用户管理、角色分配
- 阈值配置、设备控制
- 财务报表查看
- 所有模块的增删改查

### 2. 兽医 (vet)
- 牛只健康管理
- 健康记录录入
- 预警处理
- 健康数据分析

### 3. 奶农 (farmer)
- 挤奶记录录入
- 环境数据查看
- 饲喂记录管理
- 设备状态查看

### 4. 乳品加工厂 (processor)
- 原料奶需求提交
- 运输订单查看
- 溯源查询
- 牛奶质量查看

### 5. 消费者 (consumer)
- 扫码溯源查询
- 产品全链路信息查看
- 质量指标查看

## 核心算法说明

### 健康风险预测
- 体温阈值：>39.5℃ 高风险，39.0-39.5℃ 中风险
- 活动量趋势：斜率>0.1 异常
- 反刍时间：<300分钟/天 异常
- 综合置信度计算

### 发情检测
- 活动量趋势分析（线性回归斜率）
- 连续24小时活动量增长>20%
- 置信度70%以上触发配种建议

### 牛奶质量等级
- 特优级：乳脂≥3.8%，蛋白≥3.4%
- 优质级：乳脂≥3.5%，蛋白≥3.2%
- 合格级：乳脂≥3.2%，蛋白≥3.0%
- 不合格：低于合格标准或体细胞>30万

### 智能运输分配
- 质量评分（40%）：牛奶质量等级
- 距离评分（30%）：运输距离
- 重量评分（20%）：匹配度
- 新鲜度评分（10%）：挤奶时间

### 自动环境控制
- 温度>28℃：启动通风+喷淋降温
- 温度<18℃：启动加热设备
- 湿度>75%：启动除湿
- 氨气>20ppm：强制通风

## API文档

详细API文档请查看 [backend/API_DOCS.md](backend/API_DOCS.md)

包含12个业务模块、100+个API接口的详细说明。

## 定时任务

系统自动执行以下定时任务：

1. **健康检查**（每30分钟）
   - 自动分析牛只健康数据
   - 生成健康风险预警

2. **发情检测**（每1小时）
   - 分析活动量趋势
   - 生成发情预测建议

3. **月度报表**（每月1号8:00）
   - 自动生成上月运营报表
   - 推送通知给管理层

## 实时通信 (Socket.IO)

服务端推送事件：
- `newMessage` - 新消息通知
- `newAlert` - 新预警通知
- `unreadCount` - 未读消息数更新
- `transportStatusUpdate` - 运输状态更新
- `equipmentStatusChange` - 设备状态变更

## 技术亮点

1. **RBAC权限系统** - 五种角色，细粒度权限控制
2. **智能预测算法** - 基于趋势分析的健康/发情预测
3. **全链路溯源** - 从饲料到餐桌的完整追溯
4. **物联网集成** - 传感器数据实时采集与设备自动控制
5. **多通道消息推送** - Socket/短信/邮件/APP/微信
6. **PDF凭证生成** - 调拨单、报表自动生成PDF
7. **二维码溯源** - 消费者扫码即可查看全链路信息
8. **数据可视化** - ECharts图表展示运营数据

## 演示数据包含

- 3个示范牧场（阳光牧场、绿洲奶牛场、绿源牧场）
- 300+头牛只档案
- 完整的电子耳标数据
- 30天的挤奶记录
- 环境监测数据
- 财务报表（近3个月）
- 预警和消息数据
- 溯源二维码

## 常见问题

### 1. 数据库连接失败
检查MySQL服务是否启动，确认.env文件中的数据库配置正确。

### 2. 端口被占用
修改backend/.env中的PORT或frontend/vite.config.js中的server.port。

### 3. 演示数据生成失败
确保数据库用户有足够权限，运行 `npm run seed:force` 会重置并重新生成数据。

### 4. 前端跨域问题
开发环境已配置代理，生产环境需要配置Nginx反向代理。

## 许可证

MIT License
