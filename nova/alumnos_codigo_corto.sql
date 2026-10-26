-- Nova Space: código visible de alumno de exactamente 6 dígitos.
-- Guarda el código como INTEGER (1, 2, 3...) y la interfaz lo muestra como
-- texto con ceros a la izquierda: 000001, 000002, 000003...
-- Conserva alumnos.id (UUID) y todas las claves foráneas existentes.
-- Ejecutar en Supabase > SQL Editor.

BEGIN;

CREATE SEQUENCE IF NOT EXISTS public.alumnos_codigo_alumno_seq
  AS INTEGER MINVALUE 1 MAXVALUE 999999 START WITH 1 NO CYCLE;

ALTER SEQUENCE public.alumnos_codigo_alumno_seq
  MAXVALUE 999999 NO CYCLE;

ALTER TABLE public.alumnos
  ADD COLUMN IF NOT EXISTS codigo_alumno INTEGER;

DO $$
DECLARE
  max_codigo INTEGER;
BEGIN
  SELECT MAX(codigo_alumno)
    INTO max_codigo
  FROM public.alumnos
  WHERE codigo_alumno IS NOT NULL;

  IF max_codigo > 999999 OR max_codigo < 1 THEN
    RAISE EXCEPTION 'Hay un codigo_alumno fuera del rango 1-999999. Corrige esos valores antes de continuar.';
  END IF;

  IF EXISTS (
    SELECT codigo_alumno
    FROM public.alumnos
    WHERE codigo_alumno IS NOT NULL
    GROUP BY codigo_alumno
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Hay códigos de alumno duplicados. Corrige los duplicados antes de continuar.';
  END IF;

  -- Si ya hay códigos, continúa después del mayor; si no, la próxima llamada será 1.
  PERFORM setval(
    'public.alumnos_codigo_alumno_seq'::regclass,
    GREATEST(COALESCE(max_codigo, 1), 1),
    max_codigo IS NOT NULL
  );
END $$;

ALTER TABLE public.alumnos
  ALTER COLUMN codigo_alumno
  SET DEFAULT nextval('public.alumnos_codigo_alumno_seq'::regclass);

-- Asigna códigos consecutivos a alumnos existentes que aún no tengan código.
UPDATE public.alumnos
SET codigo_alumno = nextval('public.alumnos_codigo_alumno_seq'::regclass)
WHERE codigo_alumno IS NULL;

-- Sincroniza la secuencia para que el siguiente alumno reciba MAX(código) + 1.
SELECT setval(
  'public.alumnos_codigo_alumno_seq'::regclass,
  GREATEST(COALESCE((SELECT MAX(codigo_alumno) FROM public.alumnos), 1), 1),
  EXISTS (SELECT 1 FROM public.alumnos)
);

ALTER TABLE public.alumnos
  ALTER COLUMN codigo_alumno SET NOT NULL;

ALTER SEQUENCE public.alumnos_codigo_alumno_seq
  OWNED BY public.alumnos.codigo_alumno;

CREATE UNIQUE INDEX IF NOT EXISTS alumnos_codigo_alumno_uidx
  ON public.alumnos (codigo_alumno);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.alumnos'::regclass
      AND conname = 'alumnos_codigo_alumno_range_check'
  ) THEN
    ALTER TABLE public.alumnos
      ADD CONSTRAINT alumnos_codigo_alumno_range_check
      CHECK (codigo_alumno BETWEEN 1 AND 999999);
  END IF;
END $$;

COMMIT;

-- Nota: PostgreSQL almacena el código como número; Nova Space lo presenta
-- con seis dígitos rellenando ceros a la izquierda. El primer código es 000001.
