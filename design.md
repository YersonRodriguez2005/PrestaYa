# Sistema de Diseño y Guía de UI/UX (`design.md`)

**Proyecto:** App Móvil Minimalista de Control y Cobro de Préstamos\
**Enfoque Visual:** Tema Oscuro (*Dark-First*), minimalista, sin saturación de datos y con micro-interacciones fluidas a 60fps\
**Stack de Estilos:** React + Tailwind CSS + Framer Motion (o CSS Keyframes GPU) + Capacitor (Android)

---

## 1. Filosofía de Diseño

* **Minimalismo radical:** Cada pantalla muestra únicamente lo indispensable para decidir y cobrar rápido. Si un dato no ayuda a prestar o abonar, no va en la vista principal.
* **Dark-Only por defecto:** Diseñada para ahorrar batería en pantallas OLED de celulares Android, reducir la fatiga visual en cobros nocturnos y ofrecer alto contraste en exteriores.
* **Jerarquía de dinero real:** Los montos (`Recaudado hoy`, `Saldo pendiente`, `Cuota sugerida`) siempre son los protagonistas visuales mediante tipografía tabular (`tabular-nums`).
* **Uso con una sola mano (Thumb-Zone):** Todas las acciones principales (`Nuevo préstamo`, `Abonar`, `Confirmar pago`) se ubican en el tercio inferior de la pantalla.
* **Movimiento con propósito:** Cada toque, cambio de pantalla y abono registrado responde con una animación sutil y rápida (`150ms–300ms`) sin lag en Android de gama media/baja.

---

## 2. Paleta de Colores (Dark Mode Exclusivo)

Tonos carbón profundos (evitando `#000000` en superficies para dar profundidad) con acentos vibrantes para estados financieros.

### Superficies y Fondos

| Token Tailwind | Hex | Uso |
| :--- | :--- | :--- |
| `bg-canvas` | `#0B0F14` | Fondo principal de toda la aplicación |
| `bg-surface` | `#121821` | Tarjetas de préstamos, contenedores y barra inferior |
| `bg-elevated` | `#1A222E` | Modales, *bottom sheets*, inputs y botones secundarios |
| `border-subtle` | `#243040` | Bordes finos de separación (`1px`) |

### Tipografía

| Token Tailwind | Hex | Uso |
| :--- | :--- | :--- |
| `text-primary` | `#F1F5F9` | Títulos, nombres de clientes y montos principales |
| `text-secondary` | `#94A3B8` | Etiquetas, subtítulos y fechas |
| `text-muted` | `#64748B` | Placeholders y metadatos secundarios |

### Acentos y Estados Financieros

| Token Tailwind | Hex | Significado / Uso |
| :--- | :--- | :--- |
| `accent-primary` | `#10B981` | **Esmeralda** — Botones principales, abono registrado, estado `PAGADO` |
| `accent-glow` | `rgba(16,185,129,0.18)` | Fondo suave / resplandor de éxito |
| `accent-info` | `#38BDF8` | **Cian** — Capital prestado y totales informativos |
| `accent-warning` | `#F59E0B` | **Ámbar** — Indicador visual si `fecha_fin < hoy` (préstamo vencido en UI) |
| `accent-danger` | `#F43F5E` | **Rosa/Rojo** — Eliminar abono o préstamo |

---

## 3. Tipografía

* **Familia principal:** `Inter` o `Plus Jakarta Sans` (sin serifa, excelente legibilidad en móvil).
* **Números y moneda (COP):** Activar siempre `tabular-nums` en Tailwind para alinear montos verticalmente.

| Rol | Tamaño | Peso | Clase Tailwind |
| :--- | :--- | :--- | :--- |
| Monto Hero (Dashboard) | `32px` | Bold (`700`) | `text-3xl font-bold tabular-nums` |
| Título de Pantalla | `20px` | SemiBold (`600`) | `text-xl font-semibold` |
| Nombre de Cliente | `16px` | SemiBold (`600`) | `text-base font-semibold` |
| Valor Cuota / Abono | `14px` | Medium (`500`) | `text-sm font-medium tabular-nums` |
| Etiqueta / Microtexto | `12px` | Regular (`400`) | `text-xs text-slate-400` |

---

## 4. Arquitectura de Pantallas (Wireframes Lógicos)

### 4.1. Dashboard Minimalista (Inicio)

Diseñado para no saturar de información. Muestra únicamente **4 métricas** y la lista rápida de préstamos activos:

* **Header:** Saludo breve + fecha de hoy (`America/Bogota`) + botón de búsqueda rápida.
* **Card Principal (Recaudo de Hoy):** Fondo con gradiente oscuro sutil (`#121821` → `#0F1F1B`) mostrando el total recaudado hoy con contador animado.
* **Fila de 3 Métricas Compactas:**
  1. `Capital prestado` (en préstamos activos)
  2. `Saldo por cobrar`
  3. `Activos` (cantidad de préstamos)
* **Lista de Préstamos Activos:** Tarjetas limpias con:
  * Nombre del cliente + punto de estado (verde = al día, ámbar = `fecha_fin < hoy`).
  * Barra de progreso fina (`total_abonado / total_a_pagar`).
  * Saldo pendiente a la derecha + botón rápido **`+ Abonar`** (precarga `valor_cuota_sugerida`).
* **Botón Flotante (FAB):** Botón circular esmeralda `+` en la esquina inferior derecha para crear un préstamo nuevo.

### 4.2. Nuevo Préstamo (Interés Simple Mensual)

Flujo rápido en una sola pantalla desplazable con los datos mínimos:

