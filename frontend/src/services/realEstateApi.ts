import { Apartment, Building } from '../types';

export interface ApartmentFilterParams {
  buildingId?: number | null;
  district?: string;
  bedrooms?: string;
  status?: string;
  maxPrice?: string;
  search?: string;
}

export interface CreateInquiryPayload {
  apartmentId: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  financingType: string;
  requestType: 'visita' | 'reserva_temporal';
  visitDate: string;
  visitTimeSlot?: string | null;
  reservationDays?: number | null;
  notes?: string;
}

export async function fetchBuildings(district?: string): Promise<Building[]> {
  const params = new URLSearchParams();
  if (district) params.set('district', district);
  const res = await fetch(`/api/buildings?${params.toString()}`);
  const json = await res.json();
  return json.data || [];
}

export async function fetchApartments(filters: ApartmentFilterParams): Promise<Apartment[]> {
  const params = new URLSearchParams();
  if (filters.buildingId) params.set('buildingId', String(filters.buildingId));
  if (filters.district) params.set('district', filters.district);
  if (filters.bedrooms) params.set('bedrooms', filters.bedrooms);
  if (filters.status) params.set('status', filters.status);
  if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
  if (filters.search?.trim()) params.set('search', filters.search.trim());

  const res = await fetch(`/api/apartments?${params.toString()}`);
  const json = await res.json();
  return json.data || [];
}

export async function submitInquiry(payload: CreateInquiryPayload): Promise<{
  id: number;
  requestType: 'visita' | 'reserva_temporal';
  visitDate: string;
  reservationDays?: number | null;
}> {
  const res = await fetch('/api/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'No se pudo registrar la solicitud');
  }
  return json.data;
}
