import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';

describe('Pruebas funcionales — API InmoGeo', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    const db = await createDatabase(':memory:');
    app = createApp(db);
  });

  it('GET /api/health responde ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/buildings devuelve edificios con coordenadas geográficas', async () => {
    const res = await request(app).get('/api/buildings');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(4);
    expect(res.body.data[0]).toHaveProperty('latitude');
    expect(res.body.data[0]).toHaveProperty('longitude');
  });

  it('GET /api/buildings/:id devuelve edificio y sus departamentos', async () => {
    const res = await request(app).get('/api/buildings/1');
    expect(res.status).toBe(200);
    expect(res.body.data.name).toContain('Mirador');
    expect(res.body.data.apartments.length).toBeGreaterThan(0);
  });

  it('GET /api/apartments filtra por distrito y dormitorios', async () => {
    const res = await request(app).get('/api/apartments?district=Miraflores&bedrooms=3');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const apt of res.body.data) {
      expect(apt.building_district).toBe('Miraflores');
      expect(apt.bedrooms).toBeGreaterThanOrEqual(3);
    }
  });

  it('POST /api/inquiries registra una solicitud válida', async () => {
    const res = await request(app).post('/api/inquiries').send({
      apartmentId: 1,
      buyerName: 'Lucía Paredes',
      buyerEmail: 'lucia@ejemplo.pe',
      buyerPhone: '+51 988111222',
      financingType: 'contado',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('registrada');
  });
});
