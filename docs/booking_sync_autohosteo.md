# Módulo 2 — Sincronización de Reservas y Auditoría (`reservas_sync.md`)

## 1. Objetivo
Mantener el calendario y la base de datos de **Hosteo** sincronizados en tiempo real con **Airbnb** y **Booking.com** a través de **Beds24 API v2**, automatizando las altas, modificaciones y cancelaciones de reservas sin intervención manual y registrando cada operación en un panel de auditoría dentro de **React**.

Este módulo **no envía notificaciones a Telegram** en operaciones normales para evitar ruido operativo; toda la trazabilidad se centraliza en la tabla `automation_logs` de Hosteo.

---

## 2. Flujo de Ingesta y Procesamiento

### Fase A: Recepción del Webhook de Beds24
1. **Endpoint:** `POST /api/webhooks/beds24` recibe la notificación JSON de Beds24 cuando se crea, modifica o cancela una reserva (`bookId`, `propId`, `roomId`, `status`, `arrival`, `departure`, `firstName`, `lastName`, `numAdult`, `numChild`, `price`, `currency`, `apiSource`, `apiReference`).
2. **Enriquecimiento opcional:** Si el webhook viene en formato compacto, el worker `@Async` llama a `OtaChannelGateway.fetchBookingDetails(bookId)` (`GET /bookings?id={bookId}`) para obtener el objeto completo y normalizado.

### Fase B: Árbol de Decisión en Spring (`BookingSyncService`)

1. **Mapeo de Apartamento:**
   * Busca en `apartments` por `beds24_property_id` (y `beds24_room_id` si aplica).
   * Si no existe mapeo -> Registra `VALIDATION_ERROR` en `automation_logs` y detiene.

2. **Clasificación de Acción por Estado de Beds24:**
   * `status == "cancelled"` (o estado cancelado de OTA) -> **Flujo CANCELAR**.
   * Existe registro previo en `reservations` con `external_booking_id == bookId` (o `ota_reservation_code == apiReference`) -> **Flujo MODIFICAR**.
   * No existe registro previo y el estado es confirmado (`confirmed` / `new`) -> **Flujo CREAR**.
   * Estados provisionales (`request` / `inquiry` / `blackout`) -> Se ignoran o registran como informativos sin bloquear fechas definitivas.

### Fase C: Reglas de Negocio e Idempotencia

#### 1. Flujo CREAR (`BOOKING_CREATE`)
* **Comprobación de solapamiento (Overbooking check):**
  ```sql
  SELECT COUNT(*) FROM reservations
  WHERE apartment_id = :apartmentId
    AND status = 'CONFIRMED'
    AND checkin_date < :newCheckoutDate
    AND checkout_date > :newCheckinDate;
  ```
* **Si hay conflicto (`count > 0`):** No sobrescribe la reserva existente. Inserta un registro en `automation_logs` con `status = 'CONFLICT'`, `summary = "Conflicto de fechas al intentar crear reserva {otaCode} ({checkin} - {checkout})"` y adjunta el `raw_payload`.
* **Si está libre (`count == 0`):** Inserta en `reservations` y registra `SUCCESS` en `automation_logs`.

#### 2. Flujo MODIFICAR (`BOOKING_MODIFY`)
* **Comprobación de solapamiento excluyendo la propia reserva:**
  ```sql
  SELECT COUNT(*) FROM reservations
  WHERE apartment_id = :apartmentId
    AND id != :currentReservationId
    AND status = 'CONFIRMED'
    AND checkin_date < :newCheckoutDate
    AND checkout_date > :newCheckinDate;
  ```
* **Si hay conflicto:** Mantiene las fechas anteriores en `reservations` y registra `CONFLICT` en `automation_logs` para revisión manual.
* **Si está libre:** Actualiza `checkin_date`, `checkout_date`, `num_guests` y `total_amount`, y registra `SUCCESS` en `automation_logs`.

#### 3. Flujo CANCELAR (`BOOKING_CANCEL`)
* **Búsqueda en dos pasos:**
  1. Busca por `external_booking_id` o `ota_reservation_code`.
  2. Respaldo (para reservas antiguas introducidas manualmente sin localizador): busca una reserva `CONFIRMED` en ese `apartment_id` con coincidencia exacta de `checkin_date` y `checkout_date`.
* **Si no encuentra reserva:** Registra `NOT_FOUND` en `automation_logs` (ej. si la reserva ya había sido borrada manualmente).
* **Si la encuentra:** Actualiza `status = 'CANCELLED'` (liberando el calendario en Hosteo) y registra `SUCCESS` en `automation_logs`.

---

## 3. Red de Seguridad (Reconciliación Periódica)
Para garantizar que ningún fallo de red o caída temporal del VPS deje desincronizado el calendario:
* **Job `@Scheduled` (cada 6 horas):** Consulta `GET /bookings?modifiedSince={lastSyncTimestamp}` en Beds24 y pasa cada reserva por el mismo `BookingSyncService` idempotente. Si todo ya entró por webhook, no produce cambios; si algún webhook se perdió, lo reconcilia automáticamente.

---

## 4. Especificación del Panel de Auditoría en React

### Endpoints REST para el Frontend
* `GET /api/automation-logs?status=&apartmentId=&onlyUnreviewed=true&page=0&size=20` — Lista paginada de eventos ordenados por `created_at DESC`.
* `PATCH /api/automation-logs/{id}/review` — Marca un registro como revisado (`is_reviewed = true`).
* `GET /api/apartments/automation-config` & `PUT /api/apartments/{id}/automation-config` — CRUD de reglas específicas por apartamento (`wifi_ssid`, `wifi_password`, `access_instructions`, `custom_rules`, `beds24_property_id`).
* `GET /api/global-rules` & `PUT /api/global-rules/{id}` — Gestión de reglas globales del chatbot.

### Componentes UI en React
1. **Badge de Alertas en Navegación:** Muestra el contador de registros en `automation_logs` donde `status != 'SUCCESS'` y `is_reviewed == false`.
2. **Vista de Logs de Sincronización:**
   * Filtros rápidos: *Todos*, *Pendientes de revisión (Errores/Conflictos)*, *Por apartamento*.
   * Tabla con columnas: Fecha/Hora, Plataforma (icono Airbnb/Booking), Apartamento, Acción (`CREAR` / `MODIFICAR` / `CANCELAR`), Localizador, Estado (badge verde/rojo/ámbar) y Resumen legible.
   * Modal/Acordeón desplegable para inspeccionar el `raw_payload` JSON en caso de conflicto y botón **"Marcar como resuelto"**.
3. **Vista de Configuración de Chatbot y Reglas:** Formulario limpio para que la operadora actualice contraseñas Wi-Fi, códigos de acceso y reglas globales sin tocar código.