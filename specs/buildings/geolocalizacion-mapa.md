# Funcionalidad: Geolocalización y Mapa Interactivo de Edificios

- **ID:** `FEAT-01`
- **Módulo:** `buildings`
- **Endpoint:** `GET /api/buildings`

## 1. Descripción
Expone el catálogo georreferenciado de edificios en venta en **Tingo María y zonas cercanas (Huánuco, Perú)** (`Rupa-Rupa`, `Castillo Grande`, `Mariano Dámaso Beraún - Las Palmas`) con sus coordenadas reales (`latitude`, `longitude`), dirección, distrito y métricas agregadas de disponibilidad y precio en **Soles (`S/`)**. El frontend (`BuildingMap.tsx` y `ApartmentDetailPage.tsx`) renderiza mapas interactivos con Leaflet + OpenStreetMap.

## 2. Contrato Técnico
- **Request:** `GET /api/buildings?district=<opcional>`
- **Response `200 OK`:**
  ```json
  {
    "data": [
      {
        "id": 1,
        "name": "Residencial Mirador del Pacífico",
        "address": "Malecón Cisneros 740",
        "district": "Miraflores",
        "city": "Lima",
        "latitude": -12.1219,
        "longitude": -77.0365,
        "total_floors": 18,
        "delivery_year": 2026,
        "amenities": ["Piscina panorámica", "Gimnasio equipado"],
        "available_count": 2,
        "total_units": 4,
        "min_price_usd": 195000,
        "max_price_usd": 495000
      }
    ]
  }
  ```
- **Response `400 Bad Request`:** Cuando `district` supera 80 caracteres o es inválido.

## 3. Reglas de Negocio
1. Todo edificio debe tener `latitude` en `[-90, 90]` y `longitude` en `[-180, 180]`.
2. `available_count` contabiliza únicamente unidades en estado `disponible`.
3. `min_price_usd` refleja el menor precio entre las unidades `disponible`s del edificio.

## 4. Criterios de Aceptación
- **CA-01 (Carga inicial en mapa):** *Dado* que existen edificios registrados, *cuando* el usuario abre la aplicación y se consulta `GET /api/buildings`, *entonces* el mapa muestra un marcador por cada edificio en sus coordenadas exactas y centra la vista en el proyecto seleccionado.
- **CA-02 (Popup informativo):** *Dado* un marcador en el mapa, *cuando* el usuario hace clic sobre él, *entonces* se despliega un popup con nombre, dirección, distrito, cantidad de disponibles, precio mínimo en USD y botón "Ver departamentos".
- **CA-03 (Filtro por distrito):** *Dado* que el usuario selecciona un distrito (ej. `Miraflores`), *cuando* se envía `GET /api/buildings?district=Miraflores`, *entonces* la lista y los marcadores del mapa muestran únicamente los edificios de ese distrito.
- **CA-04 (Validación de parámetro):** *Dado* un parámetro `district` vacío o mayor a 80 caracteres, *cuando* se consulta el endpoint, *entonces* responde `400 Bad Request`.
