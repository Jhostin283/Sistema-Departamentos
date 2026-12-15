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
      status TEXT NOT NULL CHECK(status IN ('disponible', 'reservado', 'vendido'))
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id SERIAL PRIMARY KEY,
      apartment_id INTEGER NOT NULL REFERENCES apartments(id) ON DELETE CASCADE,
      buyer_name TEXT NOT NULL,
      buyer_email TEXT NOT NULL,
      buyer_phone TEXT NOT NULL,
      financing_type TEXT NOT NULL,
      notes TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );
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
      status TEXT NOT NULL CHECK(status IN ('disponible', 'reservado', 'vendido'))
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      apartment_id INTEGER NOT NULL REFERENCES apartments(id) ON DELETE CASCADE,
      buyer_name TEXT NOT NULL,
      buyer_email TEXT NOT NULL,
      buyer_phone TEXT NOT NULL,
      financing_type TEXT NOT NULL,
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
    { building_id: buildingIds[0], unit_code: '301-A', tower: 'Torre A', floor: 3, area_total_m2: 92.5, area_covered_m2: 84.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Exterior', orientation: 'Oeste', price_usd: 195000, status: 'disponible' },
    { building_id: buildingIds[0], unit_code: '702-A', tower: 'Torre A', floor: 7, area_total_m2: 128.0, area_covered_m2: 114.0, bedrooms: 3, bathrooms: 2.5, parking_spots: 2, view_type: 'Océano', orientation: 'Oeste', price_usd: 285000, status: 'disponible' },
    { building_id: buildingIds[0], unit_code: '1204-B', tower: 'Torre B', floor: 12, area_total_m2: 145.0, area_covered_m2: 130.0, bedrooms: 3, bathrooms: 3, parking_spots: 2, view_type: 'Océano', orientation: 'Suroeste', price_usd: 340000, status: 'reservado' },
    { building_id: buildingIds[0], unit_code: '1801-A', tower: 'Torre A', floor: 18, area_total_m2: 210.0, area_covered_m2: 170.0, bedrooms: 4, bathrooms: 4, parking_spots: 3, view_type: 'Océano', orientation: 'Oeste', price_usd: 495000, status: 'vendido' },

    { building_id: buildingIds[1], unit_code: '502-N', tower: 'Torre Norte', floor: 5, area_total_m2: 135.0, area_covered_m2: 122.0, bedrooms: 3, bathrooms: 2.5, parking_spots: 2, view_type: 'Parque', orientation: 'Norte', price_usd: 315000, status: 'disponible' },
    { building_id: buildingIds[1], unit_code: '1101-N', tower: 'Torre Norte', floor: 11, area_total_m2: 168.0, area_covered_m2: 152.0, bedrooms: 3, bathrooms: 3.5, parking_spots: 2, view_type: 'Parque', orientation: 'Noreste', price_usd: 398000, status: 'disponible' },
    { building_id: buildingIds[1], unit_code: '1503-S', tower: 'Torre Sur', floor: 15, area_total_m2: 112.0, area_covered_m2: 100.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Ciudad', orientation: 'Este', price_usd: 260000, status: 'disponible' },
    { building_id: buildingIds[1], unit_code: '2001-N', tower: 'Torre Norte', floor: 20, area_total_m2: 245.0, area_covered_m2: 205.0, bedrooms: 4, bathrooms: 4.5, parking_spots: 3, view_type: 'Parque', orientation: 'Norte', price_usd: 590000, status: 'reservado' },

    { building_id: buildingIds[2], unit_code: '203-U', tower: 'Única', floor: 2, area_total_m2: 58.0, area_covered_m2: 52.0, bedrooms: 1, bathrooms: 1, parking_spots: 0, view_type: 'Interior', orientation: 'Sur', price_usd: 118000, status: 'disponible' },
    { building_id: buildingIds[2], unit_code: '601-U', tower: 'Única', floor: 6, area_total_m2: 78.5, area_covered_m2: 71.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Exterior', orientation: 'Oeste', price_usd: 164000, status: 'disponible' },
    { building_id: buildingIds[2], unit_code: '904-U', tower: 'Única', floor: 9, area_total_m2: 96.0, area_covered_m2: 86.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Ciudad', orientation: 'Noroeste', price_usd: 198000, status: 'vendido' },
    { building_id: buildingIds[2], unit_code: '1102-U', tower: 'Única', floor: 11, area_total_m2: 115.0, area_covered_m2: 95.0, bedrooms: 3, bathrooms: 2.5, parking_spots: 2, view_type: 'Océano', orientation: 'Oeste', price_usd: 242000, status: 'disponible' },

    { building_id: buildingIds[3], unit_code: '104-B1', tower: 'Bloque 1', floor: 1, area_total_m2: 124.0, area_covered_m2: 98.0, bedrooms: 3, bathrooms: 2.5, parking_spots: 2, view_type: 'Parque', orientation: 'Este', price_usd: 215000, status: 'disponible' },
    { building_id: buildingIds[3], unit_code: '402-B1', tower: 'Bloque 1', floor: 4, area_total_m2: 105.0, area_covered_m2: 96.0, bedrooms: 3, bathrooms: 2, parking_spots: 1, view_type: 'Parque', orientation: 'Norte', price_usd: 189000, status: 'disponible' },
    { building_id: buildingIds[3], unit_code: '801-B2', tower: 'Bloque 2', floor: 8, area_total_m2: 88.0, area_covered_m2: 81.0, bedrooms: 2, bathrooms: 2, parking_spots: 1, view_type: 'Exterior', orientation: 'Sur', price_usd: 158000, status: 'disponible' },
    { building_id: buildingIds[3], unit_code: '1402-B2', tower: 'Bloque 2', floor: 14, area_total_m2: 152.0, area_covered_m2: 138.0, bedrooms: 3, bathrooms: 3, parking_spots: 2, view_type: 'Ciudad', orientation: 'Noreste', price_usd: 279000, status: 'reservado' },
  ];

  for (const a of apartments) {
    await db.execute(
      `INSERT INTO apartments (building_id, unit_code, tower, floor, area_total_m2, area_covered_m2, bedrooms, bathrooms, parking_spots, view_type, orientation, price_usd, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [a.building_id, a.unit_code, a.tower, a.floor, a.area_total_m2, a.area_covered_m2, a.bedrooms, a.bathrooms, a.parking_spots, a.view_type, a.orientation, a.price_usd, a.status]
    );
  }

  await db.execute(
    `INSERT INTO inquiries (apartment_id, buyer_name, buyer_email, buyer_phone, financing_type, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [1, 'Carlos Mendoza', 'carlos.mendoza@ejemplo.pe', '+51 987654321', 'credito_hipotecario', 'Interesado en visita este fin de semana.']
  );
}
