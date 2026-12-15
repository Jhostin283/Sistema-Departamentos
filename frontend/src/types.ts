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
  available_count?: number;
  total_units?: number;
  min_price_usd?: number | null;
  max_price_usd?: number | null;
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
  status: 'disponible' | 'reservado' | 'vendido';
  building_name?: string;
  building_address?: string;
  building_district?: string;
  building_latitude?: number;
  building_longitude?: number;
}