1. **Cliente:** Selector desplegable o creación rápida escribiendo solo el **Nombre** (opcional: teléfono y nota).
2. **Monto prestado (`$`):** Input numérico grande en COP.
3. **Interés mensual (`%`):** Ej. `15`.
4. **Plazo en meses:** Selector rápido (`1`, `2`, `3`, `6` o número libre).
5. **Frecuencia sugerida (Chips):** `DIARIO` | `SEMANAL` | `QUINCENAL` | `MENSUAL` | `LIBRE`.

* **Panel de Cálculo en Vivo (Sticky / Fijo abajo):** Se actualiza al instante mientras el usuario escribe:
  * `Interés total` | **`Total a pagar`** | `Cuota sugerida` (ej. `$500.000` al `15%` por `2 meses` → Interés `$150.000`, Total `$650.000`, Diario sugerido **`$11.000`**).
* **Botón Principal:** `Crear Préstamo` (ancho completo, altura `52px`).

### 4.3. Detalle del Préstamo e Historial de Abonos

Reemplaza la tarjeta rígida de 60 casillas vacías por una vista limpia y flexible:

* **Encabezado Compacto:** Nombre del cliente, badge de estado (`ACTIVO` / `PAGADO`), plazo (`2 meses · 15% mensual`) y barra de progreso animada.
* **Resumen de 3 Datos:** `Total` | `Abonado` | `Saldo pendiente`.
* **Botón Principal (Thumb-Zone):** `Registrar Abono` (fijo en la parte inferior, precarga la `valor_cuota_sugerida`, ej. `$11.000`).
* **Historial de Abonos Reales:** Lista vertical limpia (del más reciente al más antiguo) con:
  * Fecha (`31 dic`)
  * Método (`EFECTIVO` / `TRANSFERENCIA` en chip sutil)
  * Monto abonado (`+$11.000` en esmeralda)
  * Opción discreta (swipe o ícono) para eliminar un abono erróneo.

### 4.4. Bottom Sheet de Abono Rápido (1 Toque)

Se abre desde el Dashboard (`+ Abonar`) o desde el Detalle del Préstamo:

* **Input de Monto:** Precargado con `valor_cuota_sugerida` (editable para abonos parciales, dobles o libres).
* **Selector de Método (2 chips):** `Efectivo` | `Transferencia`.
* **Fecha:** Hoy por defecto (editable).
* **Nota corta (opcional):** Placeholder `"Ej. Abono parcial"`.
* **Botón Grande:** `Confirmar Abono` → feedback visual de éxito y cierre automático.

### 4.5. Clientes (Directorio Simple)

* Buscador por nombre.
* Lista con `Nombre` + `Teléfono` (si existe) + cantidad de préstamos activos.
* Creación y edición rápida con solo el **Nombre** obligatorio.

### 4.6. Navegación Inferior (Bottom Nav)

Barra fija inferior con *glassmorphism* oscuro (`bg-[#121821]/85 backdrop-blur-md`):

1. **Inicio** (Dashboard 4 métricas + ruta rápida)
2. **Préstamos** (Filtros simples: `Activos` | `Pagados`)
3. **Clientes** (Directorio minimalista)

---

## 5. Sistema de Animaciones y Movimiento (60fps)

Para mantener fluidez total en dispositivos Android:

1. Animar **únicamente** propiedades GPU: `transform` (`translate`, `scale`) y `opacity`.
2. Respetar `prefers-reduced-motion`.

| Elemento | Animación | Duración | Curva (`easing`) |
| :--- | :--- | :--- | :--- |
| **Entrada de Pantallas** | `fade-in` + `translateY(12px -> 0)` | `220ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| **Toque en Botones / Tarjetas** | Efecto *press* (`scale(0.96)`) | `100ms` | `ease-out` |
| **Lista de Préstamos / Abonos** | Entrada escalonada (*stagger* de `35ms`) | `250ms` | `ease-out` |
| **Bottom Sheet de Abono** | Deslizamiento inferior (`translateY(100% -> 0)`) | `260ms` | `cubic-bezier(0.32, 0.72, 0, 1)` |
| **Abono Confirmado ✓** | Destello esmeralda breve + `scale` del check (`0.6 -> 1.1 -> 1`) | `300ms` | `spring` |
| **Barra de Progreso** | Crecimiento suave con `scaleX` | `400ms` | `ease-out` |
| **Préstamo `PAGADO` (\$0)** | Pulso verde en el badge `PAGADO` | `450ms` | `ease-in-out` |

### Keyframes Ligeros (`index.css`)

```css
@layer utilities {
  @keyframes slideUp {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes popIn {
    0% { opacity: 0; transform: scale(0.8); }
    70% { transform: scale(1.06); }
    100% { opacity: 1; transform: scale(1); }
  }

  .animate-slide-up {
    animation: slideUp 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  .animate-pop-in {
    animation: popIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
}
```

---

## 6. Configuración de Tailwind (`tailwind.config.js`)

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0B0F14',
        surface: '#121821',
        elevated: '#1A222E',
        subtle: '#243040',
        primary: '#10B981',
        info: '#38BDF8',
        warning: '#F59E0B',
        danger: '#F43F5E',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glow-emerald': '0 0 20px rgba(16, 185, 129, 0.22)',
      },
    },
  },
  plugins: [],
};
```

---

## 7. Checklist de Rendimiento en Capacitor (Android)

* Usar `backdrop-blur-md` únicamente en la barra de navegación fija.
* Evitar `box-shadow` pesados dentro de listas largas; preferir bordes finos (`border border-subtle`).
* Formatear siempre los montos con `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })` para mostrar valores limpios como `$650.000` o `$11.000`.