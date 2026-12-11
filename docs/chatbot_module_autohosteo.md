# Módulo 1 — Chatbot Asistido por IA con Validación Humana (`chatbot.md`)

## 1. Objetivo
Automatizar la lectura, traducción y redacción de respuestas para los mensajes de huéspedes recibidos en **Airbnb** y **Booking.com** a través de **Beds24 API v2**, utilizando `deepseek-flash` para generar borradores en **inglés** y **Telegram** como interfaz de aprobación en un clic (*Human-in-the-Loop*) antes de enviar cualquier mensaje al cliente.

---

## 2. Flujo de Ejecución Paso a Paso

### Fase A: Recepción y Filtrado de Mensajes
1. **Trigger por Webhook:** Beds24 envía un `POST /api/webhooks/beds24` cuando hay actividad en una reserva/mensaje (`bookId`, `propId`).
2. **Respuesta inmediata:** El controlador Spring valida el secreto del webhook, encola la tarea en un `@Async` (`ThreadPoolTaskExecutor`) y devuelve `200 OK` en <100 ms.
3. **Consulta de mensajes:** El worker llama a `OtaChannelGateway.fetchBookingMessages(bookId)` (`GET /bookings/messages?bookId={id}`).
4. **Deduplicación estricta:** Filtra mensajes donde `source == "guest"` y comprueba si `external_message_id` ya existe en `chatbot_queue`. Si existe, se ignora.

### Fase B: Construcción de Contexto y Seguridad
Antes de llamar a `deepseek-flash`, Spring ensambla el contexto dinámico:
1. **Datos del apartamento:** Obtiene la fila de `apartments` asociada a `propId` (`wifi_ssid`, `wifi_password`, `checkin_time`, `checkout_time`, `custom_rules`).
2. **Protección de códigos de acceso:** El campo `access_instructions` (códigos de portal/llave) **solo** se incluye en el prompt si la reserva en `reservations` tiene estado `CONFIRMED` y la fecha actual está dentro de `[checkin_date - 1 día, checkout_date]`. Nunca se expone en consultas previas a la reserva.
3. **Reglas globales:** Carga todos los registros activos de `global_rules`.
4. **Memoria conversacional:** Recupera los últimos **4–5 mensajes** intercambiados en ese mismo `external_booking_id` (tanto del huésped como respuestas previas aprobadas) para mantener continuidad (ej. seguimiento de incidencias técnicas).

### Fase C: Inferencia con `deepseek-flash`
Spring envía una petición `POST https://api.deepseek.com/chat/completions` con `model: "deepseek-flash"` y `response_format: { "type": "json_object" }`.

#### Estructura del System Prompt
* **Rol:** Asistente profesional de atención al huésped para alojamientos turísticos.
* **Idioma de salida:** La respuesta al huésped (`draft_reply_en`) debe redactarse **siempre en inglés** natural, amable y conciso, independientemente del idioma en que haya escrito el huésped.
* **Traducción:** Debe traducir el mensaje original del huésped al español (`guest_message_es`) para mostrarlo en Telegram.
* **Reglas estrictas:**
  * Aplicar `global_rules` (ej. negativa firme pero educada a *late check-outs*, pasos de diagnóstico de Wi-Fi).
  * Aplicar `custom_rules` del piso concreto.
  * **Criterio de escalado (`action = "ESCALATE"`):** Si el huésped reporta una avería grave, pide un reembolso/descuento, amenaza con mala reseña, solicita cambios de fechas/condiciones no cubiertos o pregunta algo que no consta en el contexto, **no inventar nada**: devolver `draft_reply_en: null` y `action: "ESCALATE"`.

#### Contrato JSON de Respuesta de DeepSeek
```json
{
  "action": "REPLY | ESCALATE",
  "detected_language": "fr",
  "guest_message_es": "Hola, ¿podríamos salir mañana a las 15:00 en lugar de las 11:00?",
  "draft_reply_en": "Hello! Thank you for reaching out. Unfortunately, due to our cleaning schedule for incoming guests, we are unable to offer a late check-out past 11:00 AM. You are welcome to leave your luggage at...",
  "reason": "Solicitud de late check-out rechazada según regla global."
}
```

### Fase D: Notificación y Validación en Telegram
Spring guarda el registro en `chatbot_queue` (estado `PENDING` si `action == "REPLY"`, o `ESCALATED` si `action == "ESCALATE"`) y envía un mensaje al chat privado de Telegram de la operadora:

* **Caso 1: Borrador listo (`PENDING`)**
  * Muestra: Apartamento, Plataforma (Airbnb/Booking), Huésped, Mensaje original + Traducción al español, y Borrador propuesto en inglés.
  * **Botones Inline:**
    * `[✅ Aprobar y Enviar]` -> `callback_data: "APPROVE:{queue_id}"`
    * `[❌ Rechazar]` -> `callback_data: "REJECT:{queue_id}"`
* **Caso 2: Requiere atención manual (`ESCALATED`)**
  * Muestra alerta `⚠️ ATENCIÓN MANUAL REQUERIDA`, motivo del escalado y el mensaje traducido para que la operadora conteste directamente desde la app de Airbnb/Booking/Beds24.

### Fase E: Ejecución Atómica al Aprobar
Cuando la operadora pulsa `[✅ Aprobar y Enviar]`:
1. Telegram envía el callback a `POST /api/telegram/webhook`.
2. **Bloqueo optimista / atómico en JPA:**
   ```sql
   UPDATE chatbot_queue 
   SET status = 'SENDING' 
   WHERE id = :queueId AND status = 'PENDING';
   ```
   Si filas afectadas == 0 (doble clic o ya procesado), se ignora.
3. Spring invoca `OtaChannelGateway.sendMessage(externalBookingId, draftReplyEn)` (`POST /bookings/messages` en Beds24).
4. Si Beds24 devuelve éxito (`200/201`):
   * Actualiza `status = 'SENT'` y `resolved_at = NOW()`.
   * Edita el mensaje en Telegram (`editMessageText`) quitando los botones y añadiendo `✅ Enviado a [Airbnb/Booking]`.
5. Si Beds24 falla:
   * Marca `status = 'ERROR'`, registra en `automation_logs` y avisa en Telegram para envío manual.

Si pulsa `[❌ Rechazar]`:
* Actualiza `status = 'REJECTED'` y edita el mensaje en Telegram indicando `❌ Descartado (contestar manualmente)`.

---

## 3. Casos Límite y Reglas de Negocio
* **Latencia del webhook:** Los webhooks de Beds24 tienen una latencia media de ~1 minuto. Se complementa con un job `@Scheduled` de respaldo cada 10 minutos que consulta mensajes recientes no procesados por si se perdiera algún webhook por red.
* **Disputas y AirCover:** El prompt instruye escalar cualquier queja sobre limpieza, daños o dinero para que la operadora lo gestione explícitamente dejando constancia oficial.
* **Caducidad de borradores:** Si un mensaje en `PENDING` supera las 12 horas sin aprobarse (p. ej., la operadora ya contestó por su cuenta en la app), un job nocturno lo marca como `EXPIRED` y limpia los botones de Telegram.