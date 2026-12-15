export type ApartmentStatus = 'disponible' | 'reservado' | 'vendido';
export type FinancingType = 'contado' | 'credito_hipotecario' | 'leasing';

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
  notes?: string | null;
  created_at?: string;
  unit_code?: string;
  building_name?: string;
}
