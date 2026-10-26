-- Nova Space: permitir los tipos de recordatorio que necesites.
-- El formulario puede guardar valores como "Pendiente" sin chocar con un CHECK antiguo.
BEGIN;

ALTER TABLE public.recordatorios
    DROP CONSTRAINT IF EXISTS recordatorios_tipo_check;

COMMIT;
