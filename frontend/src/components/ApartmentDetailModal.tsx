import { useState } from 'react';
import {
  X,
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
} from 'lucide-react';
import { Apartment, Building } from '../types';

interface ApartmentDetailModalProps {
  apartment: Apartment;
  building: Building | null;
  onClose: () => void;
  onReserve: (apartment: Apartment) => void;
}

const GALLERY_PHOTOS = [
  { id: 'living', label: 'Sala & Comedor', src: '/images/apt-living.jpg' },
  { id: 'bedroom', label: 'Dormitorio Principal', src: '/images/apt-bedroom.jpg' },
  { id: 'kitchen', label: 'Cocina Equipada', src: '/images/apt-kitchen.jpg' },
  { id: 'exterior', label: 'Fachada y Entorno', src: '/images/building-exterior.jpg' },
];

export function ApartmentDetailModal({
  apartment,
  building,
  onClose,
  onReserve,
}: ApartmentDetailModalProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const pricePerM2 = Math.round(apartment.price_usd / apartment.area_total_m2);
  const activePhoto = GALLERY_PHOTOS[activePhotoIndex];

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
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-wide">
        <div className="modal-header">
          <div>
            <div className="detail-badges-row">
              <span className={`status-badge status-${apartment.status}`}>{apartment.status}</span>
              <span className="pill-outline">{apartment.tower} • Piso {apartment.floor}</span>
            </div>
            <h3>Departamento {apartment.unit_code}</h3>
            <p className="muted">
              <MapPin size={14} /> {apartment.building_name ?? building?.name} — {apartment.building_address ?? building?.address}, {apartment.building_district ?? building?.district}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar cartilla">
            <X size={20} />
          </button>
        </div>

        <div className="gallery-container">
          <div className="gallery-main">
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
        </div>

        <div className="detail-price-strip">
          <div>
            <span className="label-xs">Precio de venta</span>
            <div className="detail-price">S/ {apartment.price_usd.toLocaleString('es-PE')}</div>
          </div>
          <div>
            <span className="label-xs">Valor por m²</span>
            <div className="detail-metric">S/ {pricePerM2.toLocaleString('es-PE')} / m²</div>
          </div>
          <div>
            <span className="label-xs">Mantenimiento aprox.</span>
            <div className="detail-metric">S/ {apartment.maintenance_fee_usd} / mes</div>
          </div>
        </div>

        <div className="detail-section">
          <h4>Ambientes y Zonas de la Unidad</h4>
          <div className="amenities-list">
            {zones.map((z) => (
              <span key={z} className="zone-chip">{z}</span>
            ))}
          </div>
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
          <p>{apartment.description || 'Distribución funcional con ambientes iluminados y ventilación natural.'}</p>
        </div>

        <div className="detail-section">
          <h4><Sparkles size={15} /> Acabados y Equipamiento</h4>
          <p>{apartment.finishes || 'Acabados modernos de alta durabilidad.'}</p>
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

        <div className="modal-actions modal-actions-wrap">
          <a href="tel:+51962480120" className="btn-secondary link-btn">
            <Phone size={15} /> Llamar
          </a>
          <a
            href={`https://wa.me/51962480120?text=${encodeURIComponent(
              `Hola InmoGeo, me interesa el Depto ${apartment.unit_code} en ${apartment.building_name ?? building?.name ?? 'Tingo María'} (S/ ${apartment.price_usd.toLocaleString('es-PE')}).`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp link-btn"
          >
            <MessageCircle size={15} /> WhatsApp
          </a>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cerrar
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={apartment.status === 'vendido'}
            onClick={() => onReserve(apartment)}
          >
            <CalendarCheck size={16} />
            {apartment.status === 'vendido' ? 'Unidad Vendida' : 'Agendar Visita / Reservar'}
          </button>
        </div>
      </div>
    </div>
  );
}
