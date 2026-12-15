import { useCallback, useEffect, useState } from 'react';
import { MapPin, CheckCircle2, Search, Phone, MessageCircle, Mail } from 'lucide-react';
import { Apartment, Building } from './types';
import { fetchApartments, fetchBuildings } from './services/realEstateApi';
import { Navbar } from './components/Navbar';
import { BuildingMap } from './components/BuildingMap';
import { ApartmentCard } from './components/ApartmentCard';
import { ApartmentDetailPage } from './components/ApartmentDetailPage';
import { AdminPanelPage } from './components/AdminPanelPage';

const COVER_PHOTOS = [
  '/images/apt-living.jpg',
  '/images/apt-balcony.jpg',
  '/images/apt-bedroom.jpg',
  '/images/apt-kitchen.jpg',
  '/images/apt-study.jpg',
  '/images/apt-bathroom.jpg',
];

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
  const [adminMode, setAdminMode] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadBuildings = useCallback(() => {
    fetchBuildings(districtFilter)
      .then((list) => {
        setBuildings(list);
        if (list.length > 0 && !list.some((b) => b.id === selectedBuildingId)) {
          setSelectedBuildingId(list[0].id);
        }
      })
      .catch(console.error);
  }, [districtFilter, selectedBuildingId]);

  const loadApartments = useCallback(() => {
    fetchApartments({
      buildingId: selectedBuildingId,
      district: districtFilter,
      bedrooms: bedroomsFilter,
      status: statusFilter,
      maxPrice: maxPriceFilter,
      search: searchText,
    })
      .then(setApartments)
      .catch(console.error);
  }, [selectedBuildingId, districtFilter, bedroomsFilter, statusFilter, maxPriceFilter, searchText]);

  useEffect(() => {
    loadBuildings();
  }, [loadBuildings]);

  useEffect(() => {
    loadApartments();
  }, [loadApartments]);

  useEffect(() => {
    const syncHash = () => {
      const match = window.location.hash.match(/^#\/departamento\/(\d+)$/);
      if (!match) {
        setDetailApartment(null);
      } else {
        const found = apartments.find((a) => a.id === Number(match[1]));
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

  const activeBuilding = buildings.find((b) => b.id === selectedBuildingId) || null;
  const totalAvailable = buildings.reduce((acc, b) => acc + (b.available_count ?? 0), 0);

  return (
    <div className="app-shell">
      <Navbar
        districtFilter={districtFilter}
        onSelectDistrict={(value) => {
          setAdminMode(false);
          setDistrictFilter(value);
          closeApartmentDetail();
        }}
        totalAvailable={totalAvailable}
        onOpenAdmin={() => {
          closeApartmentDetail();
          setAdminMode(true);
        }}
      />

      {!detailApartment && !adminMode && (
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
      )}

      {toastMessage && (
        <div className="toast-success">
          <CheckCircle2 size={18} />
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)}>Cerrar</button>
        </div>
      )}

      {adminMode ? (
        <AdminPanelPage
          onBack={() => setAdminMode(false)}
          onDataUpdated={() => {
            loadBuildings();
            loadApartments();
          }}
        />
      ) : detailApartment ? (
        <ApartmentDetailPage
          apartment={detailApartment}
          building={buildings.find((b) => b.id === detailApartment.building_id) || activeBuilding}
          onBack={closeApartmentDetail}
          onBookingSuccess={(info) => {
            const unit = detailApartment.unit_code;
            loadBuildings();
            loadApartments();
            if (info.requestType === 'reserva_temporal') {
              setDetailApartment((prev) => (prev ? { ...prev, status: 'reservado' } : prev));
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
                  {apartments.map((apt, index) => (
                    <ApartmentCard
                      key={apt.id}
                      apartment={apt}
                      coverSrc={COVER_PHOTOS[index % COVER_PHOTOS.length]}
                      fallbackAddress={activeBuilding?.address}
                      fallbackDistrict={activeBuilding?.district}
                      onOpenDetail={openApartmentDetail}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>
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
