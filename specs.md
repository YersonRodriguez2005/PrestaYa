# Especificaciones Técnicas y Funcionales (`specs.md`)

**Proyecto:** App Móvil Minimalista de Control y Cobro de Préstamos\
**Enfoque:** Sencillez extrema, cero saturación de datos y registro rápido de abonos.\
**Stack Tecnológico:** React + Tailwind CSS + Capacitor (Android APK) | Node.js + Express | PostgreSQL

---

## 1. Descripción General del Proyecto

Aplicación móvil Android (compilada desde React con Capacitor) diseñada para llevar el control de préstamos personales de forma rápida, visual y sin formularios complejos.

El flujo principal se resume en **3 acciones**:

1. **Registrar un cliente** (solo el nombre es obligatorio).
2. **Crear un préstamo** con **interés simple mensual** (monto, % mensual y meses).
3. **Registrar abonos en un toque** (diario, semanal, quincenal, mensual o monto libre) y consultar el avance en un dashboard minimalista de 4 métricas.

---

## 2. Arquitectura del Sistema

```text
[ App Móvil Android (APK) ]
  └── React + Vite + Tailwind CSS
        └── Capacitor (puente nativo Android)
              │
              ▼ (HTTPS / JSON REST API)
[ Backend API ]
  └── Node.js + Express
        └── Autenticación JWT + Validaciones + Transacciones SQL
              │
              ▼ (Pool de conexiones SQL)
[ Base de Datos ]
  └── PostgreSQL (con columnas generadas y vista de resumen)
```

---

## 3. Requerimientos Funcionales (RF)

### 3.1. Autenticación del Prestamista (RF-01)

* Registro e inicio de sesión con correo electrónico y contraseña (`bcrypt`).
* Sesión persistente mediante token JWT almacenado en el dispositivo.

### 3.2. Gestión Minimalista de Clientes (RF-02)

* **Datos básicos:** Para agilizar el uso, únicamente el **Nombre** es obligatorio.
* Campos opcionales: `telefono` y `nota` corta. Se eliminan campos innecesarios como cédula o dirección.
* Opción de desactivar un cliente (`activo = false`) sin perder su historial de préstamos.

### 3.3. Creación de Préstamos con Interés Simple Mensual (RF-03)

El formulario solicita únicamente los datos esenciales:

1. **Cliente** (seleccionar uno existente o crear uno rápido solo con el nombre).
2. **Monto prestado / Capital** (en pesos colombianos `$`).
3. **Porcentaje de interés mensual** (`%`).
4. **Plazo en meses** (entero, ej. `1`, `2`, `3`...).
5. **Frecuencia de pago sugerida** (`DIARIO`, `SEMANAL`, `QUINCENAL`, `MENSUAL`, `LIBRE`).

*Campos opcionales:* `fecha_inicio` (por defecto hoy) y `nota` breve.

### 3.4. Motor de Cálculo Automático (RF-04)

El sistema calcula el interés **simple mensual** (y PostgreSQL lo asegura mediante columnas generadas):

* **Interés Total:**

  $$
  \text{Interés Total} = \text{Monto Prestado} \times \left(\frac{\text{Porcentaje Mensual}}{100}\right) \times \text{Meses}
  $$
* **Total a Pagar:**

  $$
  \text{Total a Pagar} = \text{Monto Prestado} + \text{Interés Total}
  $$
* **Fecha de Finalización:**

  $$
  \text{Fecha Fin} = \text{Fecha Inicio} + \text{Meses}
  $$

#### Ejemplo práctico (COP)

* **Capital:** $\$500.000$ | **Interés:** $15\%$ mensual | **Plazo:** $2$ meses
* **Interés Total:** $500.000 \times 0.15 \times 2 = \$150.000$
* **Total a Pagar (Ingresos al prestamista):** $500.000 + 150.000 = \$650.000$

| Frecuencia | Pagos aprox. | Cuota Sugerida |
| :--- | :--- | :--- |
| `DIARIO` | 60 (30 × 2) | \$10.833 → **\$11.000** (el último pago se ajusta) |
| `SEMANAL` | 8 (4 × 2) | **\$81.250** (o \$82.000) |
| `QUINCENAL` | 4 (2 × 2) | **\$162.500** |
| `MENSUAL` | 2 | **\$325.000** |
| `LIBRE` | Flexible | `NULL` (se digita cada abono) |

### 3.5. Sistema de Abonos Rápidos y Flexibles (RF-05)

* En lugar de pre-generar una tabla rígida de 60 cuotas vacías, cada pago real se guarda en la tabla `abonos`.
* **Botón de Abono Rápido (1 toque):** En el detalle del préstamo (y desde la lista de activos) se precarga la `valor_cuota_sugerida` (ej. `$11.000`), la fecha de hoy y el método `EFECTIVO` (o `TRANSFERENCIA`).
* El usuario puede confirmar ese monto o editarlo para registrar **abonos parciales, dobles o libres**.
* **Cierre automático:** Cada abono se procesa dentro de una transacción SQL. Cuando `SUM(abonos.monto) >= total_a_pagar`, el préstamo cambia automáticamente a estado `PAGADO`.
* Los préstamos tienen solo 2 estados en BD: `ACTIVO` y `PAGADO`. (Si se desea resaltar un préstamo vencido en la UI, basta comparar `fecha_fin < hoy` mientras `estado = 'ACTIVO'`).

