# VULL · Newsletter real en Vercel

## Estado de esta entrega

Se conserva HTML, CSS y JavaScript vanilla; solo se modifica el formulario de newsletter compartido por las tres páginas. No se ha migrado tu web a Lovable ni se ha cambiado tu alojamiento. Se incluyen funciones Node serverless para Vercel y pruebas sin dependencias.

**Pendiente de activar:** no se han facilitado credenciales, lista, plantilla, política de privacidad ni almacenamiento de consentimiento. No se ha enviado ningún correo real ni confirmado ningún contacto real. Las pruebas incluidas usan proveedores simulados exclusivamente en los tests; producción nunca simula un alta.

Los contactos confirmados se guardan en la lista de **Brevo**, no en Lovable. Brevo envía la confirmación; este código no añade un segundo email de aviso al propietario. Las solicitudes y su consentimiento se conservan temporalmente en Redis, con copia de la evidencia en los atributos del contacto confirmado de Brevo. Un fallo de Brevo nunca muestra éxito. Una copia de seguridad exportable de los consentimientos confirmados ayudaría a preservarlos ante incidencias; puede añadirse posteriormente.

## 1. Preparar Brevo

1. En tu cuenta de Brevo, verifica el remitente y el dominio de envío; configura SPF/DKIM según sus indicaciones y comprueba que el envío transaccional esté habilitado.
2. En **Contactos → Listas**, crea o identifica la lista de marketing de VULL y copia su ID numérico.
3. En **Configuración → Contactos → Atributos**, crea estos atributos de tipo **texto** con los nombres exactos:
   - `VULL_CONSENT_AT` (fecha y hora UTC ISO de aceptación)
   - `VULL_CONSENT_VERSION`
   - `VULL_CONSENT_TEXT`
   - `VULL_CONSENT_PURPOSE`
   - `VULL_CONSENT_PRIVACY_URL`
   - `VULL_CONSENT_ID`
4. Crea y activa una **plantilla transaccional de doble opt-in** en Brevo. Usa un remitente verificado. Ejemplo de asunto: «Confirma tu suscripción a VULL». Incluye un botón «Confirmar mi suscripción» cuyo enlace sea exactamente `{{ params.DOIurl }}`. Brevo sustituye esta variable por su enlace de confirmación, no por un enlace de tu elección. Incluye también el texto de consentimiento y el enlace a tu política. Copia el ID numérico de la plantilla.
5. No crees automatizaciones que añadan solicitudes pendientes a la lista. El endpoint oficial `/v3/contacts/doubleOptinConfirmation` hace el alta únicamente después de que el destinatario confirme.
6. En **Configuración → SMTP y API → Claves API**, crea una clave API de Brevo y guárdala únicamente en Vercel. No la pegues en un archivo ni en el chat.

Referencia oficial: https://developers.brevo.com/reference/create-doi-contact

## 2. Consentimientos y protección antispam

Crea una base Redis REST en Upstash (o conecta una existente compatible) y copia su URL REST y token en Vercel. Redis es necesario: la memoria de una función de Vercel no conserva consentimientos ni límites entre ejecuciones.

La función guarda fecha/hora, correo normalizado, texto exacto, versión, finalidad y URL legal antes de solicitar el envío. No guarda IP en el expediente ni la escribe en logs: usa un hash de la IP únicamente para contar intentos durante una hora. El hash del email empleado para deduplicación sigue siendo un dato seudonimizado, no anónimo. Redis aplica operaciones atómicas, un bloqueo por correo, un límite de 5 solicitudes por IP/hora, 3 por correo/día y 100 globales/hora, más una pausa de 10 minutos entre solicitudes del mismo correo. Incluye un campo trampa oculto y comprobación del origen.

Es una protección básica, no un CAPTCHA ni una garantía frente a botnets. Ajusta los límites a tu tráfico y configura también las reglas de Firewall de Vercel para `POST /api/newsletter/subscribe` (bloqueo/rate limiting de abusos antes de ejecutar la función). No desactives la cabecera protegida `x-vercel-forwarded-for`: el endpoint no acepta IPs de cabeceras arbitrarias del visitante. Para tráfico elevado o ataques distribuidos se recomienda añadir CAPTCHA validado en servidor.

Las solicitudes caducan a los 30 días en Redis. Los contactos confirmados conservan los atributos de aceptación en Brevo; Brevo gestiona su confirmación. El dato `VULL_CONSENT_AT` es la aceptación inicial, **no** la fecha de clic. Comprueba y conserva el registro DOI de Brevo como prueba de la confirmación, con el plazo de conservación que corresponda a tu política. Si necesitas un historial de eventos inmutable, habrá que añadir un archivo de auditoría dedicado. No se presenta Redis temporal como un historial legal permanente.

## 3. Variables de Vercel

En tu proyecto: **Settings → Environment Variables**, configura estas siete variables en **Production** y en los otros entornos que vayas a probar:

