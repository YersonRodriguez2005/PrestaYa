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
-- ÍNDICES (búsquedas rápidas por usuario, nombre, estado y fecha)
-- =====================================================================
CREATE INDEX idx_clientes_usuario ON clientes(usuario_id);
CREATE INDEX idx_clientes_nombre ON clientes(usuario_id, LOWER(nombre));

CREATE INDEX idx_prestamos_usuario_estado ON prestamos(usuario_id, estado);
CREATE INDEX idx_prestamos_cliente ON prestamos(cliente_id);

CREATE INDEX idx_abonos_prestamo_fecha ON abonos(prestamo_id, fecha_pago);
CREATE INDEX idx_abonos_fecha ON abonos(fecha_pago);

-- =====================================================================
-- VISTA AUXILIAR (simplifica listado, detalle y dashboard)
-- Evita que total_abonado y saldo_pendiente se descuadren al editar/borrar abonos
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
