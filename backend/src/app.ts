import { DbClient } from './db.js';
import { SqlRealEstateRepository } from './infrastructure/persistence/SqlRealEstateRepository.js';
import {
  CreateInquiryUseCase,
  GetBuildingDetailUseCase,
  GetBuildingsUseCase,
  ListInquiriesUseCase,
  SearchApartmentsUseCase,
  UpdateApartmentUseCase,
} from './application/use-cases/RealEstateUseCases.js';
import { createHttpApp } from './infrastructure/http/createHttpApp.js';

export function createApp(db: DbClient) {
  const repository = new SqlRealEstateRepository(db);

  return createHttpApp({
    getBuildings: new GetBuildingsUseCase(repository),
    getBuildingDetail: new GetBuildingDetailUseCase(repository),
    searchApartments: new SearchApartmentsUseCase(repository),
    createInquiry: new CreateInquiryUseCase(repository),
    listInquiries: new ListInquiriesUseCase(repository),
    updateApartment: new UpdateApartmentUseCase(repository),
  });
}
