import { ConflictError } from '../errors/DomainError.js';

export type ApartmentStatus = 'disponible' | 'reservado' | 'vendido';

export interface Apartment {
  id: number;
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
  has_balcony: boolean;
  has_storage: boolean;
  finishes: string;
  description: string;
  status: ApartmentStatus;
  building_name?: string;
  building_address?: string;
  building_district?: string;
  building_latitude?: number;
  building_longitude?: number;
}

export class ApartmentPolicy {
  static assertAllowsInquiry(apartment: Apartment, requestType: 'visita' | 'reserva_temporal'): void {
    if (apartment.status === 'vendido') {
      throw new ConflictError('El departamento ya ha sido vendido y no admite solicitudes');
    }
    if (requestType === 'reserva_temporal' && apartment.status === 'reservado') {
      throw new ConflictError('El departamento ya cuenta con una reserva temporal activa');
    }
  }
}
