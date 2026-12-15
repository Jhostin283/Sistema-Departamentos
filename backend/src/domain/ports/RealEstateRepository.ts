import { Apartment, ApartmentStatus, Building, BuildingSummary, FinancingType, Inquiry } from '../entities/RealEstate.js';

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
  notes?: string | null;
}

export interface RealEstateRepository {
  findBuildings(district?: string): Promise<BuildingSummary[]>;
  findBuildingById(id: number): Promise<(Building & { apartments: Apartment[] }) | null>;
  findApartments(filters: ApartmentSearchFilters): Promise<Apartment[]>;
  findApartmentById(id: number): Promise<Apartment | null>;
  createInquiry(input: CreateInquiryInput): Promise<{ id: number; apartmentId: number; status: string }>;
  listInquiries(): Promise<Inquiry[]>;
}
