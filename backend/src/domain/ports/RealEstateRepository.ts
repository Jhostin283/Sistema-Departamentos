import {
  Apartment,
  ApartmentStatus,
  Building,
  BuildingSummary,
  FinancingType,
  Inquiry,
  InquiryRequestType,
} from '../entities/RealEstate.js';

export interface ApartmentSearchFilters {
  buildingId?: number;
  district?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  status?: ApartmentStatus;
  search?: string;
}

export interface CreateInquiryInput {
  apartmentId: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  financingType: FinancingType;
  requestType: InquiryRequestType;
  visitDate: string;
  visitTimeSlot?: string | null;
  reservationDays?: number | null;
  notes?: string | null;
}

export interface UpdateApartmentInput {
  price_usd?: number;
  maintenance_fee_usd?: number;
  status?: ApartmentStatus;
  finishes?: string;
  description?: string;
}

export interface RealEstateRepository {
  findBuildings(district?: string): Promise<BuildingSummary[]>;
  findBuildingById(id: number): Promise<(Building & { apartments: Apartment[] }) | null>;
  findApartments(filters: ApartmentSearchFilters): Promise<Apartment[]>;
  findApartmentById(id: number): Promise<Apartment | null>;
  updateApartmentStatus(id: number, status: ApartmentStatus): Promise<void>;
  updateApartment(id: number, input: UpdateApartmentInput): Promise<Apartment | null>;
  createInquiry(input: CreateInquiryInput): Promise<{
    id: number;
    apartmentId: number;
    status: string;
    requestType: InquiryRequestType;
    visitDate: string;
    reservationDays?: number | null;
  }>;
  listInquiries(): Promise<Inquiry[]>;
}
