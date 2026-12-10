-- Datos iniciales para desarrollo local (`supabase db reset`).
-- Los tipos de equipo también deben existir en producción: se insertan aquí y
-- se pueden volver a aplicar sin duplicados.

insert into public.tipos_equipo (nombre, es_componente, es_computadora, orden) values
  ('PC de escritorio', false, true, 10),
  ('Laptop', false, true, 20),
  ('Monitor', true, false, 30),
  ('Teclado', true, false, 40),
  ('Mouse', true, false, 50),
  ('UPS', true, false, 60),
  ('Impresora', false, false, 70),
  ('Escáner', false, false, 80),
  ('Proyector', false, false, 90),
  ('Switch', false, false, 100),
  ('Router', false, false, 110),
  ('Servidor', false, false, 120),
  ('Otro', false, false, 999)
on conflict (nombre) do nothing;

-- Áreas de ejemplo (solo entorno local).
insert into public.areas (nombre, piso_ubicacion, responsable) values
  ('Alcaldía', 'Primer piso', null),
  ('Gerencia Municipal', 'Primer piso', null),
  ('Subgerencia de Sistemas', 'Segundo piso', null)
on conflict do nothing;
