export type ApartmentStatus = 'disponible' | 'reservado' | 'vendido';
export type FinancingType = 'contado' | 'credito_hipotecario' | 'leasing';
export type InquiryRequestType = 'visita' | 'reserva_temporal';

export interface Building {
  id: number;
  name: string;
  address: string;
  district: string;
  city: string;
  latitude: number;
  longitude: number;
  total_floors: number;
  delivery_year: number;
  amenities: string[];
  description: string;
  created_at?: string;
}

export interface BuildingSummary extends Building {
  available_count: number;
  total_units: number;
  min_price_usd: number | null;
  max_price_usd: number | null;
}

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

export interface Inquiry {
  id: number;
  apartment_id: number;
  buyer_name: string;
  buyer_email: string;
  buyer_phone?: string;
  financing_type: FinancingType;
  request_type: InquiryRequestType;
  visit_date: string;
  visit_time_slot?: string | null;
  reservation_days?: number | null;
  notes?: string | null;
  created_at?: string;
  unit_code?: string;
  building_name?: string;
}
