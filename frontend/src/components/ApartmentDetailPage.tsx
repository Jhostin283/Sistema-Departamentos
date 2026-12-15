import { useState, FormEvent } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import {
  ArrowLeft,
  MapPin,
  Layers,
  BedDouble,
  Bath,
  Car,
  Compass,
  Eye,
  Sun,
  Package,
  Sparkles,
  Camera,
  Phone,
  MessageCircle,
  ExternalLink,
  Calendar,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { Apartment, Building } from '../types';

interface ApartmentDetailPageProps {
  apartment: Apartment;
  building: Building | null;
  onBack: () => void;
  onBookingSuccess: (info: {
    id: number;
    requestType: 'visita' | 'reserva_temporal';
    visitDate: string;
    reservationDays?: number | null;
  }) => void;
}

const GALLERY_PHOTOS = [
  { id: 'living', label: 'Sala & Comedor', src: '/images/apt-living.jpg' },
  { id: 'balcony', label: 'Balcón y Vista', src: '/images/apt-balcony.jpg' },
  { id: 'bedroom', label: 'Dormitorio Principal', src: '/images/apt-bedroom.jpg' },
  { id: 'kitchen', label: 'Cocina Equipada', src: '/images/apt-kitchen.jpg' },
  { id: 'bathroom', label: 'Baño Moderno', src: '/images/apt-bathroom.jpg' },
  { id: 'study', label: 'Dormitorio / Estudio', src: '/images/apt-study.jpg' },
  { id: 'condo', label: 'Áreas Comunes', src: '/images/building-condominio.jpg' },
];

export function ApartmentDetailPage({
  apartment,
  building,
  onBack,
  onBookingSuccess,
}: ApartmentDetailPageProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const today = new Date().toISOString().slice(0, 10);
  const [requestType, setRequestType] = useState<'visita' | 'reserva_temporal'>('visita');
  const [visitDate, setVisitDate] = useState(today);
  const [visitTimeSlot, setVisitTimeSlot] = useState('11:00 - 13:00');
  const [reservationDays, setReservationDays] = useState(7);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [financingType, setFinancingType] = useState('credito_hipotecario');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedMsg, setConfirmedMsg] = useState<string | null>(null);

  const pricePerM2 = Math.round(apartment.price_usd / apartment.area_total_m2);
  const activePhoto = GALLERY_PHOTOS[activePhotoIndex];

  const lat = apartment.building_latitude ?? building?.latitude ?? -9.2953;
  const lng = apartment.building_longitude ?? building?.longitude ?? -76.0003;
  const address = apartment.building_address ?? building?.address ?? '';
  const district = apartment.building_district ?? building?.district ?? '';
  const buildingName = apartment.building_name ?? building?.name ?? '';

  const zones = [
    'Sala - Comedor iluminada',
    'Cocina equipada',
    'Lavandería independiente',
    `${apartment.bedrooms} Dormitorio(s)`,
    `${apartment.bathrooms} Baño(s)`,
    ...(apartment.has_balcony ? [`Balcón con vista ${apartment.view_type}`] : []),
    ...(apartment.parking_spots > 0 ? [`${apartment.parking_spots} Cochera(s)`] : []),
    ...(apartment.has_storage ? ['Depósito en sótano'] : []),
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setConfirmedMsg(null);

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apartmentId: apartment.id,
          buyerName,
          buyerEmail,
          buyerPhone,
          financingType,
          requestType,
          visitDate,
          visitTimeSlot: requestType === 'visita' ? visitTimeSlot : null,
          reservationDays: requestType === 'reserva_temporal' ? reservationDays : null,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'No se pudo registrar la solicitud');
      }

      const info = {
        id: json.data.id as number,
        requestType,
        visitDate,
        reservationDays: requestType === 'reserva_temporal' ? reservationDays : null,
      };
      setConfirmedMsg(
        requestType === 'reserva_temporal'
          ? `Reserva temporal #${info.id} confirmada por ${reservationDays} días desde el ${visitDate}.`
          : `Visita #${info.id} agendada para el ${visitDate} (${visitTimeSlot}).`
      );
      setBuyerName('');
      setBuyerEmail('');
      setBuyerPhone('');
      setNotes('');
      onBookingSuccess(info);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="detail-page-shell">
      <div className="detail-page-topbar">
        <button type="button" className="btn-back" onClick={onBack}>
          <ArrowLeft size={16} /> Volver al catálogo
        </button>
        <div className="detail-badges-row">
          <span className={`status-badge status-${apartment.status}`}>{apartment.status}</span>
          <span className="pill-outline">{apartment.tower} • Piso {apartment.floor}</span>
        </div>
      </div>

      <div className="detail-page-header">
        <div>
          <span className="eyebrow">{buildingName} • {district}</span>
          <h2>Departamento {apartment.unit_code}</h2>
          <p className="muted">
            <MapPin size={15} /> {address}, {district} — Tingo María, Huánuco
          </p>
        </div>
      </div>

      <div className="detail-page-grid">
        <div className="detail-page-main">
          <section className="panel">
            <div className="panel-header">
              <h3>Galería de Habitaciones y Ambientes</h3>
              <span className="badge">{GALLERY_PHOTOS.length} fotos</span>
            </div>
            <div className="gallery-main gallery-main-lg">
              <img src={activePhoto.src} alt={`${activePhoto.label} - Depto ${apartment.unit_code}`} />
              <span className="gallery-caption">
                <Camera size={13} /> {activePhoto.label} ({activePhotoIndex + 1}/{GALLERY_PHOTOS.length})
              </span>
            </div>
            <div className="gallery-thumbs">
              {GALLERY_PHOTOS.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  className={`gallery-thumb ${idx === activePhotoIndex ? 'active' : ''}`}
                  onClick={() => setActivePhotoIndex(idx)}
                >
                  <img src={photo.src} alt={photo.label} />
                  <span>{photo.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Ubicación Geográfica y Calle</h3>
                <p className="muted small">
                  <MapPin size={14} /> <strong>{address}</strong>, {district} — Tingo María ({lat.toFixed(4)}, {lng.toFixed(4)})
                </p>
              </div>
              <a
                href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="map-ext-link"
              >
                Ver mapa ampliado <ExternalLink size={13} />
              </a>
            </div>
            <div className="map-wrapper map-wrapper-rect">
              <MapContainer center={[lat, lng]} zoom={17} scrollWheelZoom={false} className="leaflet-map">
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[lat, lng]}>
                  <Popup>
                    <strong>{buildingName}</strong>
                    <br />
                    Depto {apartment.unit_code} — {address}
                  </Popup>
                </Marker>
              </MapContainer>
            </div>
          </section>

          <section className="panel">
            <h3>Ambientes y Zonas de la Unidad</h3>
            <div className="amenities-list" style={{ marginTop: '0.6rem', marginBottom: '1rem' }}>
              {zones.map((z) => (
                <span key={z} className="zone-chip">{z}</span>
              ))}
            </div>

            <div className="detail-grid">
              <div className="detail-item">
                <Layers size={16} />
                <div>
                  <span className="label-xs">Superficie</span>
                  <strong>{apartment.area_total_m2} m² totales ({apartment.area_covered_m2} m² techados)</strong>
                </div>
              </div>
              <div className="detail-item">
                <BedDouble size={16} />
                <div>
                  <span className="label-xs">Dormitorios y Baños</span>
                  <strong>{apartment.bedrooms} dorm. • {apartment.bathrooms} baños</strong>
                </div>
              </div>
              <div className="detail-item">
                <Car size={16} />
                <div>
                  <span className="label-xs">Estacionamiento</span>
                  <strong>{apartment.parking_spots > 0 ? `${apartment.parking_spots} cochera(s)` : 'Sin cochera'}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Eye size={16} />
                <div>
                  <span className="label-xs">Vista</span>
                  <strong>{apartment.view_type}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Compass size={16} />
                <div>
                  <span className="label-xs">Orientación</span>
                  <strong>{apartment.orientation}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Sun size={16} />
                <div>
                  <span className="label-xs">Balcón / Terraza</span>
                  <strong>{apartment.has_balcony ? 'Sí, incluido' : 'No incluye'}</strong>
                </div>
              </div>
              <div className="detail-item">
                <Package size={16} />
                <div>
                  <span className="label-xs">Depósito</span>
                  <strong>{apartment.has_storage ? 'Incluido en sótano' : 'No incluido'}</strong>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <h4>Distribución del Departamento</h4>
              <p>{apartment.description}</p>
            </div>

            <div className="detail-section">
              <h4><Sparkles size={15} /> Acabados y Equipamiento</h4>
              <p>{apartment.finishes}</p>
            </div>

            {building && building.amenities.length > 0 && (
              <div className="detail-section">
                <h4>Áreas Comunes del Edificio</h4>
                <div className="amenities-list">
                  {building.amenities.map((am) => (
                    <span key={am} className="amenity-chip">{am}</span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="detail-page-sidebar">
          <section className="panel sticky-card">
            <div className="sidebar-price-box">
              <span className="label-xs">Precio de venta</span>
              <div className="sidebar-price">S/ {apartment.price_usd.toLocaleString('es-PE')}</div>
              <div className="sidebar-submetrics">
                <span>S/ {pricePerM2.toLocaleString('es-PE')} / m²</span>
                <span>•</span>
                <span>Mant. S/ {apartment.maintenance_fee_usd}/mes</span>
              </div>
            </div>

            <div className="sidebar-quick-contact">
              <a
                href={`https://wa.me/51962480120?text=${encodeURIComponent(
                  `Hola InmoGeo, me interesa el Depto ${apartment.unit_code} en ${buildingName} (${address}) - S/ ${apartment.price_usd.toLocaleString('es-PE')}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp link-btn"
              >
                <MessageCircle size={15} /> WhatsApp
              </a>
              <a href="tel:+51962480120" className="btn-secondary link-btn">
                <Phone size={15} /> Llamar
              </a>
            </div>

            <hr className="sidebar-divider" />

            {apartment.status === 'vendido' ? (
              <p className="error-banner">Esta unidad ya fue vendida y no admite visitas ni reservas.</p>
            ) : (
              <form onSubmit={handleSubmit} className="inquiry-form">
                <h4 className="sidebar-form-title">Agendar Visita o Reservar</h4>

                <div className="request-type-tabs">
                  <button
                    type="button"
                    className={`tab-btn ${requestType === 'visita' ? 'active' : ''}`}
                    onClick={() => setRequestType('visita')}
                  >
                    Visita por Día
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${requestType === 'reserva_temporal' ? 'active' : ''}`}
                    disabled={apartment.status !== 'disponible'}
                    onClick={() => setRequestType('reserva_temporal')}
                  >
                    Separación
                  </button>
                </div>

                <div className="form-row-2">
                  <label>
                    <span><Calendar size={12} /> {requestType === 'visita' ? 'Día' : 'Inicio'}</span>
                    <input
                      type="date"
                      required
                      min={today}
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                    />
                  </label>

                  {requestType === 'visita' ? (
                    <label>
                      <span><Clock size={12} /> Horario</span>
                      <select value={visitTimeSlot} onChange={(e) => setVisitTimeSlot(e.target.value)}>
                        <option value="09:00 - 11:00">09:00 - 11:00</option>
                        <option value="11:00 - 13:00">11:00 - 13:00</option>
                        <option value="15:00 - 17:00">15:00 - 17:00</option>
                        <option value="17:00 - 19:00">17:00 - 19:00</option>
                      </select>
                    </label>
                  ) : (
                    <label>
                      <span>Vigencia</span>
                      <select
                        value={reservationDays}
                        onChange={(e) => setReservationDays(Number(e.target.value))}
                      >
                        <option value={3}>3 días</option>
                        <option value={7}>7 días</option>
                        <option value={15}>15 días</option>
                      </select>
                    </label>
                  )}
                </div>

                <label>
                  Nombre completo
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Ej. María Fernanda López"
                  />
                </label>

                <label>
                  Correo electrónico
                  <input
                    type="email"
                    required
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                  />
                </label>

                <label>
                  Teléfono / WhatsApp
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="+51 999 888 777"
                  />
                </label>

                <label>
                  Financiamiento
                  <select value={financingType} onChange={(e) => setFinancingType(e.target.value)}>
                    <option value="credito_hipotecario">Crédito Hipotecario</option>
                    <option value="contado">Pago al Contado</option>
                    <option value="leasing">Leasing Inmobiliario</option>
                  </select>
                </label>

                <label>
                  Comentarios (opcional)
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Consultas sobre acabados o visita..."
                  />
                </label>

                {error && <p className="error-banner">{error}</p>}
                {confirmedMsg && (
                  <p className="inline-success-banner">
                    <CheckCircle2 size={15} /> {confirmedMsg}
                  </p>
                )}

                <button type="submit" className="btn-primary full-width" disabled={submitting}>
                  {submitting
                    ? 'Registrando...'
                    : requestType === 'reserva_temporal'
                      ? `Confirmar Reserva (${reservationDays} días)`
                      : 'Confirmar Visita'}
                </button>
              </form>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
