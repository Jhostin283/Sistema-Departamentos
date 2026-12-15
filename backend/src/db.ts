import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncType, SQLInputValue } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

const require = createRequire(import.meta.url);

export interface DbClient {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  execute(sql: string, params?: unknown[]): Promise<{ lastInsertRowid?: number }>;
  close(): Promise<void>;
}

export interface ApartmentSeed {
  building_id: number;
  unit_code: string;
  tower: string;
  floor: number;
  area_total_m2: number;
  area_covered_m2: number;
  bedrooms: number;
  bathrooms: number;
  parking_spots: number;
  view_type: string;
  orientation: string;
  price_usd: number;
  maintenance_fee_usd: number;
  has_balcony: number;
  has_storage: number;
  finishes: string;
  description: string;
  status: 'disponible' | 'reservado' | 'vendido';
}

function toPgPlaceholders(sql: string): string {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

export async function createDatabase(dbPath?: string): Promise<DbClient> {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl && dbPath !== ':memory:') {
    return createPostgresDatabase(databaseUrl);
  }
  return createSqliteDatabase(dbPath);
}

async function createPostgresDatabase(connectionString: string): Promise<DbClient> {
  const pool = new Pool({ connectionString });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS buildings (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      district TEXT NOT NULL,
      city TEXT NOT NULL,
      latitude DOUBLE PRECISION NOT NULL,
      longitude DOUBLE PRECISION NOT NULL,
      total_floors INTEGER NOT NULL,
      delivery_year INTEGER NOT NULL,
      amenities TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS apartments (
      id SERIAL PRIMARY KEY,
      building_id INTEGER NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
      unit_code TEXT NOT NULL,
      tower TEXT NOT NULL,
      floor INTEGER NOT NULL,
      area_total_m2 DOUBLE PRECISION NOT NULL,
      area_covered_m2 DOUBLE PRECISION NOT NULL,
      bedrooms INTEGER NOT NULL,
      bathrooms DOUBLE PRECISION NOT NULL,
      parking_spots INTEGER NOT NULL,
      view_type TEXT NOT NULL,
      orientation TEXT NOT NULL,
      price_usd DOUBLE PRECISION NOT NULL,
      maintenance_fee_usd DOUBLE PRECISION NOT NULL DEFAULT 65,
      has_balcony INTEGER NOT NULL DEFAULT 1,
      has_storage INTEGER NOT NULL DEFAULT 0,
      finishes TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('disponible', 'reservado', 'vendido'))
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id SERIAL PRIMARY KEY,
      apartment_id INTEGER NOT NULL REFERENCES apartments(id) ON DELETE CASCADE,
      buyer_name TEXT NOT NULL,
      buyer_email TEXT NOT NULL,
      buyer_phone TEXT NOT NULL,
      financing_type TEXT NOT NULL,
      request_type TEXT NOT NULL DEFAULT 'visita',
      visit_date TEXT NOT NULL DEFAULT '',
      visit_time_slot TEXT,
      reservation_days INTEGER,
      notes TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE apartments ADD COLUMN IF NOT EXISTS maintenance_fee_usd DOUBLE PRECISION NOT NULL DEFAULT 180;
    ALTER TABLE apartments ADD COLUMN IF NOT EXISTS has_balcony INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE apartments ADD COLUMN IF NOT EXISTS has_storage INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE apartments ADD COLUMN IF NOT EXISTS finishes TEXT NOT NULL DEFAULT '';
    ALTER TABLE apartments ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
    ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS request_type TEXT NOT NULL DEFAULT 'visita';
    ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS visit_date TEXT NOT NULL DEFAULT '';
    ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS visit_time_slot TEXT;
    ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS reservation_days INTEGER;
  `);

  const client: DbClient = {
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      const res = await pool.query(toPgPlaceholders(sql), params);
      return res.rows as T[];
    },
    async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | undefined> {
      const res = await pool.query(toPgPlaceholders(sql), params);
      return res.rows[0] as T | undefined;
    },
    async execute(sql: string, params: unknown[] = []): Promise<{ lastInsertRowid?: number }> {
      const pgSql = toPgPlaceholders(sql);
      const isInsert = /^\s*INSERT\s+/i.test(pgSql) && !/RETURNING\s+/i.test(pgSql);
      const res = await pool.query(isInsert ? `${pgSql} RETURNING id` : pgSql, params);
      return {
        lastInsertRowid: res.rows[0]?.id !== undefined ? Number(res.rows[0].id) : undefined,
      };
    },
    async close(): Promise<void> {
      await pool.end();
    },
  };

  const countRow = await client.queryOne<{ total: string | number }>('SELECT COUNT(*) as total FROM buildings');
  if (Number(countRow?.total ?? 0) === 0) {
    await seedDatabase(client);
  }

  return client;
}

async function createSqliteDatabase(dbPath?: string): Promise<DbClient> {
  const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');
  const resolvedPath = dbPath ?? process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'inmogeo.sqlite');
  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db: DatabaseSyncType = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS buildings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      district TEXT NOT NULL,
      city TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      total_floors INTEGER NOT NULL,
      delivery_year INTEGER NOT NULL,
      amenities TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS apartments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      building_id INTEGER NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
      unit_code TEXT NOT NULL,
      tower TEXT NOT NULL,
      floor INTEGER NOT NULL,
      area_total_m2 REAL NOT NULL,
      area_covered_m2 REAL NOT NULL,
      bedrooms INTEGER NOT NULL,
      bathrooms REAL NOT NULL,
      parking_spots INTEGER NOT NULL,
      view_type TEXT NOT NULL,
      orientation TEXT NOT NULL,
      price_usd REAL NOT NULL,
      maintenance_fee_usd REAL NOT NULL DEFAULT 65,
      has_balcony INTEGER NOT NULL DEFAULT 1,
      has_storage INTEGER NOT NULL DEFAULT 0,
      finishes TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('disponible', 'reservado', 'vendido'))
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      apartment_id INTEGER NOT NULL REFERENCES apartments(id) ON DELETE CASCADE,
      buyer_name TEXT NOT NULL,
      buyer_email TEXT NOT NULL,
      buyer_phone TEXT NOT NULL,
      financing_type TEXT NOT NULL,
      request_type TEXT NOT NULL DEFAULT 'visita',
      visit_date TEXT NOT NULL DEFAULT '',
      visit_time_slot TEXT,
      reservation_days INTEGER,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const client: DbClient = {
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      return db.prepare(sql).all(...(params as SQLInputValue[])) as T[];
    },
    async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | undefined> {
      return db.prepare(sql).get(...(params as SQLInputValue[])) as T | undefined;
    },
    async execute(sql: string, params: unknown[] = []): Promise<{ lastInsertRowid?: number }> {
      const res = db.prepare(sql).run(...(params as SQLInputValue[]));
      return { lastInsertRowid: Number(res.lastInsertRowid) };
    },
    async close(): Promise<void> {
      db.close();
    },
  };

  const countRow = await client.queryOne<{ total: number }>('SELECT COUNT(*) as total FROM buildings');
  if (Number(countRow?.total ?? 0) === 0) {
    await seedDatabase(client);
  }

  return client;
}

async function seedDatabase(db: DbClient): Promise<void> {
  const buildings = [
    {
      name: 'Residencial Alameda del Huallaga',
      address: 'Av. Alameda Perú 420',
      district: 'Rupa-Rupa (Tingo María)',
      city: 'Tingo María',
      latitude: -9.2953,
      longitude: -76.0003,
      total_floors: 10,
      delivery_year: 2026,
      amenities: JSON.stringify(['Terraza mirador', 'Gimnasio equipado', 'Coworking', 'Estacionamiento techado', 'Seguridad 24/7']),
      description: 'Proyecto moderno en pleno centro de Tingo María a dos cuadras de la Plaza de Armas y con vista al río Huallaga.',
    },
    {
      name: 'Condominio Vista Bella Durmiente',
      address: 'Av. Iquitos 315',
      district: 'Castillo Grande',
      city: 'Tingo María',
      latitude: -9.2775,
      longitude: -76.0128,
      total_floors: 8,
      delivery_year: 2027,
      amenities: JSON.stringify(['Piscina tropical', 'Área de parrillas', 'Zona pet friendly', 'Jardines internos', 'Vigilancia 24/7']),
      description: 'Departamentos ventilados en Castillo Grande con vista panorámica hacia la cadena montañosa de la Bella Durmiente.',
    },
    {
      name: 'Torre Jardines de la UNAS',
      address: 'Av. Universitaria Km 1.5',
      district: 'Rupa-Rupa (Tingo María)',
      city: 'Tingo María',
      latitude: -9.3112,
      longitude: -75.9964,
      total_floors: 7,
      delivery_year: 2026,
      amenities: JSON.stringify(['Sala de estudio', 'Estacionamiento de bicicletas', 'Lavandería común', 'Rooftop lounge']),
      description: 'Edificio residencial en zona universitaria de Tingo María, ideal para familias, docentes e inversión inmobiliaria.',
    },
    {
      name: 'Parque Ecológico Las Palmas',
      address: 'Carretera Central Km 6',
      district: 'Mariano Dámaso Beraún',
      city: 'Tingo María',
      latitude: -9.3665,
      longitude: -75.9912,
      total_floors: 6,
      delivery_year: 2026,
      amenities: JSON.stringify(['Áreas verdes privadas', 'Club house', 'Cancha multiusos', 'Zona de juegos infantiles']),
      description: 'Conjunto eco-residencial en Las Palmas rodeado de naturaleza y clima amazónico a minutos de la ciudad.',
    },
  ];

  const buildingIds: number[] = [];
  for (const b of buildings) {
    const res = await db.execute(
      `INSERT INTO buildings (name, address, district, city, latitude, longitude, total_floors, delivery_year, amenities, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.name, b.address, b.district, b.city, b.latitude, b.longitude, b.total_floors, b.delivery_year, b.amenities, b.description]
    );
    buildingIds.push(Number(res.lastInsertRowid));
  }

  const apartments: ApartmentSeed[] = [
    { building_id: buildingIds[0], unit_code: '301-A', tower: 'Torre A', floor: 3, area_total_m2: 92.5, area_covered_m2: 84.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Río Huallaga', orientation: 'Oeste', price_usd: 345000, maintenance_fee_usd: 190, has_balcony: 1, has_storage: 0, finishes: 'Porcelanato mate, tablero de granito, cocina equipada con campana', description: 'Sala-comedor con balcón panorámico, cocina americana, lavandería ventilada y dormitorio principal con baño privado.', status: 'disponible' },
    { building_id: buildingIds[0], unit_code: '502-B', tower: 'Torre B', floor: 5, area_total_m2: 108.0, area_covered_m2: 96.0, bedrooms: 3, bathrooms: 2, parking_spots: 1, view_type: 'Ciudad', orientation: 'Sur', price_usd: 395000, maintenance_fee_usd: 220, has_balcony: 1, has_storage: 0, finishes: 'Porcelanato español, cocina equipada, clósets en melamina texturizada', description: 'Excelente distribución de 3 dormitorios con sala de estar y vista despejada al centro de Tingo María.', status: 'disponible' },
    { building_id: buildingIds[0], unit_code: '604-A', tower: 'Torre A', floor: 6, area_total_m2: 82.0, area_covered_m2: 75.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Río Huallaga', orientation: 'Noroeste', price_usd: 310000, maintenance_fee_usd: 175, has_balcony: 1, has_storage: 0, finishes: 'Piso laminado, tablero de cuarzo, luminarias LED empotradas', description: 'Ideal para pareja o ejecutivo, balcón amplio hacia la ribera del Huallaga.', status: 'disponible' },
    { building_id: buildingIds[0], unit_code: '702-A', tower: 'Torre A', floor: 7, area_total_m2: 128.0, area_covered_m2: 114.0, bedrooms: 3, bathrooms: 2.5, parking_spots: 2, view_type: 'Bella Durmiente', orientation: 'Oeste', price_usd: 480000, maintenance_fee_usd: 260, has_balcony: 1, has_storage: 1, finishes: 'Piso laminado alemán, muebles altos/bajos en melamina, luminarias LED', description: 'Amplio departamento familiar con doble balcón, sala de estar, 3 dormitorios con clósets empotrados y depósito en sótano.', status: 'disponible' },
    { building_id: buildingIds[0], unit_code: '904-B', tower: 'Torre B', floor: 9, area_total_m2: 145.0, area_covered_m2: 130.0, bedrooms: 3, bathrooms: 3, parking_spots: 2, view_type: 'Río Huallaga', orientation: 'Suroeste', price_usd: 560000, maintenance_fee_usd: 300, has_balcony: 1, has_storage: 1, finishes: 'Acabados premium, grifería minimalista, ventanas insuladas anti-ruido', description: 'Unidad en piso alto con excelente ventilación cruzada, cocina cerrada, cuarto de servicio y terraza privada.', status: 'reservado' },
    { building_id: buildingIds[0], unit_code: '1001-A', tower: 'Torre A', floor: 10, area_total_m2: 210.0, area_covered_m2: 170.0, bedrooms: 4, bathrooms: 4, parking_spots: 3, view_type: 'Ciudad y Río', orientation: 'Oeste', price_usd: 780000, maintenance_fee_usd: 380, has_balcony: 1, has_storage: 1, finishes: 'Penthouse con mármol en baños, cocina isla en cuarzo y aire acondicionado', description: 'Penthouse exclusivo con terraza BBQ privada, estudio independiente y vista 270° de Tingo María.', status: 'vendido' },

    { building_id: buildingIds[1], unit_code: '202-N', tower: 'Torre Norte', floor: 2, area_total_m2: 110.0, area_covered_m2: 98.0, bedrooms: 3, bathrooms: 2, parking_spots: 1, view_type: 'Bella Durmiente', orientation: 'Norte', price_usd: 390000, maintenance_fee_usd: 210, has_balcony: 1, has_storage: 0, finishes: 'Porcelanato antideslizante, mesada de granito, mamparas de vidrio templado', description: 'Distribución funcional con vista directa a la Bella Durmiente, iluminación natural de mañana y lavandería independiente.', status: 'disponible' },
    { building_id: buildingIds[1], unit_code: '304-S', tower: 'Torre Sur', floor: 3, area_total_m2: 76.0, area_covered_m2: 70.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Jardines', orientation: 'Este', price_usd: 285000, maintenance_fee_usd: 160, has_balcony: 1, has_storage: 0, finishes: 'Cerámico rectificado, cocina equipada, clósets completos', description: 'Departamento luminoso frente a áreas verdes y piscina del condominio.', status: 'disponible' },
    { building_id: buildingIds[1], unit_code: '501-N', tower: 'Torre Norte', floor: 5, area_total_m2: 138.0, area_covered_m2: 124.0, bedrooms: 3, bathrooms: 3, parking_spots: 2, view_type: 'Bella Durmiente', orientation: 'Noreste', price_usd: 505000, maintenance_fee_usd: 270, has_balcony: 1, has_storage: 1, finishes: 'Madera estructurada en dormitorios, cocina equipada, closets completos', description: 'Departamento esquinero de alta frescura, balcón amplio para comedor exterior y baño con tina en suite principal.', status: 'disponible' },
    { building_id: buildingIds[1], unit_code: '603-S', tower: 'Torre Sur', floor: 6, area_total_m2: 88.0, area_covered_m2: 80.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Jardines', orientation: 'Este', price_usd: 320000, maintenance_fee_usd: 175, has_balcony: 1, has_storage: 0, finishes: 'Cerámico rectificado, reposteros altos, terma eléctrica instalada', description: 'Ideal para pareja o familia joven, vista a piscina y jardines internos del condominio.', status: 'disponible' },
    { building_id: buildingIds[1], unit_code: '702-N', tower: 'Torre Norte', floor: 7, area_total_m2: 122.0, area_covered_m2: 110.0, bedrooms: 3, bathrooms: 2.5, parking_spots: 2, view_type: 'Bella Durmiente', orientation: 'Norte', price_usd: 448000, maintenance_fee_usd: 245, has_balcony: 1, has_storage: 1, finishes: 'Piso porcelanato, cocina isla en cuarzo, puertas acústicas', description: 'Piso alto con vista panorámica despejada y depósito incluido.', status: 'disponible' },
    { building_id: buildingIds[1], unit_code: '801-N', tower: 'Torre Norte', floor: 8, area_total_m2: 175.0, area_covered_m2: 150.0, bedrooms: 4, bathrooms: 3.5, parking_spots: 2, view_type: 'Bella Durmiente', orientation: 'Norte', price_usd: 660000, maintenance_fee_usd: 330, has_balcony: 1, has_storage: 1, finishes: 'Acabados de lujo, doble lavatorio en mármol, sistema de iluminación inteligente', description: 'Dúplex en último piso con terraza panorámica hacia la cordillera y zona social integrada.', status: 'reservado' },

    { building_id: buildingIds[2], unit_code: '203-U', tower: 'Única', floor: 2, area_total_m2: 58.0, area_covered_m2: 52.0, bedrooms: 1, bathrooms: 1, parking_spots: 0, view_type: 'Interior', orientation: 'Sur', price_usd: 205000, maintenance_fee_usd: 120, has_balcony: 0, has_storage: 0, finishes: 'Porcelanato, kitchenette con muebles altos/bajos, baño moderno', description: 'Loft práctico a pasos de la UNAS, excelente rentabilidad para alquiler o primera vivienda.', status: 'disponible' },
    { building_id: buildingIds[2], unit_code: '302-U', tower: 'Única', floor: 3, area_total_m2: 68.0, area_covered_m2: 62.0, bedrooms: 2, bathrooms: 1.5, parking_spots: 1, view_type: 'Exterior', orientation: 'Este', price_usd: 245000, maintenance_fee_usd: 140, has_balcony: 1, has_storage: 0, finishes: 'Porcelanato mate, tablero de granito, clósets instalados', description: 'Departamento de 2 dormitorios con buena entrada de luz matutina.', status: 'disponible' },
    { building_id: buildingIds[2], unit_code: '401-U', tower: 'Única', floor: 4, area_total_m2: 78.5, area_covered_m2: 71.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Exterior', orientation: 'Oeste', price_usd: 278000, maintenance_fee_usd: 160, has_balcony: 1, has_storage: 0, finishes: 'Piso cerámico tipo madera, tablero de cuarzo, clósets instalados', description: 'Dos dormitorios amplios, sala iluminada con balcón a la avenida y espacio dedicado para home office.', status: 'disponible' },
    { building_id: buildingIds[2], unit_code: '504-U', tower: 'Única', floor: 5, area_total_m2: 96.0, area_covered_m2: 86.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Ciudad', orientation: 'Noroeste', price_usd: 332000, maintenance_fee_usd: 185, has_balcony: 1, has_storage: 1, finishes: 'Porcelanato pulido, cocina equipada, puertas contraplacadas en cedro', description: 'Departamento silencioso en piso intermedio con depósito incluido.', status: 'vendido' },
    { building_id: buildingIds[2], unit_code: '603-U', tower: 'Única', floor: 6, area_total_m2: 102.0, area_covered_m2: 92.0, bedrooms: 3, bathrooms: 2, parking_spots: 1, view_type: 'Bosque UNAS', orientation: 'Oeste', price_usd: 368000, maintenance_fee_usd: 205, has_balcony: 1, has_storage: 1, finishes: 'Acabados contemporáneos, cocina americana, luminarias LED', description: 'Tres dormitorios amplios frente a la reserva boscosa universitaria.', status: 'disponible' },
    { building_id: buildingIds[2], unit_code: '701-U', tower: 'Única', floor: 7, area_total_m2: 115.0, area_covered_m2: 95.0, bedrooms: 3, bathrooms: 2.5, parking_spots: 2, view_type: 'Bosque UNAS', orientation: 'Oeste', price_usd: 415000, maintenance_fee_usd: 230, has_balcony: 1, has_storage: 1, finishes: 'Acabados superiores, techo alto, mamparas herméticas', description: 'Vista privilegiada a las áreas verdes universitarias, terraza amplia y doble cochera lineal.', status: 'disponible' },

    { building_id: buildingIds[3], unit_code: '104-B1', tower: 'Bloque 1', floor: 1, area_total_m2: 124.0, area_covered_m2: 98.0, bedrooms: 3, bathrooms: 2.5, parking_spots: 2, view_type: 'Parque', orientation: 'Este', price_usd: 405000, maintenance_fee_usd: 215, has_balcony: 1, has_storage: 1, finishes: 'Porcelanato rústico en terraza, cocina amplia con isla, jardín privado', description: 'Primer piso con patio privado de 26 m² ideal para familias con niños o mascotas.', status: 'disponible' },
    { building_id: buildingIds[3], unit_code: '201-B2', tower: 'Bloque 2', floor: 2, area_total_m2: 74.0, area_covered_m2: 68.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Parque', orientation: 'Norte', price_usd: 258000, maintenance_fee_usd: 150, has_balcony: 1, has_storage: 0, finishes: 'Cerámico mate, reposteros altos/bajos, mampara de vidrio', description: 'Departamento funcional en segundo piso rodeado de jardines.', status: 'disponible' },
    { building_id: buildingIds[3], unit_code: '302-B1', tower: 'Bloque 1', floor: 3, area_total_m2: 105.0, area_covered_m2: 96.0, bedrooms: 3, bathrooms: 2, parking_spots: 1, view_type: 'Parque', orientation: 'Norte', price_usd: 342000, maintenance_fee_usd: 195, has_balcony: 1, has_storage: 0, finishes: 'Pisos cerámicos frescos, muebles de cocina en roble, ducha española', description: 'Excelente ventilación natural y vista directa al parque central del condominio.', status: 'disponible' },
    { building_id: buildingIds[3], unit_code: '401-B2', tower: 'Bloque 2', floor: 4, area_total_m2: 88.0, area_covered_m2: 81.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Montaña', orientation: 'Sur', price_usd: 289000, maintenance_fee_usd: 170, has_balcony: 1, has_storage: 0, finishes: 'Porcelanato mate, tablero de granito, luminarias empotradas', description: 'Ambiente tranquilo rodeado de vegetación amazónica a 10 minutos del centro.', status: 'disponible' },
    { building_id: buildingIds[3], unit_code: '503-B1', tower: 'Bloque 1', floor: 5, area_total_m2: 118.0, area_covered_m2: 108.0, bedrooms: 3, bathrooms: 2.5, parking_spots: 2, view_type: 'Valle', orientation: 'Este', price_usd: 398000, maintenance_fee_usd: 215, has_balcony: 1, has_storage: 1, finishes: 'Porcelanato importado, cocina equipada, doble clóset en principal', description: 'Piso alto con vista al valle verde de Las Palmas y amplia sala-comedor.', status: 'disponible' },
    { building_id: buildingIds[3], unit_code: '602-B2', tower: 'Bloque 2', floor: 6, area_total_m2: 152.0, area_covered_m2: 138.0, bedrooms: 3, bathrooms: 3, parking_spots: 2, view_type: 'Valle', orientation: 'Noreste', price_usd: 525000, maintenance_fee_usd: 280, has_balcony: 1, has_storage: 1, finishes: 'Acabados ecológicos certificados, madera tropical tratada, cocina equipada', description: 'Último piso con vista abierta al valle de Las Palmas y amplia zona social.', status: 'reservado' },
  ];

  for (const a of apartments) {
    await db.execute(
      `INSERT INTO apartments (building_id, unit_code, tower, floor, area_total_m2, area_covered_m2, bedrooms, bathrooms, parking_spots, view_type, orientation, price_usd, maintenance_fee_usd, has_balcony, has_storage, finishes, description, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        a.building_id,
        a.unit_code,
        a.tower,
        a.floor,
        a.area_total_m2,
        a.area_covered_m2,
        a.bedrooms,
        a.bathrooms,
        a.parking_spots,
        a.view_type,
        a.orientation,
        a.price_usd,
        a.maintenance_fee_usd,
        a.has_balcony,
        a.has_storage,
        a.finishes,
        a.description,
        a.status,
      ]
    );
  }

  await db.execute(
    `INSERT INTO inquiries (apartment_id, buyer_name, buyer_email, buyer_phone, financing_type, request_type, visit_date, visit_time_slot, reservation_days, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [1, 'Carlos Mendoza', 'carlos.mendoza@ejemplo.pe', '+51 987654321', 'credito_hipotecario', 'visita', '2026-12-20', '11:00 - 13:00', null, 'Interesado en visita este fin de semana.']
  );
}
