# Funcionalidad: Catálogo Detallado de Departamentos

- **ID:** `FEAT-03`
- **Módulo:** `apartments`
- **Endpoint:** `GET /api/apartments`

## 1. Descripción
Presenta los atributos físicos, comerciales y de ubicación interna de cada departamento dentro de su edificio para facilitar la comparación y decisión de compra.

## 2. Modelo de Datos (`apartments`)
- `building_id`: Identificador del edificio padre.
- `unit_code`: Código único de unidad dentro del edificio (ej. `702-A`).
- `tower`: Torre o bloque (`Torre A`, `Torre Norte`, `Bloque 1`, etc.).
- `floor`: Piso dentro del edificio.
- `area_total_m2` y `area_covered_m2`: Metraje total y techado.
- `bedrooms`, `bathrooms`, `parking_spots`: Distribución y estacionamientos.
- `view_type`: Tipo de vista (`Océano`, `Parque`, `Ciudad`, `Exterior`, `Interior`).
- `orientation`: Orientación cardinal (`Norte`, `Sur`, `Este`, `Oeste`, `Noreste`, `Suroeste`, etc.).
- `price_usd`: Precio en dólares estadounidenses.
- `status`: Estado comercial (`disponible`, `reservado`, `vendido`).

## 3. Reglas de Negocio
1. Todo departamento debe pertenecer a un edificio válido (`FOREIGN KEY building_id`).
2. `status` solo puede tomar los valores `disponible`, `reservado` o `vendido`.
3. En la interfaz web, las unidades `vendido` deben mostrar el botón de solicitud deshabilitado (`Unidad Vendida`).

## 4. Criterios de Aceptación
- **CA-01 (Datos completos por unidad):** *Dado* un edificio seleccionado, *cuando* se renderizan sus departamentos, *entonces* cada tarjeta muestra código de unidad, torre, piso, área total/techada, dormitorios, baños, cocheras, vista, orientación, precio USD y estado.
- **CA-02 (Diferenciación visual de estado):** *Dado* departamentos con estados `disponible`, `reservado` y `vendido`, *cuando* se muestran en el catálogo, *entonces* cada estado se distingue visualmente y solo los no vendidos permiten abrir el formulario de solicitud.
