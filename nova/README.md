# Nova Space — frontend inicial

## Archivos
- `index.html`: inicio de sesión y panel.
- `styles.css`: diseño adaptable a escritorio y móvil.
- `app.js`: inicio de sesión con Supabase Auth y lectura/alta de registros.
- `setup.sql`: notas de configuración inicial.

## Configuración
1. La URL del proyecto y la clave publicable ya están configuradas en `app.js`. Si rotas la clave publicable, actualízala allí.
2. No coloques nunca una `service_role` key ni una `sb_secret_...` key en el navegador. La clave secreta compartida anteriormente no se ha incluido en estos archivos; rótala antes de producción.
3. En Supabase → Authentication → Users, crea usuarios de autenticación con correo y contraseña. Este starter utiliza Supabase Auth, NO la tabla personalizada `public."Usuarios"`.
4. Configura RLS y políticas para usuarios autenticados en cada tabla. Sin políticas adecuadas, las consultas pueden ser rechazadas; no desactives RLS para evitar el error.
5. Sirve la carpeta mediante un servidor local (por ejemplo VS Code Live Server) o un hosting HTTPS. No es necesario compilar.

## Limitaciones de este primer prototipo
- Permite iniciar/cerrar sesión, consultar filas y crear registros en tablas seleccionadas.
- El selector de tablas está limitado a las tablas listadas en `TABLES` dentro de `app.js`.
- Hay esquemas de respaldo para las tablas principales, por lo que los formularios pueden mostrarse aunque una tabla no tenga filas visibles. Si RLS bloquea SELECT, los datos seguirán sin aparecer hasta corregir la política de lectura.
- No implementa edición ni eliminación.
- No calcula automáticamente el recargo por atraso, no genera mensualidades y no sustituye una política de permisos.
- No uses este prototipo con datos reales hasta configurar y probar RLS.

## Usuarios Admin y Kitzia
Los registros en `public."Usuarios"` guardan hashes de contraseñas y no son compatibles directamente con Supabase Auth. Para acceso seguro, crea usuarios en Authentication. No reutilices `Admin` como contraseña definitiva.


## Columnas sensibles y hashes
La interfaz oculta columnas con nombres relacionados con contraseñas, hashes, tokens, secretos y credenciales. También intenta detectar formatos bcrypt y cadenas hexadecimales de longitud típica de digest. Esto es solo una mejora visual del frontend: no sustituye RLS ni permisos en la base de datos; los secretos nunca deben exponerse a usuarios del navegador.


## Fecha de baja en alumnos
`fecha_baja` debe permanecer como columna `date` nullable; no guardes el texto `NA` en una columna de fecha. Déjala en `NULL` cuando el alumno siga activo o no tenga fecha de baja. La interfaz muestra `N/A` cuando un valor es nulo y el campo de fecha de baja es opcional al crear un alumno.

## Diagnóstico de filas no visibles
Si el Table Editor muestra registros pero la web recibe 0 filas sin error, lo más probable es que falte una política RLS `SELECT` que permita leer al usuario autenticado. La aplicación no puede saltarse RLS y no debe usar una clave secreta para evitarla. Consulta `rls_authenticated_admin.sql` y revisa si es apropiado para tu modelo de acceso antes de ejecutarlo.


## Restricción tipo de recordatorios
El archivo `fix_recordatorios_tipo_check.sql` actualiza el CHECK de `recordatorios.tipo` y la interfaz usa un desplegable con los mismos valores. Ajusta ambos si decides cambiar el catálogo de tipos.


## Estructura actual de recordatorios
El esquema de respaldo de la interfaz usa únicamente `tipo`, `titulo`, `mensaje`, `fecha_evento` y `resuelto`. No incluye `alumno_id`, `cargo_id`, `promocion_id`, `pago_colaborador_id` ni `gasto_id`. El campo `tipo` se presenta como desplegable.


## Código corto de alumnos
Ejecuta `alumnos_codigo_corto.sql` en Supabase SQL Editor. Añade `codigo_alumno`, un entero único autogenerado de 1 a 999,999. Los UUID internos y las relaciones existentes no cambian. La interfaz muestra `Código alumno` en vez del UUID, y el código se asigna automáticamente al crear alumnos; no se edita manualmente.


## Código de alumno de 6 dígitos y pagos
1. Ejecuta `alumnos_codigo_corto.sql` en Supabase SQL Editor antes de actualizar la web.
2. La base de datos guarda `codigo_alumno` como entero de 1 a 999999; la interfaz lo muestra con seis dígitos y ceros a la izquierda (`000001`, `000002`, etc.).
3. Los pagos solicitan el código de 6 dígitos, buscan el alumno y muestran su nombre automáticamente. Al guardar, el frontend envía el UUID interno en `pagos.alumno_id`; no se cambia ninguna clave foránea.
4. Los códigos son identificadores visibles, no contraseñas ni datos de seguridad.


## Corrección de forma de pago
La base de datos restringe `pagos.forma_pago` a los valores exactos `efectivo`, `transferencia`, `tarjeta` y `otro`. El formulario ahora muestra un desplegable con etiquetas amigables y guarda los valores en minúsculas que espera PostgreSQL. La tabla de alumnos también prioriza `codigo_alumno` como primera columna visible.
