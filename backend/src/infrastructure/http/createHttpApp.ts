import crypto from 'node:crypto';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { DomainError } from '../../domain/errors/DomainError.js';
import { signJwt, verifyJwt } from './jwt.js';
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

const loginBodySchema = z.object({
  username: z.string().trim().min(3).max(60),
  password: z.string().min(6).max(120),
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

function isAuthorizedAdmin(req: Request): boolean {
  const jwtSecret = process.env.JWT_SECRET || 'inmogeo-jwt-secret-2026';
  const authHeader = req.header('Authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (verifyJwt(token, jwtSecret)) {
      return true;
    }
  }

  const adminKey = process.env.ADMIN_API_KEY || 'inmogeo-admin-2026';
  const providedKey = req.header('X-Admin-Key') || '';
  return Boolean(providedKey && safeCompareKeys(adminKey, providedKey));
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
  app.set('trust proxy', 1);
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

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiados intentos de acceso. Intente nuevamente más tarde.' },
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'inmogeo-api', timestamp: new Date().toISOString() });
  });

  app.post('/api/auth/login', loginLimiter, (req: Request, res: Response) => {
    const parsed = loginBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Credenciales con formato inválido' });
      return;
    }

    const expectedUser = process.env.ADMIN_USER || 'admin';
    const expectedEmail = process.env.ADMIN_EMAIL || 'ventas@inmogeo.pe';
    const expectedPass = process.env.ADMIN_PASSWORD || 'InmoGeo2026!';
    const jwtSecret = process.env.JWT_SECRET || 'inmogeo-jwt-secret-2026';

    const userOk =
      safeCompareKeys(expectedUser, parsed.data.username) ||
      safeCompareKeys(expectedEmail, parsed.data.username);
    const passOk = safeCompareKeys(expectedPass, parsed.data.password);

    if (!userOk || !passOk) {
      logSecurityEvent('FAILED_ADMIN_LOGIN', req);
      res.status(401).json({ error: 'Credenciales inválidas' });
      return;
    }

    const token = signJwt(parsed.data.username, jwtSecret, 3600);
    res.json({
      data: {
        token,
        tokenType: 'Bearer',
        expiresIn: 3600,
      },
    });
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
      if (!isAuthorizedAdmin(req)) {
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
      if (!isAuthorizedAdmin(req)) {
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
