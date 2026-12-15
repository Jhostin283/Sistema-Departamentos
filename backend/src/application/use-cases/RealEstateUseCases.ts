import { ApartmentPolicy } from '../../domain/entities/Apartment.js';
import { maskBuyerEmail } from '../../domain/entities/Inquiry.js';
import { NotFoundError } from '../../domain/errors/DomainError.js';
import {
  ApartmentSearchFilters,
  CreateInquiryInput,
  RealEstateRepository,
  UpdateApartmentInput,
} from '../../domain/ports/RealEstateRepository.js';

export class GetBuildingsUseCase {
  constructor(private readonly repo: RealEstateRepository) {}

  execute(district?: string) {
    return this.repo.findBuildings(district);
  }
}

export class GetBuildingDetailUseCase {
  constructor(private readonly repo: RealEstateRepository) {}

  async execute(id: number) {
    const building = await this.repo.findBuildingById(id);
    if (!building) {
      throw new NotFoundError('Edificio no encontrado');
    }
    return building;
  }
}

export class SearchApartmentsUseCase {
  constructor(private readonly repo: RealEstateRepository) {}

  execute(filters: ApartmentSearchFilters) {
    return this.repo.findApartments(filters);
  }
}

export class CreateInquiryUseCase {
  constructor(private readonly repo: RealEstateRepository) {}

  async execute(input: CreateInquiryInput) {
    const apartment = await this.repo.findApartmentById(input.apartmentId);
    if (!apartment) {
      throw new NotFoundError('Departamento no encontrado');
    }
    ApartmentPolicy.assertAllowsInquiry(apartment, input.requestType);

    const created = await this.repo.createInquiry(input);

    if (input.requestType === 'reserva_temporal' && apartment.status === 'disponible') {
      await this.repo.updateApartmentStatus(apartment.id, 'reservado');
    }

    return created;
  }
}

export class UpdateApartmentUseCase {
  constructor(private readonly repo: RealEstateRepository) {}

  async execute(id: number, input: UpdateApartmentInput) {
    const updated = await this.repo.updateApartment(id, input);
    if (!updated) {
      throw new NotFoundError('Departamento no encontrado');
    }
    return updated;
  }
}

export class ListInquiriesUseCase {
  constructor(private readonly repo: RealEstateRepository) {}

  async execute() {
    const inquiries = await this.repo.listInquiries();
    return inquiries.map((inq) => ({
      ...inq,
      buyer_email: maskBuyerEmail(inq.buyer_email),
    }));
  }
}
