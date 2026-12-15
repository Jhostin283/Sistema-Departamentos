import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';

describe('Pruebas funcionales — API InmoGeo (Criterios de Aceptación)', () => {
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

  it('[CP-01] GET /api/buildings devuelve edificios con coordenadas y métricas', async () => {
    const res = await request(app).get('/api/buildings');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(4);
    expect(res.body.data[0]).toHaveProperty('latitude');
    expect(res.body.data[0]).toHaveProperty('longitude');
    expect(res.body.data[0]).toHaveProperty('available_count');

    const filtered = await request(app).get('/api/buildings?district=Castillo%20Grande');
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.every((b: { district: string }) => b.district === 'Castillo Grande')).toBe(true);
  });

  it('[CP-02] GET /api/buildings/:id devuelve edificio, departamentos ordenados y 404 si no existe', async () => {
    const res = await request(app).get('/api/buildings/1');
    expect(res.status).toBe(200);
    expect(res.body.data.name).toContain('Alameda');
    expect(Array.isArray(res.body.data.amenities)).toBe(true);
    expect(res.body.data.apartments.length).toBeGreaterThan(0);

    const notFound = await request(app).get('/api/buildings/9999');
    expect(notFound.status).toBe(404);
  });

  it('[CP-03] GET /api/apartments filtra por distrito, edificio, precio, estado, dormitorios y texto', async () => {
    const res = await request(app).get(
      '/api/apartments?buildingId=2&district=Castillo%20Grande&minPrice=200000&maxPrice=600000&bedrooms=3&status=disponible'
    );
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const apt of res.body.data) {
      expect(apt.building_district).toBe('Castillo Grande');
      expect(apt.bedrooms).toBeGreaterThanOrEqual(3);
      expect(apt.status).toBe('disponible');
    }

    const searchRes = await request(app).get('/api/apartments?search=702');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.some((a: { unit_code: string }) => a.unit_code.includes('702'))).toBe(true);

    const badRange = await request(app).get('/api/apartments?minPrice=500000&maxPrice=100000');
    expect(badRange.status).toBe(400);
  });

  it('[CP-04] POST /api/inquiries registra solicitud válida y devuelve 404 si departamento no existe', async () => {
    const res = await request(app).post('/api/inquiries').send({
      apartmentId: 1,
      buyerName: 'Lucía Paredes',
      buyerEmail: 'lucia@ejemplo.pe',
      buyerPhone: '+51 988111222',
      financingType: 'contado',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('registrada');

    const missingApt = await request(app).post('/api/inquiries').send({
      apartmentId: 9999,
      buyerName: 'Lucía Paredes',
      buyerEmail: 'lucia@ejemplo.pe',
      buyerPhone: '+51 988111222',
      financingType: 'contado',
    });
    expect(missingApt.status).toBe(404);
  });

  it('[CP-12] POST /api/inquiries permite reserva temporal por días y actualiza estado a reservado', async () => {
    const res = await request(app).post('/api/inquiries').send({
      apartmentId: 2,
      buyerName: 'Andrea Torres',
      buyerEmail: 'andrea@ejemplo.pe',
      buyerPhone: '+51 944333222',
      financingType: 'credito_hipotecario',
      requestType: 'reserva_temporal',
      visitDate: '2026-12-20',
      reservationDays: 7,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.requestType).toBe('reserva_temporal');
    expect(res.body.data.reservationDays).toBe(7);

    const bldRes = await request(app).get('/api/buildings/1');
    const updatedApt = bldRes.body.data.apartments.find((a: { id: number }) => a.id === 2);
    expect(updatedApt.status).toBe('reservado');
  });
});
