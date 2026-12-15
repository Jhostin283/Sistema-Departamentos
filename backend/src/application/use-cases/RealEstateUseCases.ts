import { NotFoundError, ConflictError } from '../../domain/errors/DomainError.js';
import {
  ApartmentSearchFilters,
  CreateInquiryInput,
  RealEstateRepository,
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
    if (apartment.status === 'vendido') {
      throw new ConflictError('El departamento ya ha sido vendido y no admite solicitudes');
    }
    if (input.requestType === 'reserva_temporal' && apartment.status === 'reservado') {
      throw new ConflictError('El departamento ya cuenta con una reserva temporal activa');
    }

    const created = await this.repo.createInquiry(input);

    if (input.requestType === 'reserva_temporal' && apartment.status === 'disponible') {
      await this.repo.updateApartmentStatus(apartment.id, 'reservado');
    }

    return created;
  }
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  return `${local.slice(0, 2)}***@${domain}`;
}

export class ListInquiriesUseCase {
  constructor(private readonly repo: RealEstateRepository) {}

  async execute() {
    const inquiries = await this.repo.listInquiries();
    return inquiries.map((inq) => ({
      ...inq,
      buyer_email: maskEmail(inq.buyer_email),
    }));
  }
}
