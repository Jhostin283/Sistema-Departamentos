import crypto from 'node:crypto';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { DomainError } from '../../domain/errors/DomainError.js';
import {
  CreateInquiryUseCase,
  GetBuildingDetailUseCase,
  GetBuildingsUseCase,
  ListInquiriesUseCase,
  SearchApartmentsUseCase,
  UpdateApartmentUseCase,
} from '../../application/use-cases/RealEstateUseCases.js';

export interface HttpAppDependencies {
  getBuildings: GetBuildingsUseCase;
  getBuildingDetail: GetBuildingDetailUseCase;
  searchApartments: SearchApartmentsUseCase;
  createInquiry: CreateInquiryUseCase;
  listInquiries: ListInquiriesUseCase;
  updateApartment: UpdateApartmentUseCase;
}

const positiveIntSchema = z.coerce.number().int().positive();

const apartmentQuerySchema = z.object({
  buildingId: z.coerce.number().int().positive().optional(),
  district: z.string().trim().min(1).max(80).optional(),
  minPrice: z.coerce.number().min(0).max(50_000_000).optional(),
  maxPrice: z.coerce.number().min(0).max(50_000_000).optional(),
  bedrooms: z.coerce.number().int().min(0).max(20).optional(),
  status: z.enum(['disponible', 'reservado', 'vendido']).optional(),
  search: z.string().trim().min(1).max(80).optional(),
});

const updateApartmentBodySchema = z
  .object({
    price_usd: z.coerce.number().positive().max(50_000_000).optional(),
    maintenance_fee_usd: z.coerce.number().min(0).max(50_000).optional(),
    status: z.enum(['disponible', 'reservado', 'vendido']).optional(),
    finishes: z.string().trim().min(2).max(300).optional(),
    description: z.string().trim().min(2).max(500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar',
  });
const inquiryBodySchema = z.object({
  apartmentId: z.coerce.number().int().positive(),
  buyerName: z.string().trim().min(2).max(120),
  buyerEmail: z.string().trim().email().max(160),
  buyerPhone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{7,25}$/, 'Formato de teléfono inválido'),
  financingType: z.enum(['contado', 'credito_hipotecario', 'leasing']).default('contado'),
  requestType: z.enum(['visita', 'reserva_temporal']).default('visita'),
  visitDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD')
    .default(() => new Date().toISOString().slice(0, 10)),
  visitTimeSlot: z.string().trim().max(40).optional().nullable(),
  reservationDays: z.coerce.number().int().min(1).max(30).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

function safeCompareKeys(expected: string, provided: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function logSecurityEvent(event: string, req: Request, detail?: string): void {
  if (process.env.NODE_ENV === 'test') return;
  console.warn(
    JSON.stringify({
      level: 'security',
      event,
      method: req.method,
      path: req.path,
      detail,
      timestamp: new Date().toISOString(),
    })
  );
}

export function createHttpApp(deps: HttpAppDependencies) {
  const app = express();
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https://*.tile.openstreetmap.org'],
          frameAncestors: ["'self'"],
          formAction: ["'self'"],
          baseUri: ["'self'"],
        },
      },
    })
  );

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:80')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      methods: ['GET', 'POST', 'PATCH'],
    })
  );

  app.use(express.json({ limit: '16kb', strict: true }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiadas solicitudes. Intente nuevamente más tarde.' },
  });

  const inquiryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Límite de solicitudes de reserva alcanzado. Intente más tarde.' },
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'inmogeo-api', timestamp: new Date().toISOString() });
  });

  app.get('/api/buildings', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = z.object({ district: z.string().trim().min(1).max(80).optional() }).safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Parámetros de consulta inválidos' });
        return;
      }
      const buildings = await deps.getBuildings.execute(parsed.data.district);
      res.json({ data: buildings });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/buildings/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const idResult = positiveIntSchema.safeParse(req.params.id);
      if (!idResult.success) {
        res.status(400).json({ error: 'ID de edificio inválido' });
        return;
      }
      const building = await deps.getBuildingDetail.execute(idResult.data);
      res.json({ data: building });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/apartments', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = apartmentQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Filtros de búsqueda inválidos', details: parsed.error.flatten().fieldErrors });
        return;
      }

      const { minPrice, maxPrice } = parsed.data;
      if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
        res.status(400).json({ error: 'minPrice no puede ser mayor que maxPrice' });
        return;
      }

      const apartments = await deps.searchApartments.execute(parsed.data);
      res.json({ data: apartments });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/apartments/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const adminKey = process.env.ADMIN_API_KEY || 'inmogeo-admin-2026';
      const providedKey = req.header('X-Admin-Key') || '';
      if (!providedKey || !safeCompareKeys(adminKey, providedKey)) {
        logSecurityEvent('UNAUTHORIZED_APARTMENT_UPDATE', req);
        res.status(401).json({ error: 'No autorizado para modificar departamentos' });
        return;
      }

      const idResult = positiveIntSchema.safeParse(req.params.id);
      if (!idResult.success) {
        res.status(400).json({ error: 'ID de departamento inválido' });
        return;
      }

      const parsed = updateApartmentBodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Datos de actualización inválidos', details: parsed.error.flatten().fieldErrors });
        return;
      }

      const updated = await deps.updateApartment.execute(idResult.data, parsed.data);
      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/inquiries', inquiryLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = inquiryBodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Datos de solicitud inválidos', details: parsed.error.flatten().fieldErrors });
        return;
      }

      const created = await deps.createInquiry.execute(parsed.data);
      res.status(201).json({ data: created });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/inquiries', async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.setHeader('Cache-Control', 'no-store');
      const adminKey = process.env.ADMIN_API_KEY || 'inmogeo-admin-2026';
      const providedKey = req.header('X-Admin-Key') || '';

      if (!providedKey || !safeCompareKeys(adminKey, providedKey)) {
        logSecurityEvent('UNAUTHORIZED_INQUIRIES_ACCESS', req);
        res.status(401).json({ error: 'No autorizado para consultar datos de compradores' });
        return;
      }

      const data = await deps.listInquiries.execute();
      res.json({ data });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/debug-error', () => {
    throw new Error('Error interno simulado de base de datos');
  });

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Recurso no encontrado' });
  });

  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof DomainError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    logSecurityEvent('UNHANDLED_SERVER_ERROR', req, err.name);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}
