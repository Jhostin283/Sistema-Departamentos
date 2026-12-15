import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Apartment, ApartmentPolicy } from '../src/domain/entities/Apartment.js';
import { maskBuyerEmail } from '../src/domain/entities/Inquiry.js';
import { ConflictError, NotFoundError } from '../src/domain/errors/DomainError.js';
import { RealEstateRepository } from '../src/domain/ports/RealEstateRepository.js';
import {
  CreateInquiryUseCase,
  GetBuildingDetailUseCase,
  GetBuildingsUseCase,
  ListInquiriesUseCase,
  SearchApartmentsUseCase,
  UpdateApartmentUseCase,
} from '../src/application/use-cases/RealEstateUseCases.js';

const sampleApartment = (status: Apartment['status']): Apartment => ({
  id: 1,
  building_id: 1,
  unit_code: '301-A',
  tower: 'Torre A',
  floor: 3,
  area_total_m2: 92.5,
  area_covered_m2: 84,
  bedrooms: 2,
  bathrooms: 2,
  parking_spots: 1,
  view_type: 'Río Huallaga',
  orientation: 'Oeste',
  price_usd: 345000,
  maintenance_fee_usd: 190,
  has_balcony: true,
  has_storage: false,
  finishes: 'Porcelanato mate',
  description: 'Sala-comedor con balcón',
  status,
});

describe('Pruebas Unitarias — Dominio y Casos de Uso (Hexagonal)', () => {
  let mockRepo: RealEstateRepository;

  beforeEach(() => {
    mockRepo = {
      findBuildings: vi.fn().mockResolvedValue([]),
      findBuildingById: vi.fn().mockResolvedValue(null),
      findApartments: vi.fn().mockResolvedValue([]),
      findApartmentById: vi.fn().mockResolvedValue(null),
      updateApartmentStatus: vi.fn().mockResolvedValue(undefined),
      updateApartment: vi.fn().mockResolvedValue(sampleApartment('disponible')),
      createInquiry: vi.fn().mockResolvedValue({
        id: 10,
        apartmentId: 1,
        status: 'registrada',
        requestType: 'visita',
        visitDate: '2026-12-20',
        reservationDays: null,
      }),
      listInquiries: vi.fn().mockResolvedValue([]),
    };
  });

  it('[CP-U01] ApartmentPolicy bloquea solicitudes sobre unidad vendida (ConflictError)', () => {
    expect(() => ApartmentPolicy.assertAllowsInquiry(sampleApartment('vendido'), 'visita')).toThrow(ConflictError);
  });

  it('[CP-U02] ApartmentPolicy bloquea reserva temporal si la unidad ya está reservada', () => {
    expect(() =>
      ApartmentPolicy.assertAllowsInquiry(sampleApartment('reservado'), 'reserva_temporal')
    ).toThrow(ConflictError);
    expect(() => ApartmentPolicy.assertAllowsInquiry(sampleApartment('reservado'), 'visita')).not.toThrow();
  });

  it('[CP-U03] maskBuyerEmail enmascara correos PII correctamente', () => {
    expect(maskBuyerEmail('carlos.mendoza@ejemplo.pe')).toBe('ca***@ejemplo.pe');
    expect(maskBuyerEmail('sin-arroba')).toBe('***');
  });

  it('[CP-U04] GetBuildingsUseCase delega el filtro de distrito al puerto', async () => {
    const useCase = new GetBuildingsUseCase(mockRepo);
    await useCase.execute('Castillo Grande');
    expect(mockRepo.findBuildings).toHaveBeenCalledWith('Castillo Grande');
  });

  it('[CP-U05] GetBuildingDetailUseCase lanza NotFoundError cuando el edificio no existe', async () => {
    const useCase = new GetBuildingDetailUseCase(mockRepo);
    await expect(useCase.execute(999)).rejects.toThrow(NotFoundError);
  });

  it('[CP-U06] SearchApartmentsUseCase delega filtros al repositorio', async () => {
    const useCase = new SearchApartmentsUseCase(mockRepo);
    await useCase.execute({ district: 'Rupa-Rupa (Tingo María)', bedrooms: 2 });
    expect(mockRepo.findApartments).toHaveBeenCalledWith({ district: 'Rupa-Rupa (Tingo María)', bedrooms: 2 });
  });

  it('[CP-U07] CreateInquiryUseCase actualiza unidad disponible a reservado en reserva_temporal', async () => {
    vi.mocked(mockRepo.findApartmentById).mockResolvedValue(sampleApartment('disponible'));
    const useCase = new CreateInquiryUseCase(mockRepo);

    await useCase.execute({
      apartmentId: 1,
      buyerName: 'María López',
      buyerEmail: 'maria@ejemplo.pe',
      buyerPhone: '+51 999888777',
      financingType: 'contado',
      requestType: 'reserva_temporal',
      visitDate: '2026-12-20',
      reservationDays: 7,
    });

    expect(mockRepo.createInquiry).toHaveBeenCalledTimes(1);
    expect(mockRepo.updateApartmentStatus).toHaveBeenCalledWith(1, 'reservado');
  });

  it('[CP-U08] ListInquiriesUseCase enmascara los correos devueltos por el repositorio', async () => {
    vi.mocked(mockRepo.listInquiries).mockResolvedValue([
      {
        id: 1,
        apartment_id: 1,
        buyer_name: 'Carlos',
        buyer_email: 'carlos@ejemplo.pe',
        financing_type: 'contado',
        request_type: 'visita',
        visit_date: '2026-12-20',
      },
    ]);
    const useCase = new ListInquiriesUseCase(mockRepo);
    const list = await useCase.execute();
    expect(list[0].buyer_email).toBe('ca***@ejemplo.pe');
  });

  it('[CP-U09] UpdateApartmentUseCase lanza NotFoundError si el departamento no existe', async () => {
    vi.mocked(mockRepo.updateApartment).mockResolvedValue(null);
    const useCase = new UpdateApartmentUseCase(mockRepo);
    await expect(useCase.execute(999, { price_usd: 360000 })).rejects.toThrow(NotFoundError);
  });
});
