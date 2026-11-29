<div align="center">

<img src="docs/media/banner.png" alt="SafeSend AI: billetera multimoneda para Latinoamérica" width="100%" />

# SafeSend AI

### Mueve, cambia y paga entre países de Latinoamérica, con seguridad que se entiende.

Prototipo funcional para el reto **Belo · Plata sin fronteras**.

![Reto](https://img.shields.io/badge/reto-Belo_·_Plata_sin_fronteras-7C5CFF?style=for-the-badge)
![Estado](https://img.shields.io/badge/estado-prototipo_funcional-A855F7?style=for-the-badge)

![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TanStack Start](https://img.shields.io/badge/TanStack_Start-SSR-FF4154)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-animaciones-0055FF?logo=framer&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-43_pruebas-6E9F18?logo=vitest&logoColor=white)
![Datos](https://img.shields.io/badge/datos-100%25_simulados-8B5CF6)

[**Míralo en acción**](#míralo-en-acción) · [**Recorrido**](#recorrido-por-la-app) · [**Pruébalo en 2 minutos**](#pruébalo-en-2-minutos) · [**Cómo viaja la plata**](#el-núcleo-cómo-viaja-la-plata-entre-países) · [**Motor de riesgo**](#el-motor-de-riesgo) · [**Correr el proyecto**](#correr-el-proyecto)

</div>

---

## Míralo en acción

<table>
  <tr>
    <th align="center" width="50%">🤝 Agente de mejor tasa</th>
    <th align="center" width="50%">⏱️ Si pasan 30 segundos</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/media/demo-transfer.gif" alt="Transferir: monto, ventana '¿Cómo quieres pagar?', mejor tasa y el agente comparando comerciantes con el ahorro en vivo" width="280" /></td>
    <td align="center"><img src="docs/media/demo-agent-timeout.gif" alt="El comerciante no confirma a tiempo: la app pregunta si seguir esperando o pagar al instante, y en el segundo intento se aprueba" width="280" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Pones el monto, tocas <b>Enviar</b> y eliges <b>pagar con mejor tasa</b>. El agente compara comerciantes por precio, reputación y tiempo de respuesta, descarta al poco confiable y te muestra <b>cuánto ahorras</b>.</sub></td>
    <td align="center"><sub>Si nadie confirma en 30 s, la plata sigue en custodia y eliges: <b>seguir esperando</b> la mejor tasa o <b>pagar al instante</b> con la tasa actual. <i>(La espera está acelerada en el GIF.)</i></sub></td>
  </tr>
  <tr>
    <th align="center">🤖 Envío con una frase</th>
    <th align="center">🛡️ Riesgo alto + código SMS</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/media/demo-guru.gif" alt="Guru prepara un envío a partir de la frase 'envía 50 soles a Sofía' y se paga al instante" width="280" /></td>
    <td align="center"><img src="docs/media/demo-security.gif" alt="Envío inusual: el motor de riesgo explica los motivos y pide un código SMS" width="280" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Escribes <i>"envía 50 soles a Sofía"</i>, Guru arma el resumen con la moneda del monto y el total, y pagas al instante con tu clave.</sub></td>
    <td align="center"><sub>US$ 1,800 a un alias nuevo: puntaje 75/100, motivos legibles y un código de 6 dígitos antes de mover la plata.</sub></td>
  </tr>
</table>

> Grabaciones reales del prototipo corriendo en el navegador, en tamaño de celular. El círculo violeta marca cada toque.

---

## El problema

Millones de latinoamericanos viven entre fronteras. Mandan plata a su familia, cobran en otra moneda o ahorran en dólares para protegerse de la inflación. Hoy lo hacen con **comisiones altas**, **transferencias que tardan días** y **apps que no explican nada**. Además, quien nunca tuvo banco suele quedar afuera, porque no entiende qué es un "dólar digital" ni confía en dónde está tocando.

## La solución

**SafeSend AI** es una billetera multimoneda pensada para la persona que la usa, no para el banco:

| | |
|---|---|
| **Envía a cualquier país** | Elige un contacto o escribe cualquier alias. Por detrás, la plata viaja como dólar digital ([ver cómo](#el-núcleo-cómo-viaja-la-plata-entre-países)), y la persona solo ve el **total en su moneda antes de confirmar**. |
| **Agente de mejor tasa** | Al enviar eliges **pagar al instante** o **con mejor tasa**. Con mejor tasa, un agente compara comerciantes por precio, reputación y tiempo de respuesta, con la plata en custodia y una **espera máxima de 30 s**. La ganancia es una mejor tasa, no especular con cripto. |
| **Habla con Guru** | Un asistente donde escribes o **dictas por voz** *"envía 50 soles a Sofía"*, o le **muestras la foto de un QR de cobro**, y prepara el envío por ti. |
| **Seguridad que se nota** | Un **motor de riesgo** puntúa cada operación de 0 a 100 y explica *por qué* algo es inusual. Solo pide un paso extra cuando hace falta. |
| **Tu primera vez** | Un **tutorial guiado** sobre la app real y un glosario de 4 términos (cripto, dólar digital, swap, comisión) en una línea cada uno. |
| **Mis gastos** | Estadísticas semanales y mensuales, categorías y un consejo de cuánto ahorraste en comisiones. |

> **Principio de diseño:** nada sale de la cuenta sin que la persona vea el total antes. Toda transferencia pide su clave; los pagos QR chicos y de riesgo bajo pasan con un toque, como pagar con contactless, y suben de verificación apenas algo se ve inusual. Guru **prepara** las operaciones, pero **nunca decide sola** con la plata de nadie.

---

## Recorrido por la app

### 1 · Primeros pasos

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/media/screens/login.png" alt="Pantalla de acceso con clave" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/onboarding.png" alt="Bienvenida: tu pasaporte financiero" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/tutorial.png" alt="Tutorial guiado sobre la app real" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/home.png" alt="Inicio con saldo, accesos rápidos y gastos del mes" width="190" /></td>
  </tr>
  <tr>
    <td align="center"><b>Acceso seguro</b><br/><sub>Clave numérica validada en el servidor, con límite de intentos.</sub></td>
    <td align="center"><b>Bienvenida</b><br/><sub>Qué hace la app, en tres líneas.</sub></td>
    <td align="center"><b>Tutorial guiado</b><br/><sub>10 pasos sobre la app real, se puede saltar.</sub></td>
    <td align="center"><b>Inicio</b><br/><sub>Saldo por moneda, accesos rápidos y Guru siempre a mano.</sub></td>
  </tr>
</table>

### 2 · Enviar dinero a otro país

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/media/screens/transfer-contacts.png" alt="Elegir contacto o escribir un alias nuevo" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/transfer-amount.png" alt="Monto con la moneda del país que recibe marcada y el total en soles" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/transfer-popup.png" alt="Ventana '¿Cómo quieres pagar?' con pagar al instante o con mejor tasa" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/transfer-success.png" alt="Envío completado con el ahorro y el número de operación" width="190" /></td>
  </tr>
  <tr>
    <td align="center"><b>① A quién</b><br/><sub>Contactos por país o cualquier alias nuevo.</sub></td>
    <td align="center"><b>② Monto y moneda</b><br/><sub>La del país que recibe viene marcada; ves el total en soles.</sub></td>
    <td align="center"><b>③ ¿Cómo quieres pagar?</b><br/><sub>Al instante, o con mejor tasa si puedes esperar un poco.</sub></td>
    <td align="center"><b>④ Comprobante</b><br/><sub>Lo que pagaste, lo que ahorraste y el n.º de operación.</sub></td>
  </tr>
</table>

### 3 · El agente de mejor tasa

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/media/screens/agent-searching.png" alt="El agente compara comerciantes y muestra el ahorro mientras espera la confirmación" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/agent-confirmed.png" alt="El comerciante confirmó: ahorraste frente a la tasa normal" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/agent-expired.png" alt="A los 30 segundos: seguir esperando o pagar al instante" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/tutorial-agent.png" alt="Paso del tutorial en Ayuda que explica el agente" width="190" /></td>
  </tr>
  <tr>
    <td align="center"><b>Compara por ti</b><br/><sub>Precio, ⭐ reputación y tiempo de respuesta. Descarta al poco confiable.</sub></td>
    <td align="center"><b>Ahorro visible</b><br/><sub>La plata sale de custodia solo cuando el comerciante confirma.</sub></td>
    <td align="center"><b>Espera máxima: 30 s</b><br/><sub>Si nadie confirma, eliges seguir esperando o pagar al instante.</sub></td>
    <td align="center"><b>Explicado en Ayuda</b><br/><sub>Qué es, qué beneficio trae y cómo funciona.</sub></td>
  </tr>
</table>

### 4 · Guru y la seguridad que se explica

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/media/screens/guru-welcome.png" alt="Guru chat con preguntas sugeridas" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/guru-summary.png" alt="Guru arma el resumen del envío a partir de una frase" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/risk-alert.png" alt="Aviso de riesgo alto con los motivos" width="190" /></td>
    <td align="center" width="25%"><img src="docs/media/screens/risk-sms.png" alt="Verificación adicional con código SMS simulado" width="190" /></td>
  </tr>
  <tr>
    <td align="center"><b>Guru</b><br/><sub>Escribe, dicta por voz o muestra un QR.</sub></td>
    <td align="center"><b>De frase a envío</b><br/><sub><i>"envía 200 pesos mexicanos a Sofía"</i> → resumen con la moneda del monto y el total.</sub></td>
    <td align="center"><b>Riesgo explicado</b><br/><sub>Puntaje 0–100 y el <i>por qué</i> en lenguaje simple.</sub></td>
    <td align="center"><b>Paso extra</b><br/><sub>Solo cuando el riesgo es alto: código de 6 dígitos.</sub></td>
  </tr>
</table>

<details>
<summary><b>🖼️ Ver más pantallas: gastos, cambio de moneda, pago QR, tarjeta y perfil</b></summary>
<br/>

<table>
  <tr>
    <td align="center" width="20%"><img src="docs/media/screens/stats.png" alt="Mis gastos: semana, promedio y categorías" width="160" /></td>
    <td align="center" width="20%"><img src="docs/media/screens/swap.png" alt="Intercambiar entre monedas" width="160" /></td>
    <td align="center" width="20%"><img src="docs/media/screens/qr.png" alt="Pagar con QR en comercios de ejemplo" width="160" /></td>
    <td align="center" width="20%"><img src="docs/media/screens/card.png" alt="Tarjeta virtual LUX con límites" width="160" /></td>
    <td align="center" width="20%"><img src="docs/media/screens/profile.png" alt="Perfil con contactos y cierre de sesión" width="160" /></td>
  </tr>
  <tr>
    <td align="center"><b>Mis gastos</b><br/><sub>Semana o mes, por categoría.</sub></td>
    <td align="center"><b>Cambiar</b><br/><sub>USD, EUR, BRL y BTC.</sub></td>
    <td align="center"><b>Pagar QR</b><br/><sub>Comercios de ejemplo en LATAM.</sub></td>
    <td align="center"><b>Tarjeta LUX</b><br/><sub>Congelar y ver número con clave.</sub></td>
    <td align="center"><b>Perfil</b><br/><sub>Contactos, reinicio y cerrar sesión.</sub></td>
  </tr>
</table>

</details>

---

## Pruébalo en 2 minutos

Con el proyecto corriendo ([cómo levantarlo](#correr-el-proyecto)), prueba esto en orden:

| # | Haz esto | Qué vas a ver |
|:-:|---|---|
| 1 | Entra con tu clave y toca **Comenzar** | El tutorial guiado sobre la app real |
| 2 | Abre **Guru chat** y escribe *"envía 50 soles a Sofía"* | El resumen con lo que recibe Sofía en MXN y el total en soles |
| 3 | Escribe *"¿cuál es mi saldo?"* o *"¿cuánto gasté?"* | Respuestas con los datos de la billetera |
| 4 | Escribe *"envía 1800 dólares a @nuevo.contacto"* | Riesgo alto (75/100), sus motivos y el código SMS en pantalla |
| 5 | Ve a **Transferir**, elige un contacto, pon el monto y toca **Enviar** | La ventana *"¿Cómo quieres pagar?"*: **al instante** o **con mejor tasa** |
| 6 | Elige **Pagar con mejor tasa** | El agente compara comerciantes en vivo (precio, reputación y tiempo de respuesta) y te muestra cuánto ahorras. Con *"Demo: simular que el comerciante no confirma"*, a los 30 s te deja seguir esperando o pagar al instante |
| 7 | Abre `/demo-qr/index.html` en otra pantalla y apunta la cámara de Guru | El envío se llena solo desde el QR de cobro |
| 8 | Pon una clave equivocada varias veces | *"Te quedan N intentos"* y, al quinto error, bloqueo de 5 minutos |

<details>
<summary><b>💬 Más frases que entiende Guru</b></summary>
<br/>

| Frase | Qué entiende |
|---|---|
| *"manda 20 euros a Lucía"* | Contacto guardado, monto en EUR |
| *"transfiere 1.500 a @carlos"* | Alias, separador de miles |
| *"envía 10 dólares a @juan99"* | Alias nuevo: te pregunta el país y lo marca para revisar con más cuidado |
| *"¿cuál fue mi último envío?"* | Consulta al historial |
| *"¿qué comisión pagaré?"* | Explica la comisión antes de enviar |

</details>

---

## El núcleo: cómo viaja la plata entre países

> Este es el corazón del proyecto. Todo lo demás (Guru, el motor de riesgo, el tutorial) existe para que este envío sea más fácil y más seguro.

Para la persona, enviar dinero es un solo gesto: elige a quién, cuánto y confirma. Toda la mecánica financiera ocurre por detrás, sin pedirle que entienda qué es una blockchain.

```mermaid
flowchart LR
    A["Laura paga<br/>en soles o USD"] --> B["1 · On-ramp<br/>compra USDC"]
    B --> C["2 · Envío<br/>red blockchain<br/>(segundos, centavos)"]
    C --> D["3 · Off-ramp<br/>vende USDC por<br/>moneda local"]
    D --> E["Lucía recibe<br/>en euros"]
```

| Paso | Qué pasa | Por qué es más barato |
|---|---|---|
| **1 · On-ramp** | El dinero de quien envía se convierte en una stablecoin (USDC o USDT), un dólar digital que siempre vale 1 USD. | No hace falta abrir una cuenta en el extranjero. |
| **2 · Envío** | El dólar digital viaja por la red más conveniente (Solana, Tron…). El sistema compara el costo de cada red y elige la más barata. | Se salta los bancos corresponsales: llega en segundos, no en días. |
| **3 · Off-ramp** | En el país de destino, el dólar digital se vende por moneda local al mejor precio entre varios proveedores y se acredita a quien recibe. | La competencia entre proveedores baja el margen del cambio. |

Antes de confirmar, la persona ve **un único número**: el total que paga en su moneda, con todo incluido. Ese número es la suma de los tres pasos.

### Qué hace el prototipo en cada paso

| Paso | En producción | En este prototipo |
|---|---|---|
| Cotización | Precio en vivo de cada proveedor | Tasas fijas en [`TransferRateScreen.tsx`](src/components/belo/TransferRateScreen.tsx) (por ejemplo, 1 USD = S/ 3.75) |
| Elección de ruta | Compara el costo real de cada red y de cada comerciante | Al tocar **Enviar**, la persona elige **pagar al instante** o **con mejor tasa**. Con mejor tasa, un agente ([`best-rate.ts`](src/lib/best-rate.ts)) compara comerciantes simulados por precio, reputación y tiempo de respuesta, con la plata en custodia y una espera máxima de 30 s |
| Costo total | Comisiones de red + margen de cambio | Una comisión fija por país del 1.1 % al 1.3 % sobre el monto, que es también el costo que muestra la ruta ganadora |
| Liquidación | Compra, envío y venta reales | Se descuenta el total del saldo de quien envía; del lado de quien recibe no se mueve nada |

El prototipo muestra la **experiencia completa** y las **reglas de seguridad reales**, y deja la liquidación simulada, como pide el reto. Conectarlo a producción significa reemplazar la cotización fija y el descuento local por la infraestructura de pagos de Belo, sin cambiar lo que ve la persona.

---

## Arquitectura

```mermaid
flowchart LR
    subgraph Cliente["Navegador · React 19"]
        UI["Pantallas<br/>Inicio · Transferir · Cambiar<br/>QR · Gastos · Perfil"]
        Guru["Guru chat<br/>texto · voz · cámara"]
        Store["wallet-store<br/>estado de la billetera"]
        Risk["risk-engine<br/>puntaje 0–100"]
        Intent["guru-intent<br/>parser de frases"]
        QR["qr · jsQR<br/>lectura de códigos"]
    end

    subgraph Servidor["Servidor · TanStack Start"]
        Gate["gate.functions<br/>funciones de servidor"]
        Sec["security.server<br/>intentos · código SMS · bloqueos"]
        Session[("Cookie de sesión<br/>cifrada · HttpOnly")]
    end

    Guru --> Intent
    Guru --> QR
    UI --> Store
    Guru --> Store
    Store --> Risk
    Store -- "clave / código" --> Gate
    Gate --> Sec
    Gate --> Session
```

**Cada operación saliente pasa por un único punto de control** (`authorizeOutgoing` en [`wallet-store.tsx`](src/lib/wallet-store.tsx)). La transferencia manual, Guru y los pagos QR usan el mismo camino, así que ninguna vía puede saltarse la verificación.

```mermaid
sequenceDiagram
    actor U as Persona
    participant A as App
    participant R as Motor de riesgo
    participant S as Servidor
    U->>A: Confirmar envío
    A->>R: monto, destinatario, historial, hora
    R-->>A: puntaje + motivos
    A->>U: aviso con motivos (si es medio o alto)
    U->>S: clave
    S-->>A: ok / "te quedan N intentos" / bloqueado
    alt riesgo alto
        S->>U: código SMS (simulado)
        U->>S: código de 6 dígitos
        S-->>A: ok / bloqueo de 5 min
    end
    A->>U: comprobante #SS-xxxxx
```

---

## El motor de riesgo

<img src="docs/media/screens/risk-summary.png" alt="Guru muestra el puntaje de riesgo y sus motivos antes de confirmar" width="230" align="right" />

[`src/lib/risk-engine.ts`](src/lib/risk-engine.ts) son unas 100 líneas de matemática pura, sin modelos opacos. Cada regla suma puntos **y una explicación legible** que se muestra al usuario.

| Señal | Cálculo | Puntos |
|---|---|---|
| **Monto atípico** | Puntaje z del monto contra tu historial de envíos: `z = (monto − μ) / σ` | z ≥ 2 → **+25** · z ≥ 3 → **+40** |
| **Porción del saldo** | `monto / saldo disponible` | ≥ 50 % → **+20** · ≥ 80 % → **+35** |
| **Velocidad** | 3 o más operaciones en 5 minutos | **+25** |
| **Destinatario nuevo** | Primera transferencia a ese alias | **+15** |
| **Horario inusual** | Entre 00:00 y 05:59 | **+10** |

| Puntaje | Nivel | Qué pide |
|---|---|---|
| 0 – 29 | 🟢 Bajo | Solo la clave (los pagos QR chicos pasan directo) |
| 30 – 59 | 🟡 Medio | Aviso con los motivos + clave |
| 60 – 100 | 🔴 Alto | Aviso + clave + **código SMS de 6 dígitos** |

**Por qué así:** un falso positivo (pedir un código de más) solo incomoda, pero un falso negativo cuesta plata. Por eso el sistema escala la fricción de a poco y **siempre explica el motivo**, para que la persona aprenda a reconocer una estafa en vez de sentir que la app la castiga.

El historial parte de una base simulada de 8 envíos de las últimas semanas, así el puntaje z funciona desde la primera operación. Después se suman las operaciones reales de la sesión.

---

## Guru: el asistente

Guru **no es un LLM**. Es un asistente determinista con tres entradas:

- **Texto y voz:** [`guru-intent.ts`](src/lib/guru-intent.ts) entiende frases como *"manda 20 euros a Lucía"*, *"transfiere 1.500 a @carlos"* o *"envía 10 dólares a @juan99"*. Detecta el verbo, el contacto o alias, el monto (con separadores de miles y decimales) y la moneda, y convierte a soles cuando hace falta. La voz se transcribe con la Web Speech API del navegador.
- **Cámara:** [`CameraCapture.tsx`](src/components/belo/CameraCapture.tsx) abre la cámara dentro de la app y busca códigos QR en vivo cada 300 ms con `jsQR`. Si la persona apunta a un QR de cobro (`safesend:pay?to=…&amount=…&currency=…`), Guru llena el envío solo.
- **Preguntas:** responde *"¿cuál es mi saldo?"*, *"¿cuánto gasté?"* o *"¿cuál fue mi último envío?"* con los datos de la billetera.

Elegimos un parser determinista a propósito: es **predecible, auditable y funciona sin internet**. Para una operación con dinero, que la frase *"envía 50"* nunca se interprete como *"envía 500"* vale más que la flexibilidad de un modelo generativo. En la hoja de ruta, un LLM se encargaría de la conversación libre y este parser seguiría validando los datos de cada envío.

---

## Capas de seguridad

| Capa | Dónde | Detalle |
|---|---|---|
| Clave con límite de intentos | Servidor | 5 errores → bloqueo de 5 min, incluso con la clave correcta. Lo validamos con una prueba de fuerza bruta. |
| Código SMS | Servidor | Se genera con `crypto.randomInt` y se guarda como hash SHA-256. Vence en 60 s, admite 3 intentos y después bloquea envíos y pagos 5 min. |
| Comparación de clave | Servidor | `timingSafeEqual`, sin pistas por tiempo de respuesta. |
| Sesión | Servidor | Cookie cifrada, `HttpOnly`, `Secure`, `SameSite=None`, `Partitioned`. |
| Protección CSRF | Servidor | Las funciones de servidor rechazan pedidos de otros orígenes (403). |
| Datos de tarjeta | Cliente + servidor | Ver el número y el CVV pide la clave, y se ocultan solos a los 30 s. |
| Cierre de sesión | Cliente + servidor | Botón en Perfil y cierre automático tras 15 min sin uso. |
| Comprobante | Cliente | Cada envío y pago genera un número de operación con fecha y hora. |

---

## Qué es real y qué es simulado

Siguiendo las reglas del reto, **no se usan datos reales de usuarios** y ningún agente opera solo con la plata de la persona.

| Real (funciona) | Simulado |
|---|---|
| Motor de riesgo, parser de frases y lectura de QR | Saldo, contactos e historial (guardados en el navegador) |
| Transcripción de voz y cámara en vivo | Tasas de cambio fijas (1 USD = S/ 3.75 · 1 EUR = 1.08 USD · 1 BTC = 65,000 USD) |
| Límite de intentos, código y sesión en el servidor | El envío del SMS (el código se muestra en pantalla) |
| Cambio de moneda con saldo por moneda | El comparador de rutas (costos de referencia) |

**Límites conocidos:** el saldo vive en el navegador, así que una versión de producción lo movería a un backend con libro contable. Los bloqueos de seguridad se guardan en memoria y se reinician al reiniciar el servidor. El dictado por voz funciona en Chrome y Edge, y envía el audio a Google para transcribirlo.

---

## Correr el proyecto

**Requisitos:** Node.js 20 o superior y npm.

```bash
npm install

# La clave debe ser numérica (la app usa un teclado de dígitos)
SESSION_SECRET="una-frase-larga-de-al-menos-32-caracteres" \
SITE_PASSWORD="0000" \
npm run dev
```

Abre **http://localhost:8080** y entra con la clave que configuraste.

> **Cámara y micrófono** solo funcionan en `localhost` o con HTTPS, porque es una regla del navegador. En otro contexto, la cámara usa el selector nativo del celular.

Para probar el pago con foto, abre **http://localhost:8080/demo-qr/index.html** en otra pantalla (o imprímela) y apunta la cámara de Guru a uno de los códigos. Hay cobros de riesgo bajo, medio y alto.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | 43 pruebas automáticas (Vitest). Necesita `SITE_PASSWORD` y `SESSION_SECRET` definidas. |
| `npm run build` | Build de producción |
| `node scripts/generate-demo-qr.mjs` | Regenera los QR de prueba en `public/demo-qr/` |

---

## Estructura

```
src/
├── lib/
│   ├── risk-engine.ts       Motor de riesgo (puntaje z, velocidad, horario…)
│   ├── guru-intent.ts       Parser de frases en español ("envía 50 soles a Sofía")
│   ├── qr.ts                Formato y lectura de QR de cobro
│   ├── spending.ts          Estadísticas de gastos por día, semana y categoría
│   ├── wallet-store.tsx     Estado de la billetera + punto único de autorización
│   ├── gate.functions.ts    Funciones de servidor: entrar, salir, autorizar, código SMS
│   └── security.server.ts   Límite de intentos, código hasheado y bloqueos
├── components/belo/
│   ├── GuruChat.tsx         Asistente: texto, voz, cámara, revisión y confirmación
│   ├── CameraCapture.tsx    Cámara en vivo con detección de QR
│   ├── useVoiceNote.ts      Grabación de audio + transcripción
│   ├── SecurityCodeStep.tsx Paso del código SMS
│   ├── TutorialTour.tsx     Tutorial guiado + glosario
│   ├── StatsScreen.tsx      Pantalla "Mis gastos"
│   ├── ContactsScreen.tsx   Lista y alta de contactos
│   └── …                    Inicio, Transferir, Cambiar, QR, Tarjeta, Perfil
└── test/                    43 pruebas: riesgo, parser, QR, seguridad, flujos, cuentas
```

*La carpeta `components/belo` conserva el nombre de la base original del proyecto.*

**Stack:** React 19 · TanStack Start (SSR y funciones de servidor) · TypeScript estricto · Tailwind CSS 4 · Framer Motion · jsQR · Zod · Vitest.

---

## De prototipo a producto

Las piezas centrales están separadas de la interfaz y no dependen de servicios externos: [`risk-engine.ts`](src/lib/risk-engine.ts), [`guru-intent.ts`](src/lib/guru-intent.ts), [`qr.ts`](src/lib/qr.ts) y [`security.server.ts`](src/lib/security.server.ts) son TypeScript puro, con sus propias pruebas. Llevarlas a producción no exige reescribirlas, sino conectarlas a la infraestructura existente:

- La **cotización fija** se reemplaza por precios en vivo de los proveedores de Belo.
- El **descuento local del saldo** se reemplaza por la liquidación real (compra, envío y venta del dólar digital).
- El **punto único de autorización** (`authorizeOutgoing`) se mantiene: cualquier canal nuevo pasa por el mismo control de riesgo.

Lo que ve la persona no cambia.

### Hoja de ruta

1. **Backend con libro contable:** el saldo y los movimientos pasan al servidor y cada operación queda firmada.
2. **Cuentas por persona:** registro, clave propia y verificación de identidad (KYC) según cada país.
3. **Rutas reales:** cotizaciones en vivo de stablecoins (USDC/USDT) y de proveedores locales.
4. **Motor de riesgo que aprende:** las mismas reglas explicables, con pesos calibrados sobre casos reales de fraude.
5. **Guru con LLM:** conversación libre, con el parser actual como validador final de cada monto y destinatario.
6. **SMS real** y notificaciones push por cada movimiento.

---

<div align="center">

Hecho para el reto **Belo · Plata sin fronteras** · Todos los datos de este prototipo son simulados.

</div>