| Variable | Valor que debes obtener |
| --- | --- |
| `BREVO_API_KEY` | Clave privada de la cuenta de Brevo |
| `BREVO_LIST_ID` | ID numérico real de la lista |
| `BREVO_DOI_TEMPLATE_ID` | ID numérico real de la plantilla DOI activa |
| `SITE_URL` | Origen HTTPS exacto del despliegue, sin rutas ni parámetros, por ejemplo tu dominio de producción |
| `PRIVACY_POLICY_URL` | URL HTTPS real y publicada de la política de VULL |
| `UPSTASH_REDIS_REST_URL` | URL HTTPS REST de Redis |
| `UPSTASH_REDIS_REST_TOKEN` | Token privado REST de Redis |

No hay valores de ejemplo utilizables como credenciales ni archivo `.env` con secretos. Ninguna clave llega al navegador. `/api/newsletter/config` publica exclusivamente disponibilidad, URL legal y versión de consentimiento.

El ZIP original no contenía página legal. Por eso no se inventa una: el enlace se carga con la URL anterior y el formulario no permite enviar mientras falte configuración. La configuración comprueba el formato, **no** la existencia ni el contenido legal de esa página: debes abrirla y verificarla antes de activar.

## 4. Desplegar

1. Sube el contenido de la carpeta `vull-html` a tu repositorio de Vercel, sin modificar otras secciones. Usa **Framework Preset: Other**, sin comando de build, con la raíz apuntando a esa carpeta y salida estática en la raíz. No publiques únicamente los HTML: incluye `api/` y `lib/`.
2. Configura las variables y vuelve a desplegar. Vercel ejecuta las funciones con Node, no con Edge. El código utiliza `fetch` y `AbortSignal.timeout` nativos de Node 22 o posterior.
3. No necesitas instalar paquetes. Conserva el alojamiento en Vercel; abrir un HTML localmente o usar un servidor solo estático no ejecuta las funciones.
4. Si usas una URL de Preview diferente, `SITE_URL` debe coincidir con su origen exacto. Para probar sin afectar a la lista real, usa una lista y una plantilla separadas en Preview.

## 5. Probar el flujo completo antes de considerarlo activo

1. Abre la web publicada en escritorio y móvil. Verifica la casilla inicialmente desmarcada y el enlace real a la Política de Privacidad.
2. Prueba correo inválido y consentimiento sin marcar: no deben enviarse solicitudes.
3. Con una dirección que controles **y que no exista en Brevo**, solicita la suscripción. La respuesta debe ser HTTP 202 y aparecer «Revisa tu correo. Te hemos enviado un enlace para confirmar tu suscripción.».
4. En Upstash, verifica una clave `vull:consent:<id>` con estado `confirmation_requested`. En Brevo comprueba que **todavía no está en la lista de marketing**. El email puede tardar o caer en spam; que Brevo acepte la solicitud no garantiza que llegue a la bandeja de entrada.
5. Abre el email real, pulsa su enlace y comprueba que Brevo añade el contacto **una sola vez** a la lista correcta. Comprueba los seis atributos de consentimiento y el registro DOI. El enlace redirige al footer de tu web; la web no deduce el alta por un parámetro manipulable.
6. Repite el envío: un suscriptor existente muestra «ya registrado» sin nuevo DOI. Durante una solicitud pendiente se bloquean reintentos durante 10 minutos. El DOI caducado se vuelve a solicitar a través de Brevo, nunca con un alta directa.
7. Envía una campaña de prueba con su enlace de baja real de Brevo, date de baja y vuelve a enviar el formulario: debe mantener el bloqueo y no reactivar el contacto.
8. Un contacto existente fuera de esta lista tampoco se añade automáticamente. Es una decisión conservadora para respetar bajas y evitar duplicados; las resuscripciones, si se necesitan, requieren un proceso separado y explícito.
9. Prueba ausencia de configuración, errores de Brevo y Redis, límite de intentos y solicitudes desde un origen ajeno. No debe haber mensajes falsos de éxito.
10. Elimina solo tus registros de prueba identificados, no datos reales de otros contactos. Evita registrar correos y cuerpos de solicitudes en sistemas externos de observabilidad.

Pruebas automatizadas locales: `node --test tests/*.test.cjs`. No llaman a Brevo ni a Redis reales y no sustituyen los pasos anteriores.

## 6. Privacidad y bajas (España/UE)

Antes de lanzar, publica una política revisada que identifique al responsable, contacto y ejercicio de derechos; explique finalidad, base de consentimiento, destinatarios/encargados (Brevo, Vercel y Upstash), transferencias y garantías cuando procedan, conservación y derecho a retirar el consentimiento. Formaliza los acuerdos de tratamiento y elige regiones y condiciones adecuadas para España/UE. Esto es preparación técnica, no una certificación de cumplimiento ni asesoramiento jurídico.

Cada comunicación comercial debe incluir el enlace de baja de Brevo. No elimines su lista de supresión ni pongas `emailBlacklisted=false` automáticamente. Si borras un contacto para respetar una solicitud de supresión, decide con asesoramiento la mínima evidencia/supresión que debas conservar: al borrar toda evidencia de una baja, ningún formulario podrá distinguir un correo borrado de uno nuevo. El código nunca actualiza ni resuscribe contactos existentes. Las campañas o automatizaciones ajenas a este formulario deben respetar las mismas restricciones. Brevo gestiona sus propios enlaces DOI pendientes y bajas; comprueba también el escenario de baja durante una confirmación pendiente antes de lanzar.
