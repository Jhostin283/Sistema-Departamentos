import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Building } from '../types';

// Corregir iconos por defecto de Leaflet en bundlers Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface BuildingMapProps {
  buildings: Building[];
  selectedBuildingId: number | null;
  onSelectBuilding: (id: number) => void;
}

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 13, { duration: 0.8 });
  }, [center, map]);
  return null;
}

export function BuildingMap({ buildings, selectedBuildingId, onSelectBuilding }: BuildingMapProps) {
  const selected = buildings.find((b) => b.id === selectedBuildingId) ?? buildings[0];
  const center: [number, number] = selected
    ? [selected.latitude, selected.longitude]
    : [-9.2953, -76.0003];

  return (
    <div className="map-wrapper">
      <MapContainer center={center} zoom={12} scrollWheelZoom className="leaflet-map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapUpdater center={center} />
        {buildings.map((b) => (
          <Marker
            key={b.id}
            position={[b.latitude, b.longitude]}
            eventHandlers={{
              click: () => onSelectBuilding(b.id),
            }}
          >
            <Popup>
              <div className="map-popup">
                <strong>{b.name}</strong>
                <p>{b.address}, {b.district}</p>
                <p>Disponibles: <strong>{b.available_count ?? 0}</strong> de {b.total_units ?? 0}</p>
                {b.min_price_usd && (
                  <p>Desde: <strong>US$ {b.min_price_usd.toLocaleString('es-PE')}</strong></p>
                )}
                <button
                  type="button"
                  className="btn-popup"
                  onClick={() => onSelectBuilding(b.id)}
                >
                  Ver departamentos
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
