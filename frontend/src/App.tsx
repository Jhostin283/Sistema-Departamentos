import { useEffect, useState } from 'react';
import { Building2, MapPin, BedDouble, Bath, Car, Compass, Layers, CheckCircle2 } from 'lucide-react';
import { Apartment, Building } from './types';
import { BuildingMap } from './components/BuildingMap';
import { InquiryModal } from './components/InquiryModal';

export default function App() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState<number | null>(null);
  const [districtFilter, setDistrictFilter] = useState('');
  const [bedroomsFilter, setBedroomsFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [maxPriceFilter, setMaxPriceFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [selectedApartment, setSelectedApartment] = useState<Apartment | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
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
  }, [districtFilter]);

  useEffect(() => {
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

  const activeBuilding = buildings.find((b) => b.id === selectedBuildingId) || null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Building2 size={26} />
          <div>
            <h1>InmoGeo Departamentos</h1>
            <p>Ubicación geográfica en tiempo real y detalle por edificio</p>
          </div>
        </div>
        <div className="filters-bar">
          <input
            type="search"
            placeholder="Buscar unidad o edificio..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          <select value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)}>
            <option value="">Todos los distritos</option>
            <option value="Miraflores">Miraflores</option>
            <option value="San Isidro">San Isidro</option>
            <option value="Barranco">Barranco</option>
            <option value="Santiago de Surco">Santiago de Surco</option>
          </select>
          <select value={bedroomsFilter} onChange={(e) => setBedroomsFilter(e.target.value)}>
            <option value="">Dormitorios (todos)</option>
            <option value="1">1+ dorm.</option>
            <option value="2">2+ dorm.</option>
            <option value="3">3+ dorm.</option>
            <option value="4">4+ dorm.</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Todos los estados</option>
            <option value="disponible">Disponible</option>
            <option value="reservado">Reservado</option>
            <option value="vendido">Vendido</option>
          </select>
          <input
            type="number"
            min={0}
            step={10000}
            placeholder="Precio máx. USD"
            value={maxPriceFilter}
            onChange={(e) => setMaxPriceFilter(e.target.value)}
          />
        </div>
      </header>

      {toastMessage && (
        <div className="toast-success">
          <CheckCircle2 size={18} />
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)}>Cerrar</button>
        </div>
      )}

      <main className="main-grid">
        <section className="left-column">
          <div className="panel">
            <div className="panel-header">
              <h2>Mapa Geográfico de Edificios</h2>
              <span className="badge">{buildings.length} proyectos</span>
            </div>
            <BuildingMap
              buildings={buildings}
              selectedBuildingId={selectedBuildingId}
              onSelectBuilding={(id) => setSelectedBuildingId(id)}
            />
          </div>

          <div className="panel">
            <h3>Proyectos Inmobiliarios</h3>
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
                    <MapPin size={13} /> {b.address} ({b.latitude.toFixed(4)}, {b.longitude.toFixed(4)})
                  </p>
                  <div className="building-card-meta">
                    <span>{b.total_floors} pisos • Entrega {b.delivery_year}</span>
                    <span>{b.available_count ?? 0} disponibles</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="right-column">
          {activeBuilding && (
            <div className="panel building-detail-panel">
              <div className="panel-header">
                <div>
                  <h2>{activeBuilding.name}</h2>
                  <p className="muted">
                    <MapPin size={14} /> {activeBuilding.address}, {activeBuilding.district}, {activeBuilding.city} •
                    Coords: {activeBuilding.latitude.toFixed(4)}, {activeBuilding.longitude.toFixed(4)}
                  </p>
                </div>
                <span className="badge">Entrega {activeBuilding.delivery_year}</span>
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
              <h2>Departamentos en el Edificio</h2>
              <span className="badge">{apartments.length} unidades</span>
            </div>

            {apartments.length === 0 ? (
              <p className="empty-state">No hay departamentos que coincidan con los filtros seleccionados.</p>
            ) : (
              <div className="apartments-grid">
                {apartments.map((apt) => (
                  <article key={apt.id} className="apartment-card">
                    <div className="apt-header">
                      <div>
                        <span className="unit-code">Depto {apt.unit_code}</span>
                        <span className="muted small"> • {apt.tower}</span>
                      </div>
                      <span className={`status-badge status-${apt.status}`}>{apt.status}</span>
                    </div>

                    <div className="apt-price">US$ {apt.price_usd.toLocaleString('es-PE')}</div>

                    <ul className="apt-specs">
                      <li><Layers size={14} /> Piso {apt.floor} • {apt.area_total_m2} m² totales ({apt.area_covered_m2} m² techados)</li>
                      <li><BedDouble size={14} /> {apt.bedrooms} dorm. • <Bath size={14} /> {apt.bathrooms} baños • <Car size={14} /> {apt.parking_spots} coch.</li>
                      <li><Compass size={14} /> Vista {apt.view_type} • Orientación {apt.orientation}</li>
                    </ul>

                    <button
                      type="button"
                      className="btn-primary full-width"
                      disabled={apt.status === 'vendido'}
                      onClick={() => setSelectedApartment(apt)}
                    >
                      {apt.status === 'vendido' ? 'Unidad Vendida' : 'Solicitar Compra / Reserva'}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {selectedApartment && (
        <InquiryModal
          apartment={selectedApartment}
          onClose={() => setSelectedApartment(null)}
          onSuccess={(id) => {
            setSelectedApartment(null);
            setToastMessage(`Solicitud #${id} registrada con éxito para el departamento ${selectedApartment.unit_code}.`);
          }}
        />
      )}
    </div>
  );
}
