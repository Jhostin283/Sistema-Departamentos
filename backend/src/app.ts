import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { DatabaseSync } from 'node:sqlite';

export function createApp(db: DatabaseSync) {
  const app = express();

  // Configuración inicial sin helmet, sin límite estricto de payload y con CORS abierto
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'inmogeo-api', timestamp: new Date().toISOString() });
  });

  app.get('/api/buildings', (req: Request, res: Response) => {
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';

    const sql = district
      ? `SELECT b.*,
          (SELECT COUNT(*) FROM apartments a WHERE a.building_id = b.id AND a.status = 'disponible') as available_count,
          (SELECT COUNT(*) FROM apartments a WHERE a.building_id = b.id) as total_units,
          (SELECT MIN(a.price_usd) FROM apartments a WHERE a.building_id = b.id AND a.status = 'disponible') as min_price_usd,
          (SELECT MAX(a.price_usd) FROM apartments a WHERE a.building_id = b.id) as max_price_usd
         FROM buildings b WHERE b.district = ? ORDER BY b.id ASC`
      : `SELECT b.*,
          (SELECT COUNT(*) FROM apartments a WHERE a.building_id = b.id AND a.status = 'disponible') as available_count,
          (SELECT COUNT(*) FROM apartments a WHERE a.building_id = b.id) as total_units,
          (SELECT MIN(a.price_usd) FROM apartments a WHERE a.building_id = b.id AND a.status = 'disponible') as min_price_usd,
          (SELECT MAX(a.price_usd) FROM apartments a WHERE a.building_id = b.id) as max_price_usd
         FROM buildings b ORDER BY b.id ASC`;

    const rows = district ? db.prepare(sql).all(district) : db.prepare(sql).all();
    const buildings = rows.map((row: Record<string, unknown>) => ({
      ...row,
      amenities: JSON.parse(String(row.amenities || '[]')),
    }));

    res.json({ data: buildings });
  });

  app.get('/api/buildings/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const building = db.prepare('SELECT * FROM buildings WHERE id = ?').get(id) as Record<string, unknown> | undefined;

    if (!building) {
      res.status(404).json({ error: 'Edificio no encontrado' });
      return;
    }

    const apartments = db
      .prepare('SELECT * FROM apartments WHERE building_id = ? ORDER BY floor ASC, unit_code ASC')
      .all(id);

    res.json({
      data: {
        ...building,
        amenities: JSON.parse(String(building.amenities || '[]')),
        apartments,
      },
    });
  });

  app.get('/api/apartments', (req: Request, res: Response) => {
    const { buildingId, district, minPrice, maxPrice, bedrooms, status, search } = req.query;

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (buildingId) {
      conditions.push('a.building_id = ?');
      params.push(Number(buildingId));
    }
    if (district && typeof district === 'string') {
      conditions.push('b.district = ?');
      params.push(district);
    }
    if (minPrice) {
      conditions.push('a.price_usd >= ?');
      params.push(Number(minPrice));
    }
    if (maxPrice) {
      conditions.push('a.price_usd <= ?');
      params.push(Number(maxPrice));
    }
    if (bedrooms) {
      conditions.push('a.bedrooms >= ?');
      params.push(Number(bedrooms));
    }
    if (status && typeof status === 'string') {
      conditions.push('a.status = ?');
      params.push(status);
    }
    if (search && typeof search === 'string') {
      conditions.push('(a.unit_code LIKE ? OR b.name LIKE ? OR b.district LIKE ?)');
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT a.*, b.name as building_name, b.address as building_address, b.district as building_district,
             b.latitude as building_latitude, b.longitude as building_longitude
      FROM apartments a
      JOIN buildings b ON b.id = a.building_id
      ${whereClause}
      ORDER BY b.id ASC, a.floor ASC, a.unit_code ASC
    `;

    const apartments = db.prepare(sql).all(...params);
    res.json({ data: apartments });
  });

  app.post('/api/inquiries', (req: Request, res: Response) => {
    const { apartmentId, buyerName, buyerEmail, buyerPhone, financingType, notes } = req.body || {};

    if (!apartmentId || !buyerName || !buyerEmail || !buyerPhone) {
      res.status(400).json({ error: 'Faltan campos obligatorios' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO inquiries (apartment_id, buyer_name, buyer_email, buyer_phone, financing_type, notes)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        Number(apartmentId),
        String(buyerName),
        String(buyerEmail),
        String(buyerPhone),
        String(financingType || 'contado'),
        notes ? String(notes) : null
      );

    res.status(201).json({
      data: {
        id: Number(result.lastInsertRowid),
        apartmentId: Number(apartmentId),
        status: 'registrada',
      },
    });
  });

  app.get('/api/inquiries', (_req: Request, res: Response) => {
    const rows = db
      .prepare(
        `SELECT i.*, a.unit_code, b.name as building_name
         FROM inquiries i
         JOIN apartments a ON a.id = i.apartment_id
         JOIN buildings b ON b.id = a.building_id
         ORDER BY i.id DESC`
      )
      .all();

    res.json({ data: rows });
  });

  // Endpoint para provocar prueba de manejo de errores
  app.get('/api/debug-error', () => {
    throw new Error('Error interno simulado de base de datos');
  });

  // Manejador de errores que expone detalles internos y stack trace
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({
      error: err.message,
      stack: err.stack,
    });
  });

  return app;
}