### 3.6. Dashboard Minimalista (RF-06)

Para evitar saturar la pantalla principal, el Dashboard muestra **únicamente 4 datos clave**:

1. **Recaudado hoy** (`$`)
2. **Capital prestado** en préstamos activos (`$`)
3. **Saldo por cobrar** en préstamos activos (`$`)
4. **Préstamos activos** (cantidad)

Debajo de las 4 métricas se lista la ruta rápida de préstamos activos con una barra de progreso y un botón directo para **Abonar**.

---

## 4. Requerimientos No Funcionales (RNF)

* **Minimalismo y usabilidad móvil:** Acciones principales en la zona del pulgar (*Thumb-Zone*), tipografía tabular (`tabular-nums`) para montos y diseño *Dark-First* de alto contraste.
* **Precisión monetaria:** Uso de `NUMERIC(14, 2)` en PostgreSQL para evitar errores de redondeo con pesos colombianos.
* **Zona horaria local:** El backend envía explícitamente la fecha local (`America/Bogota`, formato `YYYY-MM-DD`) en las consultas del dashboard para evitar saltos de día por UTC después de las 7:00 p. m.
* **Seguridad:** Contraseñas con `bcrypt`, consultas SQL parametrizadas y rutas protegidas con JWT.

---

## 5. Modelo de Base de Datos (PostgreSQL)

```sql
-- =====================================================================
-- 1. USUARIOS (Cuenta del prestamista para login en la app)
-- =====================================================================
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================================
-- 2. CLIENTES (Persona a la que se le presta el dinero)
-- Solo el nombre es obligatorio para agilizar el registro.
-- =====================================================================
CREATE TABLE clientes (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nombre VARCHAR(120) NOT NULL,
    telefono VARCHAR(25),
    nota VARCHAR(150),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================================
-- 3. PRÉSTAMOS (Interés simple mensual)
-- Ejemplo: 500.000 al 15% mensual por 2 meses
--   interes_total = 500.000 * (15 / 100) * 2 = 150.000
--   total_a_pagar = 500.000 + 150.000        = 650.000
-- =====================================================================
CREATE TABLE prestamos (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    cliente_id INT NOT NULL REFERENCES clientes(id) ON DELETE RESTRICT,
    monto_prestado NUMERIC(14, 2) NOT NULL CHECK (monto_prestado > 0),
    porcentaje_mensual NUMERIC(5, 2) NOT NULL CHECK (porcentaje_mensual >= 0),
    meses_plazo INT NOT NULL CHECK (meses_plazo > 0),

    -- Columnas generadas: PostgreSQL asegura que el cálculo nunca falle
    interes_total NUMERIC(14, 2) GENERATED ALWAYS AS (
        ROUND(monto_prestado * (porcentaje_mensual / 100.0) * meses_plazo, 2)
    ) STORED,
    total_a_pagar NUMERIC(14, 2) GENERATED ALWAYS AS (
        ROUND(monto_prestado + (monto_prestado * (porcentaje_mensual / 100.0) * meses_plazo), 2)
    ) STORED,

    -- Modalidad sugerida para el botón de abono rápido
    frecuencia_pago VARCHAR(15) NOT NULL DEFAULT 'DIARIO'
        CHECK (frecuencia_pago IN ('DIARIO', 'SEMANAL', 'QUINCENAL', 'MENSUAL', 'LIBRE')),
    valor_cuota_sugerida NUMERIC(14, 2)
        CHECK (valor_cuota_sugerida IS NULL OR valor_cuota_sugerida > 0),

    fecha_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
    fecha_fin DATE NOT NULL,
    estado VARCHAR(15) NOT NULL DEFAULT 'ACTIVO'
        CHECK (estado IN ('ACTIVO', 'PAGADO')),
    nota VARCHAR(200),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (fecha_fin >= fecha_inicio)
);

-- =====================================================================
-- 4. ABONOS (Cada pago real: diario, semanal, parcial o libre)
-- =====================================================================
CREATE TABLE abonos (
    id SERIAL PRIMARY KEY,
    prestamo_id INT NOT NULL REFERENCES prestamos(id) ON DELETE CASCADE,
    monto NUMERIC(14, 2) NOT NULL CHECK (monto > 0),
    fecha_pago DATE NOT NULL DEFAULT CURRENT_DATE,
    metodo_pago VARCHAR(15) NOT NULL DEFAULT 'EFECTIVO'
        CHECK (metodo_pago IN ('EFECTIVO', 'TRANSFERENCIA')),
    nota VARCHAR(150),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================================
-- ÍNDICES
-- =====================================================================
CREATE INDEX idx_clientes_usuario ON clientes(usuario_id);
CREATE INDEX idx_clientes_nombre ON clientes(usuario_id, LOWER(nombre));

CREATE INDEX idx_prestamos_usuario_estado ON prestamos(usuario_id, estado);
CREATE INDEX idx_prestamos_cliente ON prestamos(cliente_id);

CREATE INDEX idx_abonos_prestamo_fecha ON abonos(prestamo_id, fecha_pago);
CREATE INDEX idx_abonos_fecha ON abonos(fecha_pago);

-- =====================================================================
-- VISTA AUXILIAR (simplifica listado, detalle y dashboard)
-- =====================================================================
CREATE VIEW v_prestamos_resumen AS
SELECT
    p.id,
    p.usuario_id,
    p.cliente_id,
    c.nombre AS cliente_nombre,
    c.telefono AS cliente_telefono,
    p.monto_prestado,
    p.porcentaje_mensual,
    p.meses_plazo,
    p.interes_total,
    p.total_a_pagar,
    p.frecuencia_pago,
    p.valor_cuota_sugerida,
    p.fecha_inicio,
    p.fecha_fin,
    p.estado,
    COALESCE(SUM(a.monto), 0)::NUMERIC(14, 2) AS total_abonado,
    GREATEST(p.total_a_pagar - COALESCE(SUM(a.monto), 0), 0)::NUMERIC(14, 2) AS saldo_pendiente,
    COUNT(a.id)::INT AS cantidad_abonos
FROM prestamos p
JOIN clientes c ON c.id = p.cliente_id
LEFT JOIN abonos a ON a.prestamo_id = p.id
GROUP BY p.id, c.id;
```

