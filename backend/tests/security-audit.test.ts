import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';

describe('Evidencia de Auditoría de Seguridad (PR 1 — Estado Inicial Vulnerable)', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    const db = createDatabase(':memory:');
    app = createApp(db);
  });

  it('[HALLAZGO-01] A05: Ausencia de cabeceras de seguridad HTTP (Helmet)', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBeUndefined();
    expect(res.headers['x-frame-options']).toBeUndefined();
    expect(res.headers['content-security-policy']).toBeUndefined();
  });

  it('[HALLAZGO-02] A05: Política CORS permisiva (Access-Control-Allow-Origin: *)', async () => {
    const res = await request(app).get('/api/buildings').set('Origin', 'https://sitio-no-autorizado.example');
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('[HALLAZGO-03] A03/API3: Falta de validación estricta en filtros numéricos y formatos', async () => {
    const res = await request(app).get('/api/apartments?minPrice=-5000');
    expect(res.status).toBe(200);
  });

  it('[HALLAZGO-04] A05: Fuga de stack trace en respuestas de error 500', async () => {
    const res = await request(app).get('/api/debug-error');
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('stack');
    expect(String(res.body.stack)).toContain('Error:');
  });

  it('[HALLAZGO-05] A01: Exposición pública de PII en GET /api/inquiries sin control de acceso', async () => {
    const res = await request(app).get('/api/inquiries');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].buyer_email).toContain('@');
  });

  it('[HALLAZGO-06] API6: Permite registrar solicitudes sobre departamentos ya vendidos', async () => {
    // El departamento 4 (1801-A) tiene estado 'vendido' en el seed
    const res = await request(app).post('/api/inquiries').send({
      apartmentId: 4,
      buyerName: 'Prueba Negocio',
      buyerEmail: 'correo-invalido',
      buyerPhone: '123',
      financingType: 'contado',
    });
    expect(res.status).toBe(201);
  });

  it('[HALLAZGO-07] API4: Ausencia de cabeceras de Rate Limiting', async () => {
    const res = await request(app).get('/api/buildings');
    expect(res.headers['ratelimit-limit']).toBeUndefined();
    expect(res.headers['x-ratelimit-limit']).toBeUndefined();
  });
});
