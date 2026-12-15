import { MapPin, Layers, BedDouble, Bath, Car, Compass, FileText, CalendarCheck } from 'lucide-react';
import { Apartment } from '../types';

interface ApartmentCardProps {
  apartment: Apartment;
  coverSrc: string;
  fallbackAddress?: string;
  fallbackDistrict?: string;
  onOpenDetail: (apartment: Apartment) => void;
}

export function ApartmentCard({
  apartment,
  coverSrc,
  fallbackAddress,
  fallbackDistrict,
  onOpenDetail,
}: ApartmentCardProps) {
  const pricePerM2 = Math.round(apartment.price_usd / apartment.area_total_m2);

  return (
    <article className="apartment-card">
      <button
        type="button"
        className="apt-photo-btn"
        onClick={() => onOpenDetail(apartment)}
      >
        <img src={coverSrc} alt={`Depto ${apartment.unit_code}`} />
        <span className={`status-badge status-${apartment.status} apt-photo-status`}>
          {apartment.status}
        </span>
        <span className="apt-photo-count">7 fotos • Ver ambientes</span>
      </button>

      <div className="apt-header">
        <div>
          <span className="unit-code">Depto {apartment.unit_code}</span>
          <span className="muted small"> • {apartment.tower} • Piso {apartment.floor}</span>
        </div>
      </div>

      <p className="apt-address-line">
        <MapPin size={13} /> {apartment.building_address ?? fallbackAddress}, {apartment.building_district ?? fallbackDistrict}
      </p>

      <div className="apt-price-row">
        <div className="apt-price">S/ {apartment.price_usd.toLocaleString('es-PE')}</div>
        <span className="price-m2">S/ {pricePerM2.toLocaleString('es-PE')}/m²</span>
      </div>

      <div className="apt-metrics-grid">
        <span><Layers size={14} /> {apartment.area_total_m2} m²</span>
        <span><BedDouble size={14} /> {apartment.bedrooms} dorm.</span>
        <span><Bath size={14} /> {apartment.bathrooms} baños</span>
        <span><Car size={14} /> {apartment.parking_spots} coch.</span>
      </div>

      <p className="apt-extra-line">
        <Compass size={13} /> Vista {apartment.view_type} • Orientación {apartment.orientation} • Mant. S/ {apartment.maintenance_fee_usd}/mes
      </p>

      <div className="apt-actions">
        <button type="button" className="btn-secondary" onClick={() => onOpenDetail(apartment)}>
          <FileText size={15} /> Ver detalle
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={apartment.status === 'vendido'}
          onClick={() => onOpenDetail(apartment)}
        >
          <CalendarCheck size={15} />
          {apartment.status === 'vendido' ? 'Vendido' : 'Visitar / Reservar'}
        </button>
      </div>
    </article>
  );
}