### Consulta del Dashboard Minimalista

```sql
SELECT
    (SELECT COALESCE(SUM(a.monto), 0)
     FROM abonos a
     JOIN prestamos p ON p.id = a.prestamo_id
     WHERE p.usuario_id = $1
       AND a.fecha_pago = $2) AS recaudado_hoy,
    COALESCE(SUM(monto_prestado) FILTER (WHERE estado = 'ACTIVO'), 0) AS capital_prestado,
    COALESCE(SUM(saldo_pendiente) FILTER (WHERE estado = 'ACTIVO'), 0) AS saldo_por_cobrar,
    COUNT(*) FILTER (WHERE estado = 'ACTIVO')::INT AS prestamos_activos
FROM v_prestamos_resumen
WHERE usuario_id = $1;
```

---

## 6. Endpoints de la API REST (Node.js + Express)

### Autenticación

* `POST /api/auth/register` — Registrar cuenta del prestamista.
* `POST /api/auth/login` — Iniciar sesión y obtener JWT.

### Clientes

* `GET /api/clientes` — Listar clientes (soporta búsqueda `?q=nombre`).
* `POST /api/clientes` — Crear cliente (solo `nombre` es obligatorio).
* `PUT /api/clientes/:id` — Editar `nombre`, `telefono`, `nota` o `activo`.

### Préstamos

* `GET /api/prestamos` — Listar préstamos usando `v_prestamos_resumen` (filtro `?estado=ACTIVO|PAGADO`).
* `GET /api/prestamos/:id` — Obtener resumen del préstamo + historial de `abonos`.
* `POST /api/prestamos` — Crear préstamo con interés simple mensual. Si se envía `cliente_nombre`, crea el cliente automáticamente.
* `DELETE /api/prestamos/:id` — Eliminar préstamo y sus abonos (con confirmación en la UI).

### Abonos y Dashboard

* `POST /api/prestamos/:id/abonos` — Registrar un abono (`monto`, `fecha_pago`, `metodo_pago`, `nota`). En transacción SQL, si `total_abonado >= total_a_pagar`, actualiza `estado = 'PAGADO'`.
* `DELETE /api/abonos/:id` — Eliminar un abono erróneo y recalcular el estado (`ACTIVO` si vuelve a haber saldo pendiente).
* `GET /api/dashboard/resumen` — Devuelve los 4 indicadores minimalistas del día.

---

## 7. Estructura de Carpetas Sugerida

```text
app-prestamos/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middlewares/auth.js
│   │   ├── routes/
│   │   └── app.js
│   ├── .env
│   └── package.json
└── mobile/
    ├── android/              # Generado por Capacitor
    ├── src/
    │   ├── api/              # Cliente Axios
    │   ├── components/       # Modales de abono rápido y tarjetas
    │   ├── pages/            # Login, Dashboard, NuevoPréstamo, DetallePréstamo, Clientes
    │   ├── App.jsx
    │   └── main.jsx
    ├── capacitor.config.json
    ├── tailwind.config.js
    └── package.json
```

---

## 8. Pasos para Compilar el APK con Capacitor

1. Construir el frontend React:

   ```bash
   cd mobile
   npm run build
   ```
2. Sincronizar con Android:

   ```bash
   npx cap add android   # Solo la primera vez
   npx cap sync android
   ```
3. Abrir en Android Studio:

   ```bash
   npx cap open android
   ```
4. En Android Studio: ir a **Build → Build Bundle(s) / APK(s) → Build APK(s)**.