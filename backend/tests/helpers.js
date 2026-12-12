import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../app.js';
import { seedDatabase } from '../seed.js';

let mongod;

export async function startDb() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}

export async function stopDb() {
  await mongoose.disconnect();
  await mongod.stop();
}

export async function freshApp(options) {
  await seedDatabase();
  return createApp(options);
}

export async function signin(app, email, password = '123456') {
  const res = await request(app).post('/api/users/signin').send({ email, password });
  return res.body.token;
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });
