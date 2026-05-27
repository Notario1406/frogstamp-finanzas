-- ============================================================
-- FROGSTAMP FINANZAS — Ejecutar en Supabase SQL Editor
-- ============================================================

CREATE TABLE productos (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  precio INTEGER NOT NULL DEFAULT 0,
  costo INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_only" ON productos FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE ventas (
  id SERIAL PRIMARY KEY,
  producto_id INTEGER REFERENCES productos(id) ON DELETE CASCADE,
  cantidad INTEGER NOT NULL DEFAULT 1,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE ventas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_only" ON ventas FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE gastos_extras (
  id SERIAL PRIMARY KEY,
  concepto TEXT NOT NULL,
  monto INTEGER NOT NULL DEFAULT 0,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE gastos_extras ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_only" ON gastos_extras FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE configuracion (
  id SERIAL PRIMARY KEY,
  clave TEXT UNIQUE NOT NULL,
  valor INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE configuracion ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_only" ON configuracion FOR ALL TO authenticated USING (true) WITH CHECK (true);

INSERT INTO configuracion (clave, valor) VALUES ('gasto_fijo_mensual', 100000) ON CONFLICT (clave) DO NOTHING;
