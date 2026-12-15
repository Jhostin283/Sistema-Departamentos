import { useState } from 'react';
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
  CalendarCheck,
  Camera,
  Phone,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { Apartment, Building } from '../types';

interface ApartmentDetailPageProps {
  apartment: Apartment;
  building: Building | null;
  onBack: () => void;
  onReserve: (apartment: Apartment) => void;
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
  onReserve,
}: ApartmentDetailPageProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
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

            <div className="sidebar-actions">
              <button
                type="button"
                className="btn-primary full-width"
                disabled={apartment.status === 'vendido'}
                onClick={() => onReserve(apartment)}
              >
                <CalendarCheck size={16} />
                {apartment.status === 'vendido' ? 'Unidad Vendida' : 'Agendar Visita / Reservar por Día'}
              </button>

              <a
                href={`https://wa.me/51962480120?text=${encodeURIComponent(
                  `Hola InmoGeo, me interesa el Depto ${apartment.unit_code} en ${buildingName} (${address}) - S/ ${apartment.price_usd.toLocaleString('es-PE')}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp link-btn full-width"
              >
                <MessageCircle size={16} /> Consultar por WhatsApp
              </a>

              <a href="tel:+51962480120" className="btn-secondary link-btn full-width">
                <Phone size={16} /> Llamar: +51 962 480 120
              </a>
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
