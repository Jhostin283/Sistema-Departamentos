# Funcionalidad: Catálogo Detallado de Departamentos

- **ID:** `FEAT-03`
- **Módulo:** `apartments`
- **Endpoint:** `GET /api/apartments`

## 1. Descripción
Presenta los atributos físicos, comerciales, ubicación en calle, galería de ambientes y vista dedicada (`#/departamento/:id`) de cada departamento dentro de su edificio en **Soles (`S/`)** para facilitar la comparación y decisión de compra.

## 2. Modelo de Datos (`apartments`)
- `building_id`: Identificador del edificio padre.
- `unit_code`: Código único de unidad dentro del edificio (ej. `702-A`).
- `tower`: Torre o bloque (`Torre A`, `Torre Norte`, `Bloque 1`, etc.).
- `floor`: Piso dentro del edificio.
- `area_total_m2` y `area_covered_m2`: Metraje total y techado.
- `bedrooms`, `bathrooms`, `parking_spots`: Distribución y estacionamientos.
- `view_type`: Tipo de vista (`Río Huallaga`, `Bella Durmiente`, `Parque`, `Bosque UNAS`, `Valle`, etc.).
- `orientation`: Orientación cardinal (`Norte`, `Sur`, `Este`, `Oeste`, `Noreste`, `Suroeste`, etc.).
- `price_usd`: Precio de venta en Soles (`S/`).
- `maintenance_fee_usd`: Cuota mensual aproximada de mantenimiento en Soles (`S/`).
- `has_balcony`, `has_storage`: Indicadores booleanos de balcón y depósito.
- `finishes`, `description`: Acabados y distribución interna de ambientes.
- `status`: Estado comercial (`disponible`, `reservado`, `vendido`).

## 3. Reglas de Negocio
1. Todo departamento debe pertenecer a un edificio válido (`FOREIGN KEY building_id`).
2. `status` solo puede tomar los valores `disponible`, `reservado` o `vendido`.
3. En la interfaz web, las unidades `vendido` deben mostrar el botón de solicitud deshabilitado (`Unidad Vendida`).
4. Cada tarjeta muestra la dirección de calle (`building_address`) y abre la vista dedicada responsive (`ApartmentDetailPage.tsx`) con galería de 7 fotos, mapa rectangular ampliado (`zoom={17}`) y canales de contacto directo (`tel:`, `wa.me`, `mailto:`).

## 4. Criterios de Aceptación
- **CA-01 (Datos completos por unidad):** *Dado* un edificio seleccionado, *cuando* se renderizan sus departamentos, *entonces* cada tarjeta muestra código de unidad, torre, piso, área total/techada, dormitorios, baños, cocheras, vista, orientación, precio USD y estado.
- **CA-02 (Diferenciación visual de estado):** *Dado* departamentos con estados `disponible`, `reservado` y `vendido`, *cuando* se muestran en el catálogo, *entonces* cada estado se distingue visualmente y solo los no vendidos permiten abrir el formulario de solicitud.
