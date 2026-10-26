-- Nova Space: quitar las relaciones de recordatorios con otras tablas
-- y garantizar que resuelto sea BOOLEAN (TRUE/FALSE).
-- Ejecuta en Supabase > SQL Editor.
-- Revisa primero las constraints actuales si tu esquema difiere del esperado.

BEGIN;

-- Eliminar todas las claves foráneas definidas en public.recordatorios,
-- sin importar el nombre que les haya asignado PostgreSQL.
DO $$
DECLARE
    fk RECORD;
BEGIN
    FOR fk IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.recordatorios'::regclass
          AND contype = 'f'
    LOOP
        EXECUTE format(
            'ALTER TABLE public.recordatorios DROP CONSTRAINT %I',
            fk.conname
        );
    END LOOP;
END $$;

-- Convertir resuelto a BOOLEAN.
-- Los valores textuales comunes se convierten; otros valores no reconocidos
-- quedan en FALSE. Si la columna ya es boolean, este bloque también funciona.
ALTER TABLE public.recordatorios
    ALTER COLUMN resuelto DROP DEFAULT;

ALTER TABLE public.recordatorios
    ALTER COLUMN resuelto TYPE BOOLEAN
    USING (
      CASE
        WHEN resuelto IS NULL THEN FALSE
        WHEN lower(trim(resuelto::text)) IN ('true','t','1','si','sí','yes','y') THEN TRUE
        ELSE FALSE
      END
    );

ALTER TABLE public.recordatorios
    ALTER COLUMN resuelto SET DEFAULT FALSE;

UPDATE public.recordatorios
SET resuelto = FALSE
WHERE resuelto IS NULL;

ALTER TABLE public.recordatorios
    ALTER COLUMN resuelto SET NOT NULL;

-- Quitar columnas que antes almacenaban referencias a otras tablas.
-- Descomenta estas líneas SOLO si quieres eliminarlas físicamente y estás
-- seguro de que no necesitas conservar esos IDs:
-- ALTER TABLE public.recordatorios DROP COLUMN IF EXISTS alumno_id;
-- ALTER TABLE public.recordatorios DROP COLUMN IF EXISTS cargo_id;
-- ALTER TABLE public.recordatorios DROP COLUMN IF EXISTS promocion_id;
-- ALTER TABLE public.recordatorios DROP COLUMN IF EXISTS gasto_id;
-- ALTER TABLE public.recordatorios DROP COLUMN IF EXISTS pago_colaborador_id;

COMMIT;

-- Nota: el bloque elimina las foreign keys, pero conserva las columnas ID
-- como texto/UUID por si deseas guardar referencias informativas sin relación.
