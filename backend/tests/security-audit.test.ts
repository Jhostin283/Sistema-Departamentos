import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';

describe('Verificación de Mitigaciones de Seguridad (PR 2 — Estado Endurecido)', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    const db = await createDatabase(':memory:');
    app = createApp(db);
  });

  it('[MITIGADO-01] A05: Cabeceras de seguridad HTTP presentes vía Helmet', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('[MITIGADO-02] A05: CORS rechaza orígenes no autorizados', async () => {
    const resUnauthorized = await request(app)
      .get('/api/buildings')
      .set('Origin', 'https://sitio-no-autorizado.example');
    expect(resUnauthorized.headers['access-control-allow-origin']).toBeUndefined();

    const resAllowed = await request(app)
      .get('/api/buildings')
      .set('Origin', 'http://localhost:5173');
    expect(resAllowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('[MITIGADO-03] A03/API3: Validación estricta Zod rechaza parámetros inválidos con 400', async () => {
    const resNeg = await request(app).get('/api/apartments?minPrice=-5000');
    expect(resNeg.status).toBe(400);

    const resInvalidId = await request(app).get('/api/buildings/abc');
    expect(resInvalidId.status).toBe(400);
  });

  it('[MITIGADO-04] A05: Error 500 oculta stack trace y detalles internos', async () => {
    const res = await request(app).get('/api/debug-error');
    expect(res.status).toBe(500);
    expect(res.body.stack).toBeUndefined();
    expect(res.body.error).toBe('Error interno del servidor');
  });

  it('[MITIGADO-05] A01: GET /api/inquiries exige X-Admin-Key y enmascara correos PII', async () => {
    const unauth = await request(app).get('/api/inquiries');
    expect(unauth.status).toBe(401);

    const auth = await request(app)
      .get('/api/inquiries')
      .set('X-Admin-Key', 'inmogeo-admin-2026');
    expect(auth.status).toBe(200);
    expect(auth.headers['cache-control']).toBe('no-store');
    expect(auth.body.data[0].buyer_email).toContain('***@');
    expect(auth.body.data[0].buyer_phone).toBeUndefined();
  });

  it('[MITIGADO-06] API6: Rechaza solicitudes sobre departamentos vendidos o con datos inválidos', async () => {
    const soldList = await request(app).get('/api/apartments?status=vendido');
    const soldId = soldList.body.data[0].id;

    const soldRes = await request(app).post('/api/inquiries').send({
      apartmentId: soldId,
      buyerName: 'Comprador Prueba',
      buyerEmail: 'comprador@ejemplo.pe',
      buyerPhone: '+51 999888777',
      financingType: 'contado',
    });
    expect(soldRes.status).toBe(409);

    const badEmailRes = await request(app).post('/api/inquiries').send({
      apartmentId: 1,
      buyerName: 'Comprador Prueba',
      buyerEmail: 'correo-invalido',
      buyerPhone: '123',
      financingType: 'contado',
    });
    expect(badEmailRes.status).toBe(400);
  });

  it('[MITIGADO-07] API4: Cabeceras de Rate Limiting activas en /api/*', async () => {
    const res = await request(app).get('/api/buildings');
    expect(res.headers['ratelimit-limit']).toBeDefined();
    expect(res.headers['ratelimit-remaining']).toBeDefined();
  });

  it('[MITIGADO-08] A03: Consultas con enum inválido o caracteres especiales no rompen SQL', async () => {
    const badStatus = await request(app).get('/api/apartments?status=invalido&buildingId=abc');
    expect(badStatus.status).toBe(400);

    const safeSearch = await request(app).get("/api/apartments?search=301'");
    expect(safeSearch.status).toBe(200);
    expect(Array.isArray(safeSearch.body.data)).toBe(true);
  });

  it('[MITIGADO-09] A01: PATCH /api/apartments/:id exige X-Admin-Key y valida payload', async () => {
    const unauth = await request(app).patch('/api/apartments/1').send({ price_usd: 350000 });
    expect(unauth.status).toBe(401);

    const updated = await request(app)
      .patch('/api/apartments/1')
      .set('X-Admin-Key', 'inmogeo-admin-2026')
      .send({ price_usd: 355000, status: 'reservado' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.price_usd).toBe(355000);
    expect(updated.body.data.status).toBe('reservado');
  });

  it('[MITIGADO-10] A07: POST /api/auth/login emite JWT HS256 y rechaza tokens manipulados', async () => {
    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'wrong-password' });
    expect(badLogin.status).toBe(401);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'InmoGeo2026!' });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.token as string;
    expect(token.split('.').length).toBe(3);

    const withJwt = await request(app)
      .get('/api/inquiries')
      .set('Authorization', `Bearer ${token}`);
    expect(withJwt.status).toBe(200);

    const tampered = await request(app)
      .get('/api/inquiries')
      .set('Authorization', `Bearer ${token}tampered`);
    expect(tampered.status).toBe(401);
  });
});
