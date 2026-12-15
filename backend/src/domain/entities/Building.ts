import { Apartment } from './Apartment.js';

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

export type BuildingWithApartments = Building & { apartments: Apartment[] };
