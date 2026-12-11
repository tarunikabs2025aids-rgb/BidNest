process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const { findSystemMongod } = require('../config/db');
const Category = require('../models/Category');
const Requirement = require('../models/Requirement');
const ProviderProfile = require('../models/ProviderProfile');
const { processExpiredAuctions } = require('../services/cronService');

let mongoServer;

beforeAll(async () => {
  const systemBinary = findSystemMongod();
  mongoServer = await MongoMemoryServer.create(
    systemBinary
      ? { binary: { systemBinary }, instance: { storageEngine: 'wiredTiger' } }
      : undefined
  );
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('BidNest API — Auth, Bidding Rules, Anti-Sniping & Auto-Close', () => {
  let customerToken;
  let verifiedProviderToken;
  let pendingProviderToken;
  let categoryId;
  let requirementId;
  let bidId;

  test('1. Registers customer and providers, prevents unverified bidding', async () => {
    const cat = await Category.create({
      name: 'Painting',
      slug: 'painting',
      subcategories: ['Interior'],
    });
    categoryId = cat._id.toString();

    const custRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Customer',
      email: 'cust@test.com',
      password: 'Password123',
      role: 'customer',
      city: 'Coimbatore',
    });
    expect(custRes.statusCode).toBe(201);
    expect(custRes.body.success).toBe(true);
    customerToken = custRes.body.data.accessToken;

    const prov1Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Verified Painter',
      email: 'prov1@test.com',
      password: 'Password123',
      role: 'provider',
      city: 'Coimbatore',
      businessName: 'Verified Paint Co',
    });
    expect(prov1Res.statusCode).toBe(201);
    verifiedProviderToken = prov1Res.body.data.accessToken;

    // Approve provider 1 directly in DB for test
    await ProviderProfile.findOneAndUpdate(
      { user: prov1Res.body.data.user._id },
      { verificationStatus: 'verified' }
    );

    const prov2Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Pending Painter',
      email: 'prov2@test.com',
      password: 'Password123',
      role: 'provider',
      city: 'Coimbatore',
      businessName: 'Pending Paint Co',
    });
    expect(prov2Res.statusCode).toBe(201);
    pendingProviderToken = prov2Res.body.data.accessToken;
  });

  test('2. Customer creates an open reverse auction', async () => {
    const res = await request(app)
      .post('/api/v1/requirements')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: '2BHK Painting Test Auction',
        description: 'Full interior painting with primer and 2 coats emulsion',
        category: categoryId,
        budgetMin: 15000,
        budgetMax: 25000,
        city: 'Coimbatore',
        durationHours: 24,
        auctionType: 'open',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.status).toBe('open');
    requirementId = res.body.data._id;
  });

  test('3. Blocks unverified provider from bidding, allows verified provider', async () => {
    const blockedRes = await request(app)
      .post(`/api/v1/bids/requirement/${requirementId}`)
      .set('Authorization', `Bearer ${pendingProviderToken}`)
      .send({
        amount: 22000,
        deliveryDays: 5,
        message: 'Trying to bid while pending',
      });
    expect(blockedRes.statusCode).toBe(403);

    const okRes = await request(app)
      .post(`/api/v1/bids/requirement/${requirementId}`)
      .set('Authorization', `Bearer ${verifiedProviderToken}`)
      .send({
        amount: 22000,
        deliveryDays: 5,
        message: 'Verified initial bid',
      });
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.data.requirement.lowestBidAmount).toBe(22000);
    bidId = okRes.body.data.bid._id;
  });

  test('4. Reverse-auction rule rejects higher revised bid and accepts lower revised bid', async () => {
    const higherRes = await request(app)
      .post(`/api/v1/bids/requirement/${requirementId}`)
      .set('Authorization', `Bearer ${verifiedProviderToken}`)
      .send({
        amount: 23000,
        deliveryDays: 5,
        message: 'Trying to raise price',
      });
    expect(higherRes.statusCode).toBe(400);

    const lowerRes = await request(app)
      .post(`/api/v1/bids/requirement/${requirementId}`)
      .set('Authorization', `Bearer ${verifiedProviderToken}`)
      .send({
        amount: 19500,
        deliveryDays: 4,
        message: 'Lowering price to win',
      });
    expect(lowerRes.statusCode).toBe(200);
    expect(lowerRes.body.data.bid.history.length).toBe(1);
    expect(lowerRes.body.data.requirement.lowestBidAmount).toBe(19500);
  });

  test('5. Anti-sniping extends deadline when bid arrives in last 3 minutes', async () => {
    const soonEnd = new Date(Date.now() + 90 * 1000); // 1.5 mins left
    await Requirement.findByIdAndUpdate(requirementId, { endsAt: soonEnd });

    const snipeRes = await request(app)
      .post(`/api/v1/bids/requirement/${requirementId}`)
      .set('Authorization', `Bearer ${verifiedProviderToken}`)
      .send({
        amount: 18500,
        deliveryDays: 4,
        message: 'Last-minute competitive drop',
      });

    expect(snipeRes.statusCode).toBe(200);
    expect(snipeRes.body.data.extended).toBe(true);
    expect(snipeRes.body.data.requirement.extensionsCount).toBe(1);
  });

  test('6. Auto-close scheduler closes expired auction and customer can award + pay escrow', async () => {
    await Requirement.findByIdAndUpdate(requirementId, {
      endsAt: new Date(Date.now() - 5000),
    });

    const summary = await processExpiredAuctions();
    expect(summary.closedOrExpired).toBe(1);

    const reqCheck = await Requirement.findById(requirementId);
    expect(reqCheck.status).toBe('closed');

    const awardRes = await request(app)
      .post(`/api/v1/bids/${bidId}/award`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(awardRes.statusCode).toBe(200);
    expect(awardRes.body.data.order.agreedAmount).toBe(18500);

    const orderId = awardRes.body.data.order._id;
    const payRes = await request(app)
      .post(`/api/v1/orders/${orderId}/escrow/pay`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(payRes.statusCode).toBe(200);
    expect(payRes.body.data.order.escrowStatus).toBe('held');

    const releaseRes = await request(app)
      .post(`/api/v1/orders/${orderId}/escrow/release`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(releaseRes.statusCode).toBe(200);
    expect(releaseRes.body.data.order.status).toBe('completed');
    expect(releaseRes.body.data.order.escrowStatus).toBe('released');
  });
});
