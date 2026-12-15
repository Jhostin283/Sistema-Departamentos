export type FinancingType = 'contado' | 'credito_hipotecario' | 'leasing';
export type InquiryRequestType = 'visita' | 'reserva_temporal';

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

export function maskBuyerEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  return `${local.slice(0, 2)}***@${domain}`;
}
