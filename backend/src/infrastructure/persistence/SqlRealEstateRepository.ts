import { DbClient } from '../../db.js';
import { Apartment, ApartmentStatus, Building, BuildingSummary, Inquiry } from '../../domain/entities/RealEstate.js';
import {
  ApartmentSearchFilters,
  CreateInquiryInput,
  RealEstateRepository,
  UpdateApartmentInput,
} from '../../domain/ports/RealEstateRepository.js';

function mapApartmentRow(row: Record<string, unknown>): Apartment {
  return {
    ...(row as unknown as Apartment),
    has_balcony: Boolean(row.has_balcony),
    has_storage: Boolean(row.has_storage),
  };
}

export class SqlRealEstateRepository implements RealEstateRepository {
  constructor(private readonly db: DbClient) {}

  async findBuildings(district?: string): Promise<BuildingSummary[]> {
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

    const rows = district ? await this.db.query(sql, [district]) : await this.db.query(sql);
    return rows.map((row) => ({
      ...(row as unknown as BuildingSummary),
      available_count: Number(row.available_count ?? 0),
      total_units: Number(row.total_units ?? 0),
      min_price_usd: row.min_price_usd !== null ? Number(row.min_price_usd) : null,
      max_price_usd: row.max_price_usd !== null ? Number(row.max_price_usd) : null,
      amenities: JSON.parse(String(row.amenities || '[]')),
    }));
  }

  async findBuildingById(id: number): Promise<(Building & { apartments: Apartment[] }) | null> {
    const building = await this.db.queryOne('SELECT * FROM buildings WHERE id = ?', [id]);
    if (!building) {
      return null;
    }

    const aptRows = await this.db.query(
      'SELECT * FROM apartments WHERE building_id = ? ORDER BY floor ASC, unit_code ASC',
      [id]
    );

    return {
      ...(building as unknown as Building),
      amenities: JSON.parse(String(building.amenities || '[]')),
      apartments: aptRows.map(mapApartmentRow),
    };
  }

  async findApartments(filters: ApartmentSearchFilters): Promise<Apartment[]> {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters.buildingId !== undefined) {
      conditions.push('a.building_id = ?');
      params.push(filters.buildingId);
    }
    if (filters.district) {
      conditions.push('b.district = ?');
      params.push(filters.district);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('a.price_usd >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('a.price_usd <= ?');
      params.push(filters.maxPrice);
    }
    if (filters.bedrooms !== undefined) {
      conditions.push('a.bedrooms >= ?');
      params.push(filters.bedrooms);
    }
    if (filters.status) {
      conditions.push('a.status = ?');
      params.push(filters.status);
    }
    if (filters.search) {
      conditions.push('(a.unit_code LIKE ? OR b.name LIKE ? OR b.district LIKE ?)');
      const pattern = `%${filters.search}%`;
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

    const rows = await this.db.query(sql, params);
    return rows.map(mapApartmentRow);
  }

  async findApartmentById(id: number): Promise<Apartment | null> {
    const row = await this.db.queryOne('SELECT * FROM apartments WHERE id = ?', [id]);
    return row ? mapApartmentRow(row) : null;
  }

  async updateApartmentStatus(id: number, status: ApartmentStatus): Promise<void> {
    await this.db.execute('UPDATE apartments SET status = ? WHERE id = ?', [status, id]);
  }

  async updateApartment(id: number, input: UpdateApartmentInput): Promise<Apartment | null> {
    const existing = await this.findApartmentById(id);
    if (!existing) {
      return null;
    }

    const fields: string[] = [];
    const params: unknown[] = [];

    if (input.price_usd !== undefined) {
      fields.push('price_usd = ?');
      params.push(input.price_usd);
    }
    if (input.maintenance_fee_usd !== undefined) {
      fields.push('maintenance_fee_usd = ?');
      params.push(input.maintenance_fee_usd);
    }
    if (input.status !== undefined) {
      fields.push('status = ?');
      params.push(input.status);
    }
    if (input.finishes !== undefined) {
      fields.push('finishes = ?');
      params.push(input.finishes);
    }
    if (input.description !== undefined) {
      fields.push('description = ?');
      params.push(input.description);
    }

    if (fields.length > 0) {
      params.push(id);
      await this.db.execute(`UPDATE apartments SET ${fields.join(', ')} WHERE id = ?`, params);
    }

    return this.findApartmentById(id);
  }

  async createInquiry(input: CreateInquiryInput) {
    const result = await this.db.execute(
      `INSERT INTO inquiries (apartment_id, buyer_name, buyer_email, buyer_phone, financing_type, request_type, visit_date, visit_time_slot, reservation_days, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.apartmentId,
        input.buyerName,
        input.buyerEmail,
        input.buyerPhone,
        input.financingType,
        input.requestType,
        input.visitDate,
        input.visitTimeSlot ?? null,
        input.reservationDays ?? null,
        input.notes ?? null,
      ]
    );

    return {
      id: Number(result.lastInsertRowid),
      apartmentId: input.apartmentId,
      status: 'registrada',
      requestType: input.requestType,
      visitDate: input.visitDate,
      reservationDays: input.reservationDays ?? null,
    };
  }

  async listInquiries(): Promise<Inquiry[]> {
    return this.db.query<Inquiry>(
      `SELECT i.id, i.apartment_id, i.buyer_name, i.buyer_email, i.financing_type,
              i.request_type, i.visit_date, i.visit_time_slot, i.reservation_days, i.created_at,
              a.unit_code, b.name as building_name
       FROM inquiries i
       JOIN apartments a ON a.id = i.apartment_id
       JOIN buildings b ON b.id = a.building_id
       ORDER BY i.id DESC`
    );
  }
}
