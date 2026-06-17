const request = require('supertest');
const { app, startServer } = require('../src/app');
const { Traceability, MilkBatch, Farm, User } = require('../src/models');
const bcrypt = require('bcryptjs');

let server;
let authToken;
let testTraceCode;

beforeAll(async () => {
  server = await startServer();
  
  await Traceability.destroy({ where: {}, force: true });
  await MilkBatch.destroy({ where: {}, force: true });
  await Farm.destroy({ where: {}, force: true });
  await User.destroy({ where: {}, force: true });

  const admin = await User.create({
    username: 'traceadmin',
    password: bcrypt.hashSync('admin123', 10),
    realName: '溯源管理员',
    phone: '13800000003',
    email: 'traceadmin@example.com',
    role: 'admin',
    status: 'active'
  });

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ username: 'traceadmin', password: 'admin123' });
  
  authToken = loginRes.body.data.token;

  const farm = await Farm.create({
    farmNo: 'TRACEFARM001',
    name: '溯源测试牧场',
    address: '测试地址',
    province: '内蒙古',
    city: '呼和浩特',
    lng: 111.68,
    lat: 40.82,
    area: 200,
    scale: 150,
    certified: true,
    certificationNo: 'CERTTRACE001',
    status: 'active'
  });

  const batch = await MilkBatch.create({
    batchNo: 'TRACEBATCH001',
    farmId: farm.id,
    batchDate: new Date(),
    totalWeight: 1000,
    avgFat: 3.8,
    avgProtein: 3.4,
    avgLactose: 4.9,
    avgSomaticCell: 150000,
    avgBacteria: 10000,
    qualityGrade: 'good',
    inspectionStatus: 'qualified',
    status: 'stored',
    storageLocation: '冷藏库1号',
    operatorId: admin.id
  });

  const traceRes = await request(app)
    .post('/api/traceability/generate')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ batchId: batch.id });
  
  testTraceCode = traceRes.body.data.traceCode;
});

afterAll(async () => {
  if (server) {
    await server.close();
  }
});

describe('Traceability API', () => {
  describe('GET /api/traceability/query/:traceCode (public)', () => {
    it('should query traceability by code (public endpoint)', async () => {
      const res = await request(app)
        .get(`/api/traceability/query/${testTraceCode}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
      expect(res.body.data.traceCode).toBe(testTraceCode);
      expect(res.body.data).toHaveProperty('productName');
      expect(res.body.data).toHaveProperty('milkQuality');
    });

    it('should return error for invalid trace code', async () => {
      const res = await request(app)
        .get('/api/traceability/query/INVALIDCODE001');

      expect(res.statusCode).toBe(404);
    });
  });

  describe('GET /api/traceability/consumer/:traceCode (public)', () => {
    it('should get consumer friendly trace info', async () => {
      const res = await request(app)
        .get(`/api/traceability/consumer/${testTraceCode}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
      expect(res.body.data).toHaveProperty('product');
      expect(res.body.data).toHaveProperty('origin');
      expect(res.body.data).toHaveProperty('timeline');
      expect(Array.isArray(res.body.data.timeline)).toBe(true);
    });
  });

  describe('GET /api/traceability', () => {
    it('should get traceability list (requires auth)', async () => {
      const res = await request(app)
        .get('/api/traceability')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
      expect(res.body.data).toHaveProperty('list');
      expect(res.body.data).toHaveProperty('total');
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/traceability');

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/traceability/statistics', () => {
    it('should get traceability statistics', async () => {
      const res = await request(app)
        .get('/api/traceability/statistics')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
      expect(res.body.data).toHaveProperty('total');
      expect(res.body.data).toHaveProperty('byStatus');
    });
  });

  describe('GET /api/traceability/:id/qrcode', () => {
    it('should download qrcode image', async () => {
      const trace = await Traceability.findOne({
        where: { traceCode: testTraceCode }
      });

      const res = await request(app)
        .get(`/api/traceability/${trace.id}/qrcode`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toMatch(/image/);
    });
  });

  describe('POST /api/traceability/batch-generate', () => {
    it('should batch generate traceability codes', async () => {
      const farm = await Farm.findOne({ where: { farmNo: 'TRACEFARM001' } });
      const today = new Date();
      const startDate = new Date(today.setDate(today.getDate() - 30));
      const endDate = new Date();

      const res = await request(app)
        .post('/api/traceability/batch-generate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          farmId: farm.id,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString()
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });
});
