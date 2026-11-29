# Design System & UI Specification (`design.md`)

## 1. Filosofía y Enfoque Visual
- **Estilo**: Neobanco moderno, limpio y aireado (inspiración Revolut + Fuse Wallet).
- **Tema**: Modo claro predominante con superficies blancas elevadas sobre lienzo neutro gris suave.
- **Jerarquía**: Acceso instantáneo al saldo total del usuario (*Total Balance* en la parte superior), seguido de métricas de control de gasto semanal, cotizaciones en vivo y navegación inferior persistente.

---

## 2. Tokens de Color y Superficies

### Paleta Principal
- **Background App**: `#F7F8FA` (Gris ultra claro neutro).
- **Surface / Cards**: `#FFFFFF` (Blanco puro con `border-radius: 24px` y bordes sutiles `rgba(0,0,0,0.04)`).
- **Text Primary**: `#0F172A` (Casi negro, alto contraste).
- **Text Secondary / Muted**: `#64748B` (Gris pizarra medio para etiquetas e índices).
- **Text Tertiary / Disabled**: `#94A3B8`.

### Acentos y Estados
- **Primary Brand**: `#1E40AF` / `#0052FF` (Azul neobanco para tabs activos e iconos destacados).
- **Success / On-Track**: `#10B981` (Verde esmeralda para presupuestos cumplidos y variaciones positivas).
- **Destructive / Alert**: `#EF4444` (Rojo para alertas y variaciones negativas).
- **Secondary Pills**: `#F1F5F9` (Fondos de botones secundarios y buscadores).

---

## 3. Tipografía y Escalas
- **Font Family**: Inter o Plus Jakarta Sans (`sans-serif`).
- **Display Balance (Hero)**: `36px - 40px`, Bold (`font-extrabold` / `font-black`), tracking ajustado.
- **Section Headers**: `20px - 22px`, Bold (`font-bold`).
- **Card Titles & Values**: `16px - 17px`, Semi-bold (`font-semibold`).
- **Body & Captions**: `13px - 14px`, Regular a Medium (`text-muted-foreground`).
- **Micro-labels (Días, porcentajes, tags)**: `11px - 12px`, Medium.

---

## 4. Estructura y Jerarquía de Pantalla (Home / Wallet)

### A. Barra Superior (Header & Search)
1. **Avatar de Usuario**:
   - Círculo de `36px` con iniciales (ej. `JA`) e indicador de estado (punto de notificación rojo/verde en esquina).
2. **Barra de Búsqueda Integrada**:
   - Campo tipo píldora (`h-10`, fondo `#F1F5F9`), lupa a la izquierda y placeholder `"Search"`.
3. **Acciones Rápidas Superiores**:
   - Botón de analíticas (icono de barras/gráfico).
   - Botón de tarjeta física/virtual (icono de tarjeta).

---

### B. Bloque Hero: "Total Balance" *(Reemplazo del bloque John / Online Shopping)*
> **Propósito**: Permitir que el usuario consulte su capital total disponible de un vistazo sin distracciones.

1. **Top Row**:
   - Título de sección o contexto: `"Wallet"` a la izquierda.
   - Píldora interactiva a la derecha: `[ ✓ Copied ]` o `$belotag` para copiar dirección/alias al portapapeles.
2. **Etiqueta y Porcentaje**:
   - Texto `"Total Balance"` en gris suave con badge de asignación (ej. `● 100%`).
3. **Monto Principal**:
   - Cifra grande de alto impacto visual: `$0.00` (o saldo activo ej. `$12,450.80`).
   - Botón para alternar visibilidad (icono de ojo).
4. **Estado / Acción Rápida Inmediata**:
   - Mensaje de estado cuando esté en cero o acceso directo a recarga:
     - Subtexto: *"There is nothing here yet / Deposit tokens to your address"*
     - Botón de acción primaria en cápsula oscura: `[ ↓ Receive ]` o `[ + Agregar dinero ]`.

---

### C. Módulo "Spent this week" (Control de Presupuesto)
1. **Header del Card**:
   - Título: `"Spent this week"`.
   - Valor gastado: `£0` / `$0.00`.
   - Badge de estado: `[ ✓ On track ]` en verde suave.
   - Límite de gasto a la derecha (ej. `£0` o meta semanal).
2. **Indicador de Progreso**:
   - Barra horizontal dividida en segmentos con progreso activo en verde y días restantes punteados.
   - Días de la semana debajo: `Fri`, `Sat`, `Sun`, `Mon`, `Tue`, `Wed`, `Thu`.

---

### D. Módulo "Rates" (Mercados y Cotizaciones)
1. **Cabecera**:
   - `"Rates >"` con enlace al historial de tipo de cambio.
2. **Listado de Pares**:
   - **Fila 1**: Bandera / Icono Reino Unido, `"British pound"` (`GBP to EUR`), cotización `€1.1570`, variación `▼ 0.22%` en rojo.
   - **Fila 2**: Bandera / Icono Unión Europea, `"Euro"` (`EUR to GBP`), cotización `£0.8644`, variación `▲ 0.23%` en verde/azul.

---

### E. Módulos Adicionales (Scroll inferior)
- **Total wealth >**: desglose de inversiones, ahorros y criptoactivos.
- **Acceso a widgets personalizables**: botón flotante o botón `+` para reordenar widgets.

---

### F. Barra de Navegación Inferior (Persistent Bottom Tab Bar)
- **Contenedor**: Barra fija inferior con fondo blanco o cristal esmerilado (`backdrop-blur-md`).
- **Pestañas (5 items)**:
  1. **Home**: Icono de la marca / Casa (color primario activo con label `"Home"`).
  2. **Invest**: Icono de gráfica bursátil (`"Invest"`).
  3. **Transfers**: Flechas bidireccionales (`"Transfers"`).
  4. **Crypto**: Símbolo Bitcoin `₿` (`"Crypto"`).
  5. **Lifestyle**: Bolsa / Regalo (`"Lifestyle"`).
