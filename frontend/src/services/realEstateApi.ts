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

export interface AdminInquiryItem {
  id: number;
  apartment_id: number;
  buyer_name: string;
  buyer_email: string;
  financing_type: string;
  request_type: 'visita' | 'reserva_temporal';
  visit_date: string;
  visit_time_slot?: string | null;
  reservation_days?: number | null;
  unit_code: string;
  building_name: string;
}

export async function adminLogin(username: string, password: string): Promise<string> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Credenciales inválidas');
  }
  return json.data.token as string;
}

export async function fetchAdminInquiries(token: string): Promise<AdminInquiryItem[]> {
  const res = await fetch('/api/inquiries', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'No autorizado');
  }
  return json.data || [];
}

export async function updateAdminApartment(
  token: string,
  apartmentId: number,
  data: { price_usd?: number; maintenance_fee_usd?: number; status?: Apartment['status'] }
): Promise<Apartment> {
  const res = await fetch(`/api/apartments/${apartmentId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'No se pudo actualizar el departamento');
  }
  return json.data;
}
