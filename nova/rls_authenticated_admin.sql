-- Nova Space: ejemplo de políticas para que usuarios autenticados lean/escriban.
-- IMPORTANTE: estas políticas dan acceso completo a CUALQUIER usuario autenticado.
-- Úsalo solo si todos los usuarios de Supabase Auth deben ser administradores.
-- Si más adelante habrá maestros/colaboradores con acceso limitado, NO ejecutes esto;
-- usa políticas por rol/usuario en su lugar.
--
-- No incluye vistas (v_cargos_saldos y v_resumen_mensual): sus permisos dependen
-- de las tablas subyacentes y de la configuración de seguridad de la vista.

do $$
declare
  t text;
  tables text[] := array[
    'alumnos','servicios','precios_servicio','promociones','inscripciones',
    'cargos','pagos','aplicaciones_pago','gastos','colaboradores',
    'pagos_colaboradores','ingresos_externos','inscripciones_cobros','recordatorios'
  ];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "authenticated_full_access" on public.%I', t);
    execute format(
      'create policy "authenticated_full_access" on public.%I for all to authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;

-- La tabla Usuarios contiene hashes de contraseñas y NO debe consultarse desde el frontend.
-- No crees una política general para public."Usuarios".
-- La aplicación debe usar Supabase Auth.
