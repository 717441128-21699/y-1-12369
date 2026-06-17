const request = require('supertest');
const { app, startServer } = require('../src/app');
const { User, Cow, Farm, Barn, EarTag } = require('../src/models');
const bcrypt = require('bcryptjs');

let server;
let authToken;
let testCowId;
let testFarmId;
let testBarnId;

beforeAll(async () => {
  server = await startServer();
  
  await User.destroy({ where: {}, force: true });
  await Cow.destroy({ where: {}, force: true });
  await Farm.destroy({ where: {}, force: true });
  await Barn.destroy({ where: {}, force: true });

  const admin = await User.create({
    username: 'testadmin',
    password: bcrypt.hashSync('admin123', 10),
    realName: '测试管理员',
    phone: '13800000002',
    email: 'admin2@example.com',
    role: 'admin',
    status: 'active'
  });

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ username: 'testadmin', password: 'admin123' });
  
  authToken = loginRes.body.data.token;

  const farm = await Farm.create({
    farmNo: 'TESTFARM001',
    name: '测试牧场',
    address: '测试地址',
    province: '河北省',
    city: '石家庄市',
    lng: 114.52,
    lat: 38.15,
    area: 100,
    scale: 100,
    certified: true,
    certificationNo: 'CERT001',
    status: 'active'
  });
  testFarmId = farm.id;

  const barn = await Barn.create({
    barnNo: 'TESTBARN001',
    name: '测试牛舍',
    barnType: '泌乳牛舍',
    farmId: testFarmId,
    capacity: 50,
    currentCount: 0,
    managerId: admin.id,
    area: 300,
    status: 'active'
  });
  testBarnId = barn.id;
});

afterAll(async () => {
  if (server) {
    await server.close();
  }
});

describe('Cow API', () => {
  const testCowData = {
    cowNo: 'TESTCOW001',
    name: '测试奶牛001',
    breed: '荷斯坦奶牛',
    gender: 'female',
    farmId: testFarmId,
    barnId: testBarnId,
    birthDate: '2020-01-01',
    weight: 550,
    height: 145,
    parity: 2,
    healthStatus: 'healthy',
    reproductionStatus: 'lactating',
    lactationDays: 150,
    dailyMilkYield: 30,
    status: 'active'
  };

  describe('POST /api/cows', () => {
    it('should create a new cow', async () => {
      const res = await request(app)
        .post('/api/cows')
        .set('Authorization', `Bearer ${authToken}`)
        .send(testCowData);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.cowNo).toBe(testCowData.cowNo);
      testCowId = res.body.data.id;
    });

    it('should return error for duplicate cowNo', async () => {
      const res = await request(app)
        .post('/api/cows')
        .set('Authorization', `Bearer ${authToken}`)
        .send(testCowData);

      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/cows', () => {
    it('should get cow list with pagination', async () => {
      const res = await request(app)
        .get('/api/cows?page=1&pageSize=10')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
      expect(res.body.data).toHaveProperty('list');
      expect(res.body.data).toHaveProperty('total');
      expect(Array.isArray(res.body.data.list)).toBe(true);
    });

    it('should filter cows by farmId', async () => {
      const res = await request(app)
        .get(`/api/cows?farmId=${testFarmId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
    });

    it('should search cows by cowNo', async () => {
      const res = await request(app)
        .get('/api/cows?keyword=TEST')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
    });
  });

  describe('GET /api/cows/:id', () => {
    it('should get cow by id', async () => {
      const res = await request(app)
        .get(`/api/cows/${testCowId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
      expect(res.body.data.id).toBe(testCowId);
      expect(res.body.data.cowNo).toBe(testCowData.cowNo);
    });

    it('should return 404 for non-existent cow', async () => {
      const res = await request(app)
        .get('/api/cows/999999')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(404);
    });
  });

  describe('PUT /api/cows/:id', () => {
    it('should update cow information', async () => {
      const updateData = {
        name: '测试奶牛001-更新',
        weight: 560
      };

      const res = await request(app)
        .put(`/api/cows/${testCowId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
      expect(res.body.data.name).toBe(updateData.name);
      expect(res.body.data.weight).toBe(updateData.weight);
    });
  });

  describe('POST /api/cows/:id/analyze-health', () => {
    it('should analyze cow health', async () => {
      const res = await request(app)
        .post(`/api/cows/${testCowId}/analyze-health`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
    });
  });

  describe('DELETE /api/cows/:id', () => {
    it('should delete cow', async () => {
      const res = await request(app)
        .delete(`/api/cows/${testCowId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
    });
  });
});
