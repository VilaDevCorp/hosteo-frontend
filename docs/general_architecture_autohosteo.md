# Arquitectura General — Autohosteo (PMS & AI Automation)

## 1. Visión General y Objetivo
**Autohosteo** es una extensión de automatización integrada en **Hosteo** (aplicación web existente en VPS con **Java / Spring Boot + Hibernate/JPA + React**) diseñada para automatizar la operativa diaria de **10+ apartamentos turísticos independientes** publicados en **Airbnb** y **Booking.com**.

El sistema sustituye el frágil parsing de correos y las limitaciones de respuesta por email mediante la integración oficial con **Beds24 API v2** como conector/channel manager, manteniendo **Hosteo** como cerebro central, base de datos única y panel de control, y reservando **Telegram** exclusivamente para la validación humana (*Human-in-the-Loop*) de mensajes de huéspedes.

### Objetivos clave
1. **Sincronización determinista de reservas:** Alta, modificación y cancelación automática de reservas en la base de datos de Hosteo mediante webhooks oficiales de Beds24, con auditoría completa en React.
2. **Asistente conversacional con IA (HITL):** Lectura automática de mensajes de huéspedes de Airbnb y Booking, generación de borradores en inglés (con traducción al español para revisión) usando `deepseek-flash`, aprobación/rechazo en Telegram y envío oficial en el chat de cada OTA vía Beds24.
3. **Desacoplamiento de proveedor:** Encapsular la comunicación con Beds24 bajo el patrón *Ports & Adapters* (`OtaChannelGateway`) para permitir migrar en el futuro (p. ej., a Channex.io al superar 25–30 propiedades) sin reescribir la lógica de negocio.

---

## 2. Stack Tecnológico
* **Backend Core:** Java 17/21, Spring Boot, Spring Web, Spring Data JPA / Hibernate, `@Async` (`ThreadPoolTaskExecutor`), `@Scheduled`.
* **Base de Datos:** Relacional existente en Hosteo (PostgreSQL / MySQL).
* **Frontend:** React (vistas de gestión de apartamentos/reglas y log de auditoría de reservas).
* **Channel Manager / OTA Gateway:** Beds24 API v2 (Webhooks + REST JSON).
* **Motor LLM:** DeepSeek API — modelo `deepseek-flash` (con salida JSON estructurada y caché de contexto).
* **Interfaz de Validación Humana:** Telegram Bot API (Webhook + Inline Keyboards).

---

## 3. Diagrama de Flujo Global

```text
[Airbnb / Booking.com]
        │  (Sincronización oficial bidireccional)
        ▼
   [Beds24 API v2]
        │  POST /api/webhooks/beds24 (JSON)
        ▼
┌───────────────────────────────────────────────────────────┐
│                 HOSTEO BACKEND (Spring Boot)              │
│                                                           │
│  1. Webhook Controller -> Guarda evento y responde 200 OK │
│  2. Procesador @Async:                                    │
│     ├──► [Módulo Reservas] -> Crea/Modifica/Cancela en BD │
│     │                      -> Registra en automation_logs │
│     │                                                     │
│     └──► [Módulo Chatbot]  -> GET /bookings/messages      │
│                            -> Contexto piso + historial   │
│                            -> Llama a deepseek-flash      │
│                            -> Guarda en chatbot_queue     │
│                            -> Envía tarjeta a Telegram    │
└───────────────────────────────────────────────────────────┘
        │                                     ▲
        ▼                                     │
 [Telegram Bot] ──(Pulsa ✅ Aprobar)──────────┘
        │                                     │
        └─────────► Spring ejecuta update atómico en JPA
                    y llama a POST /bookings/messages (Beds24)
```

---

## 4. Arquitectura Desacoplada en Spring (Ports & Adapters)
Para evitar acoplamiento directo con los DTOs de Beds24, el dominio de Hosteo interactúa únicamente con una interfaz interna:

```java
public interface OtaChannelGateway {
    List<OtaMessageDTO> fetchBookingMessages(String externalBookingId);
    void sendMessage(String externalBookingId, String messageText);
    OtaBookingDTO fetchBookingDetails(String externalBookingId);
}
```
* Implementación inicial: `Beds24Adapter` (gestiona tokens JWT de 24h renovados mediante `refreshToken`, rate limits y mapeo JSON).

---

## 5. Modelo de Datos (Nuevas Tablas / Extensiones en Hibernate)

