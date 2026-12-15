import { useCallback, useEffect, useState } from 'react';
import {
  MapPin,
  BedDouble,
  Bath,
  Car,
  Compass,
  Layers,
  CheckCircle2,
  FileText,
  CalendarCheck,
  Search,
  Phone,
  MessageCircle,
  Mail,
} from 'lucide-react';
import { Apartment, Building } from './types';
import { BuildingMap } from './components/BuildingMap';
import { InquiryModal } from './components/InquiryModal';
import { ApartmentDetailPage } from './components/ApartmentDetailPage';

export default function App() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState<number | null>(null);
  const [districtFilter, setDistrictFilter] = useState('');
  const [bedroomsFilter, setBedroomsFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('disponible');
  const [maxPriceFilter, setMaxPriceFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [detailApartment, setDetailApartment] = useState<Apartment | null>(null);
  const [bookingApartment, setBookingApartment] = useState<Apartment | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const syncHash = () => {
      const match = window.location.hash.match(/^#\/departamento\/(\d+)$/);
      if (!match) {
        setDetailApartment(null);
      } else {
        const targetId = Number(match[1]);
        const found = apartments.find((a) => a.id === targetId);
        if (found) setDetailApartment(found);
      }
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [apartments]);

  const openApartmentDetail = (apt: Apartment) => {
    setDetailApartment(apt);
    window.location.hash = `/departamento/${apt.id}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeApartmentDetail = () => {
    setDetailApartment(null);
    window.location.hash = '';
  };

  const loadBuildings = useCallback(() => {
    const params = new URLSearchParams();
    if (districtFilter) params.set('district', districtFilter);

    fetch(`/api/buildings?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        const list: Building[] = json.data || [];
        setBuildings(list);
        if (list.length > 0 && !list.some((b) => b.id === selectedBuildingId)) {
          setSelectedBuildingId(list[0].id);
        }
      })
      .catch(console.error);
  }, [districtFilter, selectedBuildingId]);

  const loadApartments = useCallback(() => {
    const params = new URLSearchParams();
    if (selectedBuildingId) params.set('buildingId', String(selectedBuildingId));
    if (districtFilter) params.set('district', districtFilter);
    if (bedroomsFilter) params.set('bedrooms', bedroomsFilter);
    if (statusFilter) params.set('status', statusFilter);
    if (maxPriceFilter) params.set('maxPrice', maxPriceFilter);
    if (searchText.trim()) params.set('search', searchText.trim());

    fetch(`/api/apartments?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => setApartments(json.data || []))
      .catch(console.error);
  }, [selectedBuildingId, districtFilter, bedroomsFilter, statusFilter, maxPriceFilter, searchText]);

  useEffect(() => {
    loadBuildings();
  }, [loadBuildings]);

  useEffect(() => {
    loadApartments();
  }, [loadApartments]);

  const activeBuilding = buildings.find((b) => b.id === selectedBuildingId) || null;
  const totalAvailable = buildings.reduce((acc, b) => acc + (b.available_count ?? 0), 0);

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <div className="brand-logo" aria-hidden="true">
              <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="36" height="36" rx="10" fill="#0F2942" />
                <path d="M9 27V13L16 9V27H9Z" fill="#14B8A6" />
                <path d="M16 27V15L27 11V27H16Z" fill="#FFFFFF" fillOpacity="0.92" />
                <rect x="19" y="16" width="2.5" height="2.5" rx="0.5" fill="#0F2942" />
                <rect x="23" y="16" width="2.5" height="2.5" rx="0.5" fill="#0F2942" />
                <rect x="19" y="20.5" width="2.5" height="2.5" rx="0.5" fill="#0F2942" />
                <rect x="23" y="20.5" width="2.5" height="2.5" rx="0.5" fill="#0F2942" />
                <circle cx="12.5" cy="14.5" r="2.2" fill="#FFFFFF" />
              </svg>
            </div>
            <div>
              <div className="brand-title-row">
                <h1>InmoGeo</h1>
                <span className="brand-tag">Tingo María</span>
              </div>
              <p>Proyectos inmobiliarios verificados • Huánuco, Perú</p>
            </div>
          </div>

          <nav className="nav-zones" aria-label="Zonas de Tingo María">
            {[
              { label: 'Todas las zonas', value: '' },
              { label: 'Rupa-Rupa', value: 'Rupa-Rupa (Tingo María)' },
              { label: 'Castillo Grande', value: 'Castillo Grande' },
              { label: 'Las Palmas', value: 'Mariano Dámaso Beraún' },
            ].map((z) => (
              <button
                key={z.label}
                type="button"
                className={`nav-zone-btn ${districtFilter === z.value ? 'active' : ''}`}
                onClick={() => setDistrictFilter(z.value)}
              >
                {z.label}
              </button>
            ))}
          </nav>

          <div className="nav-stats">
            <span className="nav-stat-pill accent">{totalAvailable} Disponibles</span>
            <a href="tel:+51962480120" className="nav-contact-btn">
              <Phone size={14} /> +51 962 480 120
            </a>
            <a
              href="https://wa.me/51962480120?text=Hola%20InmoGeo%2C%20deseo%20informaci%C3%B3n%20sobre%20departamentos%20en%20Tingo%20Mar%C3%ADa."
              target="_blank"
              rel="noopener noreferrer"
              className="nav-whatsapp-btn"
            >
              <MessageCircle size={14} /> WhatsApp
            </a>
          </div>
        </div>
      </header>

      <section className="hero-search">
        <div className="hero-bg-overlay" />
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="hero-kicker">Venta directa de departamentos</span>
            <h2>Encuentra tu próximo hogar en Tingo María</h2>
            <p>Explora edificios con ubicación real en el mapa, recorre sus ambientes y agenda tu visita o separación por días.</p>
          </div>

          <div className="search-bar-card">
            <div className="search-input-wrap">
              <Search size={16} />
              <input
                type="search"
                placeholder="Buscar unidad (ej. 702-A) o proyecto..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            <select value={bedroomsFilter} onChange={(e) => setBedroomsFilter(e.target.value)}>
              <option value="">Dormitorios</option>
              <option value="1">1+ dormitorios</option>
              <option value="2">2+ dormitorios</option>
              <option value="3">3+ dormitorios</option>
              <option value="4">4+ dormitorios</option>
            </select>

            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="disponible">Solo disponibles</option>
              <option value="">Todos los estados</option>
              <option value="reservado">Reservados</option>
              <option value="vendido">Vendidos</option>
            </select>

            <input
              type="number"
              min={0}
              step={20000}
              placeholder="Presupuesto máx. (S/)"
              value={maxPriceFilter}
              onChange={(e) => setMaxPriceFilter(e.target.value)}
            />

            {(districtFilter || bedroomsFilter || statusFilter !== 'disponible' || maxPriceFilter || searchText) && (
              <button
                type="button"
                className="btn-clear-filters"
                onClick={() => {
                  setDistrictFilter('');
                  setBedroomsFilter('');
                  setStatusFilter('disponible');
                  setMaxPriceFilter('');
                  setSearchText('');
                }}
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      </section>

      {toastMessage && (
        <div className="toast-success">
          <CheckCircle2 size={18} />
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)}>Cerrar</button>
        </div>
      )}

      {detailApartment ? (
        <ApartmentDetailPage
          apartment={detailApartment}
          building={buildings.find((b) => b.id === detailApartment.building_id) || activeBuilding}
          onBack={closeApartmentDetail}
          onReserve={(apt) => setBookingApartment(apt)}
        />
      ) : (
        <main className="main-grid">
        <aside className="left-column">
          <div className="panel">
            <div className="panel-header">
              <h2>Ubicación Geográfica</h2>
              <span className="badge">{buildings.length} proyectos</span>
            </div>
            <BuildingMap
              buildings={buildings}
              selectedBuildingId={selectedBuildingId}
              onSelectBuilding={(id) => setSelectedBuildingId(id)}
            />
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3>Proyectos en Tingo María</h3>
            </div>
            <div className="building-list">
              {buildings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`building-card ${b.id === selectedBuildingId ? 'active' : ''}`}
                  onClick={() => setSelectedBuildingId(b.id)}
                >
                  <div className="building-card-top">
                    <strong>{b.name}</strong>
                    <span className="pill">{b.district}</span>
                  </div>
                  <p className="muted small">
                    <MapPin size={13} /> {b.address}
                  </p>
                  <div className="building-card-meta">
                    <span>{b.total_floors} pisos • Entrega {b.delivery_year}</span>
                    <span className="price-from">
                      {b.min_price_usd ? `Desde S/ ${b.min_price_usd.toLocaleString('es-PE')}` : 'Consultar'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="right-column">
          {activeBuilding && (
            <div className="panel building-detail-panel">
              <div className="building-hero-photo">
                <img
                  src={activeBuilding.id % 2 === 0 ? '/images/building-condominio.jpg' : '/images/building-exterior.jpg'}
                  alt={activeBuilding.name}
                />
                <div className="building-hero-overlay">
                  <span className="eyebrow-light">Proyecto Seleccionado • {activeBuilding.district}</span>
                  <h2>{activeBuilding.name}</h2>
                  <p><MapPin size={14} /> {activeBuilding.address}, {activeBuilding.city}</p>
                </div>
                <div className="building-kpi-floating">
                  <span>Disponibles</span>
                  <strong>{activeBuilding.available_count ?? 0} / {activeBuilding.total_units ?? 0}</strong>
                </div>
              </div>
              <p className="building-desc">{activeBuilding.description}</p>
              <div className="amenities-list">
                {activeBuilding.amenities.map((am) => (
                  <span key={am} className="amenity-chip">{am}</span>
                ))}
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-header">
              <h2>Departamentos del Edificio</h2>
              <span className="badge">{apartments.length} unidades</span>
            </div>

            {apartments.length === 0 ? (
              <p className="empty-state">No hay departamentos que coincidan con los filtros seleccionados.</p>
            ) : (
              <div className="apartments-grid">
                {apartments.map((apt, index) => {
                  const pricePerM2 = Math.round(apt.price_usd / apt.area_total_m2);
                  const coverPhotos = [
                    '/images/apt-living.jpg',
                    '/images/apt-balcony.jpg',
                    '/images/apt-bedroom.jpg',
                    '/images/apt-kitchen.jpg',
                    '/images/apt-study.jpg',
                    '/images/apt-bathroom.jpg',
                  ];
                  const coverSrc = coverPhotos[index % coverPhotos.length];
                  return (
                    <article key={apt.id} className="apartment-card">
                      <button
                        type="button"
                        className="apt-photo-btn"
                        onClick={() => openApartmentDetail(apt)}
                      >
                        <img src={coverSrc} alt={`Depto ${apt.unit_code}`} />
                        <span className={`status-badge status-${apt.status} apt-photo-status`}>{apt.status}</span>
                        <span className="apt-photo-count">7 fotos • Ver ambientes</span>
                      </button>

                      <div className="apt-header">
                        <div>
                          <span className="unit-code">Depto {apt.unit_code}</span>
                          <span className="muted small"> • {apt.tower} • Piso {apt.floor}</span>
                        </div>
                      </div>

                      <p className="apt-address-line">
                        <MapPin size={13} /> {apt.building_address ?? activeBuilding?.address}, {apt.building_district ?? activeBuilding?.district}
                      </p>

                      <div className="apt-price-row">
                        <div className="apt-price">S/ {apt.price_usd.toLocaleString('es-PE')}</div>
                        <span className="price-m2">S/ {pricePerM2.toLocaleString('es-PE')}/m²</span>
                      </div>

                      <div className="apt-metrics-grid">
                        <span><Layers size={14} /> {apt.area_total_m2} m²</span>
                        <span><BedDouble size={14} /> {apt.bedrooms} dorm.</span>
                        <span><Bath size={14} /> {apt.bathrooms} baños</span>
                        <span><Car size={14} /> {apt.parking_spots} coch.</span>
                      </div>

                      <p className="apt-extra-line">
                        <Compass size={13} /> Vista {apt.view_type} • Orientación {apt.orientation} • Mant. S/ {apt.maintenance_fee_usd}/mes
                      </p>

                      <div className="apt-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => openApartmentDetail(apt)}
                        >
                          <FileText size={15} /> Ver detalle
                        </button>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={apt.status === 'vendido'}
                          onClick={() => setBookingApartment(apt)}
                        >
                          <CalendarCheck size={15} />
                          {apt.status === 'vendido' ? 'Vendido' : 'Visitar / Reservar'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
      )}

      {bookingApartment && (
        <InquiryModal
          apartment={bookingApartment}
          onClose={() => setBookingApartment(null)}
          onSuccess={(info) => {
            const unit = bookingApartment.unit_code;
            setBookingApartment(null);
            loadBuildings();
            loadApartments();
            if (info.requestType === 'reserva_temporal') {
              setToastMessage(
                `Reserva temporal #${info.id} confirmada para el Depto ${unit} por ${info.reservationDays} días desde el ${info.visitDate}.`
              );
            } else {
              setToastMessage(
                `Visita #${info.id} agendada para el Depto ${unit} el día ${info.visitDate}.`
              );
            }
          }}
        />
      )}

      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <strong>InmoGeo Tingo María</strong>
            <p>Oficina comercial: Av. Alameda Perú 420, Rupa-Rupa, Tingo María • Lun - Sáb 9:00 a 19:00</p>
          </div>
          <div className="footer-links">
            <a href="tel:+51962480120"><Phone size={14} /> Llamar: +51 962 480 120</a>
            <a
              href="https://wa.me/51962480120?text=Hola%20InmoGeo%2C%20quiero%20cotizar%20un%20departamento."
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={14} /> WhatsApp Ventas
            </a>
            <a href="mailto:ventas@inmogeo.pe"><Mail size={14} /> ventas@inmogeo.pe</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