### 5.1. `apartments` (Extensión de tabla existente)
* `id` (PK)
* `name` (VARCHAR) — Nombre interno en Hosteo.
* `beds24_property_id` (VARCHAR, UNIQUE) — ID de propiedad en Beds24.
* `beds24_room_id` (VARCHAR) — ID de habitación/unidad en Beds24.
* `wifi_ssid` (VARCHAR)
* `wifi_password` (VARCHAR)
* `checkin_time` (VARCHAR) — Ej: `"15:00"`.
* `checkout_time` (VARCHAR) — Ej: `"11:00"`.
* `access_instructions` (TEXT) — Códigos de portal/cajetín (solo inyectables si la reserva está confirmada y próxima).
* `custom_rules` (TEXT) — Reglas específicas del apartamento (parking, calefacción, basura, etc.).

### 5.2. `global_rules`
* `id` (PK)
* `rule_key` (VARCHAR, UNIQUE) — Ej: `NO_LATE_CHECKOUT`, `WIFI_TROUBLESHOOTING`, `ESCALATION_POLICY`.
* `description` (TEXT) — Instrucción directa para el prompt de `deepseek-flash`.
* `is_active` (BOOLEAN)

### 5.3. `reservations` (Extensión de tabla existente)
* `id` (PK)
* `apartment_id` (FK -> `apartments.id`)
* `external_booking_id` (VARCHAR, UNIQUE) — ID de reserva en Beds24.
* `ota_reservation_code` (VARCHAR, INDEX) — Localizador de Airbnb (`HM...`) o Booking (10 dígitos).
* `platform` (ENUM: `AIRBNB`, `BOOKING`, `DIRECT`)
* `guest_name` (VARCHAR)
* `guest_language` (VARCHAR)
* `checkin_date` (DATE)
* `checkout_date` (DATE)
* `num_guests` (INT)
* `total_amount` (DECIMAL)
* `currency` (VARCHAR)
* `status` (ENUM: `CONFIRMED`, `CANCELLED`, `PENDING`)
* `updated_at` (TIMESTAMP)

### 5.4. `chatbot_queue`
* `id` (PK)
* `external_booking_id` (VARCHAR, INDEX)
* `external_message_id` (VARCHAR, UNIQUE) — Evita procesar el mismo mensaje dos veces.
* `apartment_id` (FK -> `apartments.id`, NULLABLE)
* `guest_name` (VARCHAR)
* `original_language` (VARCHAR)
* `guest_message_original` (TEXT)
* `guest_message_es` (TEXT) — Traducción al español para la operadora.
* `ai_draft_en` (TEXT, NULLABLE) — Respuesta propuesta en inglés (`null` si requiere escalado manual).
* `ai_reason` (VARCHAR) — Motivo de respuesta o de escalado.
* `status` (ENUM: `PENDING`, `SENDING`, `SENT`, `REJECTED`, `ESCALATED`, `ERROR`)
* `telegram_message_id` (BIGINT, NULLABLE)
* `created_at` (TIMESTAMP)
* `resolved_at` (TIMESTAMP, NULLABLE)

### 5.5. `automation_logs`
* `id` (PK)
* `event_type` (ENUM: `BOOKING_CREATE`, `BOOKING_MODIFY`, `BOOKING_CANCEL`, `CHAT_ERROR`)
* `status` (ENUM: `SUCCESS`, `CONFLICT`, `NOT_FOUND`, `VALIDATION_ERROR`)
* `platform` (VARCHAR)
* `apartment_id` (FK -> `apartments.id`, NULLABLE)
* `ota_reservation_code` (VARCHAR, NULLABLE)
* `summary` (VARCHAR) — Resumen legible para el panel React.
* `raw_payload` (JSON/TEXT) — Payload original de Beds24 para depuración.
* `is_reviewed` (BOOLEAN, default `false`)
* `created_at` (TIMESTAMP)

---

## 6. Seguridad y Requisitos Previos Operativos
1. **Autenticación Beds24 API v2:** Canje inicial de *Invite Code* por `refreshToken` y job `@Scheduled` cada 12h (`GET /authentication/token`) para mantener vigente el `accessToken` de 24h.
2. **Webhook Security:** Validación de token secreto en cabecera o parámetro query en `POST /api/webhooks/beds24` y `POST /api/telegram/webhook`.
3. **Configuración en Airbnb (Pre-producción):**
   * Conectar anuncios desde la cuenta **propietaria titular** (Airbnb no permite conexión API a cuentas *co-host*).
   * Configurar el ajuste de precio (*markup* ~14.8 % + ajuste de IVA si aplica) en Beds24 al pasar Airbnb a tarifa *Host-Only Fee* (15.5 %) para mantener intacto el ingreso neto.
4. **Configuración en Booking.com:** Conectar individualmente las 10 propiedades independientes en Beds24.

---

## 7. Documentos Específicos del Proyecto
* `chatbot.md` — Diseño técnico del Módulo 1 (Chatbot HITL, prompts de `deepseek-flash`, memoria conversacional y flujo de Telegram).
* `reservas_sync.md` — Diseño técnico del Módulo 2 (Ingesta de reservas, idempotencia, detección de conflictos y panel de logs en React).