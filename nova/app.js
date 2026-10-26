/*
 * Nova Space — frontend starter
 * Configura SUPABASE_URL y SUPABASE_ANON_KEY con los datos de tu proyecto.
 * Usa Supabase Auth para iniciar sesión. La tabla personalizada public."Usuarios"
 * NO se usa como autenticación porque validar contraseñas desde el navegador no es seguro.
 */
const SUPABASE_URL = "https://ulwmawvzgmizjtkmqjcm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_mIl23n7Vf3rfPxNOoo-d3Q_W8F0Dulv";

const TABLES = [
  "alumnos", "servicios", "precios_servicio", "promociones", "inscripciones",
  "cargos", "pagos", "aplicaciones_pago", "gastos", "colaboradores",
  "pagos_colaboradores", "ingresos_externos", "inscripciones_cobros", "recordatorios"
];
const DISPLAY_LIMIT = 100;
const RECORDATORIO_TIPOS = ["Pendiente", "Pago", "Alumno", "Gasto", "Promoción", "General", "Personal"];
const FORMA_PAGO_OPTIONS = [ ["efectivo", "Efectivo"], ["transferencia", "Transferencia"], ["tarjeta", "Tarjeta"], ["otro", "Otro"] ];

// Esquemas de respaldo: permiten mostrar columnas y crear registros aunque la tabla
// esté vacía o una política RLS impida que SELECT devuelva filas.
const TABLE_SCHEMAS = {
  alumnos: [
    ["codigo_alumno","number"],["nombre_completo","text"],["foto_url","text"],["fecha_nacimiento","date"],
    ["nombre_tutor","text"],["telefono_tutor","text"],["telefono_alternativo","text"],
    ["correo_electronico","email"],["fecha_ingreso","date"],["estado","text"],
    ["fecha_baja","date"],["observaciones","textarea"]
  ],
  servicios: [["nombre","text"],["descripcion","textarea"],["activo","boolean"]],
  precios_servicio: [
    ["servicio_id","text"],["concepto","text"],["precio","number"],
    ["periodicidad","text"],["clases_incluidas","number"],["vigente_desde","date"],
    ["vigente_hasta","date"],["activo","boolean"]
  ],
  promociones: [
    ["nombre","text"],["servicio_id","text"],["precio_normal","number"],
    ["precio_promocional","number"],["fecha_inicio","date"],["fecha_cierre","date"],
    ["numero_clases","number"],["condiciones","textarea"],["activa","boolean"]
  ],
  inscripciones: [
    ["alumno_id","text"],["servicio_id","text"],["precio_servicio_id","text"],
    ["promocion_id","text"],["colaborador_id","text"],["horario","text"],
    ["dias_clase","text"],["nivel","text"],["precio_acordado","number"],
    ["fecha_inicio","date"],["fecha_fin","date"],["estado","text"],
    ["promocion_inicio","date"],["promocion_fin","date"],["observaciones","textarea"]
  ],
  cargos: [
    ["alumno_id","text"],["inscripcion_id","text"],["servicio_id","text"],
    ["promocion_id","text"],["concepto","text"],["periodo","date"],
    ["fecha_emision","date"],["fecha_limite","date"],["subtotal","number"],
    ["recargo","number"],["descuento","number"],["estado","text"],["observaciones","textarea"]
  ],
  pagos: [
    ["alumno_id","text"],["fecha_pago","datetime-local"],["cantidad_recibida","number"],
    ["forma_pago","text"],["comision_porcentaje","number"],["referencia","text"],["observaciones","textarea"]
  ],
  aplicaciones_pago: [["pago_id","text"],["cargo_id","text"],["cantidad_aplicada","number"]],
  gastos: [
    ["concepto","text"],["categoria","text"],["cantidad","number"],["fecha","date"],
    ["forma_pago","text"],["tipo","text"],["proveedor_persona","text"],
    ["es_recurrente","boolean"],["dia_vencimiento","number"],["pagado","boolean"],
    ["fecha_pago","date"],["colaborador_pago_id","text"],["observaciones","textarea"]
  ],
  colaboradores: [
    ["nombre_completo","text"],["telefono","text"],["correo_electronico","email"],
    ["servicios_que_realiza","text"],["activo","boolean"],["observaciones","textarea"]
  ],
  pagos_colaboradores: [
    ["colaborador_id","text"],["servicio_id","text"],["periodo_inicio","date"],
    ["periodo_fin","date"],["cantidad","number"],["fecha_pago","date"],
    ["forma_pago","text"],["estado","text"],["gasto_id","text"],["observaciones","textarea"]
  ],
  ingresos_externos: [
    ["concepto","text"],["persona_negocio","text"],["cantidad","number"],
    ["fecha_cobro","date"],["periodo","date"],["forma_pago","text"],["observaciones","textarea"]
  ],
  inscripciones_cobros: [
    ["alumno_id","text"],["inscripcion_id","text"],["servicio_id","text"],
    ["promocion_id","text"],["concepto","text"],["cantidad","number"],
    ["libro_cantidad","number"],["fecha","date"],["pago_id","text"],["observaciones","textarea"]
  ],
  recordatorios: [
    ["tipo","text"],["titulo","text"],["mensaje","textarea"],
    ["fecha_evento","date"],["resuelto","boolean"]
  ]
};
let supabaseClient = null;
let currentTable = "alumnos";
let currentColumns = [];
let toastTimer;

const $ = (id) => document.getElementById(id);
const formatAlumnoCode = (value) => value === null || value === undefined || value === "" ? "" : String(value).padStart(6, "0");

async function findAlumnoByCodigo(rawCode) {
  const code = String(rawCode || "").trim();
  if (!/^\d{6}$/.test(code)) {
    return { data: null, error: { message: "Escribe el código de alumno de 6 dígitos (por ejemplo, 000001)." } };
  }
  const { data, error } = await supabaseClient
    .from("alumnos")
    .select("id,codigo_alumno,nombre_completo")
    .eq("codigo_alumno", Number(code))
    .maybeSingle();
  if (error) return { data: null, error };
  if (!data) return { data: null, error: { message: "No se encontró un alumno con ese código." } };
  return { data, error: null };
}

function appendAlumnoCodeLookup(container, prefix, initialCode = "", initialName = "") {
  const codeWrap = document.createElement("div");
  const codeLabel = document.createElement("label");
  const codeId = `${prefix}-codigo-alumno`;
  codeLabel.htmlFor = codeId;
  codeLabel.textContent = "ID de alumno (6 dígitos)";
  const codeInput = document.createElement("input");
  codeInput.type = "text";
  codeInput.id = codeId;
  codeInput.name = "codigo_alumno_input";
  codeInput.inputMode = "numeric";
  codeInput.autocomplete = "off";
  codeInput.maxLength = 6;
  codeInput.pattern = "[0-9]{6}";
  codeInput.placeholder = "000001";
  codeInput.required = true;
  codeInput.value = initialCode ? formatAlumnoCode(initialCode) : "";
  codeWrap.append(codeLabel, codeInput);

  const nameWrap = document.createElement("div");
  const nameLabel = document.createElement("label");
  const nameId = `${prefix}-nombre-alumno`;
  nameLabel.htmlFor = nameId;
  nameLabel.textContent = "Nombre del alumno";
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.id = nameId;
  nameInput.value = initialName || "";
  nameInput.placeholder = "Se completa al ingresar el ID";
  nameInput.readOnly = true;
  nameInput.tabIndex = -1;
  nameWrap.append(nameLabel, nameInput);

  const status = document.createElement("small");
  status.className = "muted";
  status.style.gridColumn = "1 / -1";
  status.textContent = initialName ? "Alumno encontrado" : "Escribe los 6 dígitos para buscar al alumno.";
  container.append(codeWrap, nameWrap, status);

  let requestToken = 0;
  const lookup = async () => {
    const raw = codeInput.value.trim();
    nameInput.value = "";
    const token = ++requestToken;
    if (!raw) { status.textContent = "Escribe los 6 dígitos para buscar al alumno."; return; }
    if (!/^\d{6}$/.test(raw)) { status.textContent = "El código debe tener exactamente 6 dígitos."; return; }
    status.textContent = "Buscando alumno…";
    const result = await findAlumnoByCodigo(raw);
    if (token !== requestToken) return;
    if (result.error) {
      status.textContent = result.error.message || friendlyError(result.error);
      return;
    }
    nameInput.value = result.data.nombre_completo || "(Alumno sin nombre)";
    status.textContent = `Alumno encontrado: ${formatAlumnoCode(result.data.codigo_alumno)}`;
  };
  codeInput.addEventListener("input", () => {
    codeInput.value = codeInput.value.replace(/\D/g, "").slice(0, 6);
    if (codeInput.value.length === 6) lookup();
    else { requestToken++; nameInput.value = ""; status.textContent = "Escribe los 6 dígitos para buscar al alumno."; }
  });
  codeInput.addEventListener("blur", lookup);
  return { codeInput, nameInput, status, lookup };
}
const loginView = $("loginView");
const appView = $("appView");

function configured() {
  return !SUPABASE_URL.includes("TU-PROYECTO") &&
    !SUPABASE_ANON_KEY.includes("TU_CLAVE") &&
    window.supabase?.createClient;
}
function showMessage(element, message, isError = true) {
  element.textContent = message;
  element.style.color = isError ? "var(--danger)" : "#16804a";
}
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
}
function friendlyError(error) {
  const msg = error?.message || "Ocurrió un error inesperado.";
  if (/row-level security|permission denied|not allowed/i.test(msg)) {
    return "Supabase rechazó la operación por permisos/RLS. Configura las políticas para el usuario autenticado.";
  }
  if (/invalid login credentials/i.test(msg)) {
    return "Correo o contraseña incorrectos. Verifica también que el usuario exista en Supabase Auth.";
  }
  return msg;
}
function setLoggedIn(user) {
  loginView.classList.add("hidden");
  appView.classList.remove("hidden");
  $("userEmail").textContent = user.email || user.id;
  $("userAvatar").textContent = (user.email || "N").slice(0, 1).toUpperCase();
  $("loginMessage").textContent = "";
}
function setLoggedOut() {
  appView.classList.add("hidden");
  loginView.classList.remove("hidden");
}
async function boot() {
  if (!configured()) {
    showMessage($("loginMessage"), "Primero configura SUPABASE_URL y SUPABASE_ANON_KEY en app.js.");
    $("loginButton").disabled = true;
    return;
  }
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session?.user) {
    setLoggedIn(session.user);
    await loadTableOptions();
  }
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    if (!session?.user) setLoggedOut();
  });
}
$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient) return;
  const button = $("loginButton");
  button.disabled = true;
  button.textContent = "Validando…";
  showMessage($("loginMessage"), "");
  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email: $("email").value.trim(),
    password: $("password").value
  });
  button.disabled = false;
  button.textContent = "Iniciar sesión";
  if (error) {
    showMessage($("loginMessage"), friendlyError(error));
    return;
  }
  setLoggedIn(data.user);
  await loadTableOptions();
});
$("togglePassword").addEventListener("click", () => {
  const input = $("password");
  const isPassword = input.type === "password";
  input.type = isPassword ? "text" : "password";
  $("togglePassword").textContent = isPassword ? "Ocultar" : "Mostrar";
});
$("logoutButton").addEventListener("click", async () => {
  if (supabaseClient) await supabaseClient.auth.signOut();
  setLoggedOut();
});
document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b === button));
  const isRecords = button.dataset.page === "records";
  $("overviewPage").classList.toggle("hidden", isRecords);
  $("recordsPage").classList.toggle("hidden", !isRecords);
  $("pageTitle").textContent = isRecords ? "Registros" : "Resumen";
  if (isRecords) loadRecords();
}));
async function loadTableOptions() {
  const select = $("tableSelect");
  select.innerHTML = "";
  TABLES.forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    select.appendChild(option);
  });
  $("tableCount").textContent = TABLES.length;
  $("overviewTable").textContent = currentTable;
  select.value = currentTable;
  await loadRecords();
}
$("tableSelect").addEventListener("change", async () => {
  currentTable = $("tableSelect").value;
  $("overviewTable").textContent = currentTable;
  await loadRecords();
});
$("refreshButton").addEventListener("click", loadRecords);
async function loadRecords() {
  if (!supabaseClient || !currentTable) return;
  $("recordsHeading").textContent = currentTable;
  $("recordsSubheading").textContent = `Primeros ${DISPLAY_LIMIT} registros`;
  $("recordsBody").innerHTML = `<tr><td>Cargando…</td></tr>`;
  $("recordsHead").innerHTML = "";
  $("emptyState").classList.add("hidden");
  const { data, error } = await supabaseClient.from(currentTable).select("*").limit(DISPLAY_LIMIT);
  if (error) {
    $("recordsBody").innerHTML = "";
    $("emptyState").classList.remove("hidden");
    $("emptyState").textContent = friendlyError(error);
    $("recordCount").textContent = "Error";
    $("tableHelp").textContent = "No se pudieron leer los datos. Revisa que la tabla esté expuesta y las políticas RLS permitan SELECT.";
    currentColumns = [];
    return;
  }
  const rows = data || [];
  currentColumns = rows.length ? Object.keys(rows[0]) : (TABLE_SCHEMAS[currentTable] || []).map(([name]) => name);
  renderTable(rows, currentColumns);
  $("recordCount").textContent = `${rows.length} registro${rows.length === 1 ? "" : "s"}`;
  $("tableHelp").textContent = rows.length
    ? "Datos cargados. Puedes agregar registros con el botón Nuevo registro."
    : "La tabla no tiene registros visibles o está vacía. Puedes intentar crear uno.";
}
function isHashColumn(column, rows) {
  // Oculta columnas que suelen contener credenciales o hashes, por nombre o por formato.
  const sensitiveName = /(^|_)(password|passwd|contrase(?:n|ñ)a|hash|token|secret|api_key|apikey|access_token|refresh_token|encrypted|credential|credentials)(_|$)/i;
  if (sensitiveName.test(column)) return true;
  if (!rows.length) return false;
  const sampleValues = rows.slice(0, 20).map(row => row[column]).filter(value => typeof value === "string" && value.length > 0);
  if (!sampleValues.length) return false;
  // Detecta hashes bcrypt ($2a$, $2b$, $2y$) y cadenas hex largas típicas de hashes.
  const bcryptLike = sampleValues.some(value => /^\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{40,}$/.test(value));
  const hexDigestLike = sampleValues.some(value => /^(?:[a-f0-9]{32}|[a-f0-9]{40}|[a-f0-9]{64}|[a-f0-9]{96}|[a-f0-9]{128})$/i.test(value));
  return bcryptLike || hexDigestLike;
}

function renderTable(rows, columns) {
  const head = $("recordsHead");
  const body = $("recordsBody");
  head.innerHTML = "";
  body.innerHTML = "";
  const hiddenColumns = new Set(columns.filter(column => isHashColumn(column, rows)));
  // En alumnos, mostrar el código corto y no el UUID interno.
  columns = columns.filter(column => !hiddenColumns.has(column) &&
    !(currentTable === "alumnos" && column === "id"));
  if (currentTable === "alumnos" && columns.includes("codigo_alumno")) {
    columns = ["codigo_alumno", ...columns.filter(column => column !== "codigo_alumno")];
  }
  if (!columns.length) {
    $("emptyState").classList.remove("hidden");
    $("emptyState").textContent = "No hay filas visibles ni un esquema configurado para esta tabla.";
    return;
  }
  const tr = document.createElement("tr");
  columns.forEach(col => {
    const th = document.createElement("th");
    th.textContent = currentTable === "alumnos" && col === "codigo_alumno" ? "Código alumno" : col;
    tr.appendChild(th);
  });
  head.appendChild(tr);
  if (!rows.length) {
    $("emptyState").classList.remove("hidden");
    $("emptyState").textContent = "Supabase devolvió 0 filas. Si ves registros en Table Editor, revisa la política RLS de SELECT para el usuario autenticado; sin esa política, la API puede devolver una lista vacía sin error.";
    return;
  }
  if (hiddenColumns.size) {
    $("tableHelp").textContent = `Se ocultaron ${hiddenColumns.size} columna(s) sensible(s) o con formato de hash.`;
  }
  rows.forEach(row => {
    const tr = document.createElement("tr");
    columns.forEach(col => {
      const td = document.createElement("td");
      const value = row[col];
      td.textContent = currentTable === "alumnos" && col === "codigo_alumno"
        ? formatAlumnoCode(value)
        : value === null || value === undefined || value === "" ? "N/A" : typeof value === "object" ? JSON.stringify(value) : String(value);
      td.title = td.textContent;
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });
}
$("newRecordButton").addEventListener("click", async () => {
  if (!currentColumns.length) {
    toast("Primero debe existir al menos un registro para detectar las columnas de esta tabla vacía. Usa el SQL Editor para insertar el primer registro o configura el esquema de columnas.");
    return;
  }
  $("dialogTableName").textContent = `Tabla: ${currentTable}`;
  const fields = $("recordFields");
  fields.innerHTML = "";
  currentColumns.forEach(column => {
    if (currentTable === "pagos" && column === "alumno_id") {
      appendAlumnoCodeLookup(fields, "field");
      return;
    }
    if (column === "id" || column === "codigo_alumno" || column === "created_at" || column === "updated_at" ||
        column === "comision" || column === "neto_recibido" || column === "porcentaje_descuento") return;
    const wrapper = document.createElement("div");
    const schemaType = (TABLE_SCHEMAS[currentTable] || []).find(([name]) => name === column)?.[1];
    wrapper.className = schemaType === "textarea" || /observaciones|descripcion|condiciones|mensaje/i.test(column) ? "wide" : "";
    const label = document.createElement("label");
    label.textContent = column === "fecha_baja" ? "Fecha de baja (opcional)" : column;
    label.htmlFor = `field-${column}`;
    let input;
    if (column === "forma_pago") {
      input = document.createElement("select");
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Selecciona una forma de pago";
      input.appendChild(placeholder);
      FORMA_PAGO_OPTIONS.forEach(([value, labelText]) => {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = labelText;
        input.appendChild(opt);
      });
      if (currentTable === "pagos") input.required = true;
    } else if (currentTable === "recordatorios" && column === "tipo") {
      input = document.createElement("select");
      RECORDATORIO_TIPOS.forEach(value => {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = value;
        input.appendChild(opt);
      });
      input.value = "Pendiente";
    } else if (schemaType === "boolean" || /^(activo|activa|pagado|es_recurrente|resuelto)$/i.test(column)) {
      input = document.createElement("select");
      [["true","Sí"],["false","No"]].forEach(([value,labelText]) => {
        const opt = document.createElement("option"); opt.value=value; opt.textContent=labelText; input.appendChild(opt);
      });
    } else if (schemaType === "textarea" || /observaciones|descripcion|condiciones|mensaje/i.test(column)) {
      input = document.createElement("textarea");
    } else {
      input = document.createElement("input");
      if (schemaType === "datetime-local") input.type = "datetime-local";
      else if (schemaType) input.type = schemaType;
      else if (/fecha|periodo/i.test(column)) input.type = "date";
      else if (/cantidad|precio|recargo|descuento|edad|clases|porcentaje/i.test(column)) input.type = "number";
      else if (/correo/i.test(column)) input.type = "email";
      else input.type = "text";
    }
    input.id = `field-${column}`;
    input.name = column;
    if (["nombre_completo","nombre","concepto","categoria","precio","precio_acordado","cantidad","fecha_limite"].includes(column)) input.required = true;
    wrapper.append(label, input);
    fields.appendChild(wrapper);
  });
  $("recordMessage").textContent = "";
  $("recordDialog").showModal();
});
function closeDialog() { $("recordDialog").close(); }
$("closeDialog").addEventListener("click", closeDialog);
$("cancelRecord").addEventListener("click", closeDialog);
$("recordForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("saveRecordButton");
  const payload = {};
  const formData = new FormData(event.currentTarget);
  formData.forEach((value, key) => {
    if (key === "codigo_alumno_input" || value === "") return;
    const input = event.currentTarget.elements.namedItem(key);
    if (input.type === "number") payload[key] = Number(value);
    else if (input.tagName === "SELECT" && (value === "true" || value === "false")) payload[key] = value === "true";
    else payload[key] = value;
  });
  button.disabled = true;
  showMessage($("recordMessage"), "Guardando…", false);
  if (currentTable === "pagos") {
    const code = formData.get("codigo_alumno_input");
    const alumno = await findAlumnoByCodigo(code);
    if (alumno.error) {
      button.disabled = false;
      showMessage($("recordMessage"), alumno.error.message || friendlyError(alumno.error));
      return;
    }
    payload.alumno_id = alumno.data.id;
  }
  const { error } = await supabaseClient.from(currentTable).insert(payload);
  button.disabled = false;
  if (error) {
    showMessage($("recordMessage"), friendlyError(error));
    return;
  }
  closeDialog();
  toast("Registro creado correctamente.");
  await loadRecords();
});
boot();


// ----- Inicio: acciones rápidas y próximos recordatorios -----
async function navigateToRecords(table) {
  currentTable = table;
  $("tableSelect").value = table;
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === "records"));
  $("overviewPage").classList.add("hidden");
  $("recordsPage").classList.remove("hidden");
  $("pageTitle").textContent = "Registros";
  await loadRecords();
}
document.querySelectorAll("[data-quick]").forEach(button => button.addEventListener("click", async () => {
  const table = button.dataset.quick;
  await navigateToRecords(table);
  $("newRecordButton").click();
}));
$("allRemindersButton").addEventListener("click", async () => {
  await navigateToRecords("recordatorios");
});

async function loadUpcomingReminders() {
  const container = $("upcomingReminders");
  if (!supabaseClient) return;
  container.innerHTML = '<div class="loading-line">Cargando recordatorios…</div>';
  const { data, error } = await supabaseClient
    .from("recordatorios")
    .select("id,tipo,titulo,mensaje,fecha_evento,resuelto")
    .eq("resuelto", false)
    .not("fecha_evento", "is", null)
    .gte("fecha_evento", new Date().toISOString().slice(0,10))
    .order("fecha_evento", { ascending: true })
    .limit(10);
  if (error) {
    container.innerHTML = "";
    const p = document.createElement("div");
    p.className = "no-reminders";
    p.textContent = "No se pudieron cargar los recordatorios. Revisa la policy SELECT de la tabla recordatorios.";
    container.appendChild(p);
    return;
  }
  if (!data?.length) {
    container.innerHTML = '<div class="no-reminders">No tienes recordatorios próximos pendientes. ¡Una lista vacía también puede ser una buena noticia!</div>';
    return;
  }
  container.innerHTML = "";
  data.forEach(item => {
    const row = document.createElement("div");
    row.className = "reminder-row";
    const date = new Date(`${item.fecha_evento}T12:00:00`);
    const dateBox = document.createElement("div");
    dateBox.className = "reminder-date";
    const day = document.createElement("strong");
    day.textContent = String(date.getDate()).padStart(2, "0");
    const month = document.createElement("small");
    month.textContent = date.toLocaleDateString("es-MX", {month:"short"}).replace(".","");
    dateBox.append(day, month);
    const copy = document.createElement("div");
    copy.className = "reminder-copy";
    const title = document.createElement("strong");
    title.textContent = item.titulo || item.tipo || "Recordatorio";
    const desc = document.createElement("p");
    desc.textContent = item.mensaje || item.tipo || "Sin detalles adicionales";
    copy.append(title, desc);
    const kind = document.createElement("span");
    kind.className = "reminder-kind";
    kind.textContent = item.tipo || "Pendiente";
    row.append(dateBox, copy, kind);
    row.title = "Abrir recordatorios";
    row.style.cursor = "pointer";
    row.addEventListener("click", () => navigateToRecords("recordatorios"));
    container.appendChild(row);
  });
}

// Ensure dashboard reminders refresh after login.
const originalSetLoggedIn = setLoggedIn;
setLoggedIn = function(user) {
  originalSetLoggedIn(user);
  loadUpcomingReminders();
};

// ----- Editar y eliminar registros -----
let editingRecord = null;
let editingPrimaryKey = "id";
function getPrimaryKey(row) {
  if (row && Object.prototype.hasOwnProperty.call(row, "id")) return "id";
  if (row && Object.prototype.hasOwnProperty.call(row, "UserID")) return "UserID";
  return null;
}
function createFieldInput(column, value, prefix, required = false) {
  const schemaType = (TABLE_SCHEMAS[currentTable] || []).find(([name]) => name === column)?.[1];
  const wrapper = document.createElement("div");
  wrapper.className = schemaType === "textarea" || /observaciones|descripcion|condiciones|mensaje/i.test(column) ? "wide" : "";
  const label = document.createElement("label");
  label.textContent = column === "fecha_baja" ? "Fecha de baja (opcional)" : column;
  label.htmlFor = `${prefix}-${column}`;
  let input;
  if (column === "forma_pago") {
    input = document.createElement("select");
    FORMA_PAGO_OPTIONS.forEach(([v, labelText]) => {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = labelText;
      input.appendChild(opt);
    });
    input.value = FORMA_PAGO_OPTIONS.some(([v]) => v === value) ? value : "otro";
  } else if (currentTable === "recordatorios" && column === "tipo") {
    input = document.createElement("select");
    RECORDATORIO_TIPOS.forEach(v => {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = v;
      input.appendChild(opt);
    });
    input.value = RECORDATORIO_TIPOS.includes(value) ? value : "Pendiente";
  } else if (schemaType === "boolean" || typeof value === "boolean" || /^(activo|activa|pagado|es_recurrente|resuelto)$/i.test(column)) {
    input = document.createElement("select");
    [["true","Sí"],["false","No"]].forEach(([v,t]) => {
      const opt = document.createElement("option"); opt.value=v; opt.textContent=t; input.appendChild(opt);
    });
    input.value = String(value ?? true);
  } else if (schemaType === "textarea" || /observaciones|descripcion|condiciones|mensaje/i.test(column)) {
    input = document.createElement("textarea");
    input.value = value ?? "";
  } else {
    input = document.createElement("input");
    if (schemaType === "datetime-local") input.type = "datetime-local";
    else if (schemaType) input.type = schemaType;
    else if (/fecha|periodo/i.test(column)) input.type = "date";
    else if (typeof value === "number" || /cantidad|precio|recargo|descuento|clases|porcentaje/i.test(column)) input.type = "number";
    else if (/correo/i.test(column)) input.type = "email";
    else input.type = "text";
    input.value = value == null ? "" : String(value);
  }
  input.id = `${prefix}-${column}`;
  input.name = column;
  input.required = required;
  if (column === "fecha_baja") input.required = false;
  wrapper.append(label, input);
  return wrapper;
}
async function openEditDialog(row) {
  const pk = getPrimaryKey(row);
  if (!pk) {
    toast("No se detectó una clave primaria compatible para editar este registro.");
    return;
  }
  editingRecord = row;
  editingPrimaryKey = pk;
  $("editDialogTableName").textContent = `Tabla: ${currentTable}`;
  const fields = $("editRecordFields");
  fields.innerHTML = "";
  for (const column of Object.keys(row)) {
    if (currentTable === "pagos" && column === "alumno_id") {
      let initialCode = "";
      let initialName = "";
      if (row.alumno_id) {
        const { data } = await supabaseClient.from("alumnos")
          .select("codigo_alumno,nombre_completo")
          .eq("id", row.alumno_id)
          .maybeSingle();
        if (data) {
          initialCode = formatAlumnoCode(data.codigo_alumno);
          initialName = data.nombre_completo || "";
        }
      }
      appendAlumnoCodeLookup(fields, "edit-field", initialCode, initialName);
      continue;
    }
    if (column === "created_at" || column === "updated_at" ||
        (currentTable === "alumnos" && column === "codigo_alumno") ||
        column === "comision" || column === "neto_recibido" || column === "porcentaje_descuento" ||
        isHashColumn(column, [row])) continue;
    if (column === pk) continue;
    fields.appendChild(createFieldInput(column, row[column], "edit-field"));
  }
  $("editRecordMessage").textContent = "";
  $("editRecordDialog").showModal();
}
$("closeEditDialog").addEventListener("click", () => $("editRecordDialog").close());
$("cancelEditRecord").addEventListener("click", () => $("editRecordDialog").close());
$("editRecordForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!editingRecord || !editingPrimaryKey) return;
  const payload = {};
  const formData = new FormData(event.currentTarget);
  formData.forEach((value, key) => {
    if (key === "codigo_alumno_input") return;
    const input = event.currentTarget.elements.namedItem(key);
    if (value === "") payload[key] = null;
    else if (input.type === "number") payload[key] = Number(value);
    else if (input.tagName === "SELECT" && (value === "true" || value === "false")) payload[key] = value === "true";
    else payload[key] = value;
  });
  const button = $("updateRecordButton");
  button.disabled = true;
  showMessage($("editRecordMessage"), "Guardando cambios…", false);
  if (currentTable === "pagos") {
    const alumno = await findAlumnoByCodigo(formData.get("codigo_alumno_input"));
    if (alumno.error) {
      button.disabled = false;
      showMessage($("editRecordMessage"), alumno.error.message || friendlyError(alumno.error));
      return;
    }
    payload.alumno_id = alumno.data.id;
  }
  const { error } = await supabaseClient.from(currentTable)
    .update(payload).eq(editingPrimaryKey, editingRecord[editingPrimaryKey]);
  button.disabled = false;
  if (error) {
    showMessage($("editRecordMessage"), friendlyError(error));
    return;
  }
  $("editRecordDialog").close();
  toast("Registro actualizado.");
  await loadRecords();
  if (currentTable === "recordatorios") loadUpcomingReminders();
});
async function deleteRecord(row) {
  const pk = getPrimaryKey(row);
  if (!pk) {
    toast("No se detectó una clave primaria compatible para eliminar este registro.");
    return;
  }
  const description = row.nombre_completo || row.nombre || row.titulo || row.concepto || row.id || row[pk];
  if (!window.confirm(`¿Seguro que quieres eliminar este registro de ${currentTable}?\n\n${description}\n\nEsta acción no se puede deshacer.`)) return;
  const { error } = await supabaseClient.from(currentTable).delete().eq(pk, row[pk]);
  if (error) {
    toast(friendlyError(error));
    return;
  }
  toast("Registro eliminado.");
  await loadRecords();
  if (currentTable === "recordatorios") loadUpcomingReminders();
}

// Wrap renderer to add per-row actions while preserving hidden sensitive columns.
const baseRenderTable = renderTable;
renderTable = function(rows, columns) {
  baseRenderTable(rows, columns);
  const head = $("recordsHead");
  const body = $("recordsBody");
  if (!rows?.length || !columns?.length) return;
  const actionHead = document.createElement("th");
  actionHead.textContent = "Acciones";
  actionHead.className = "actions-head";
  head.querySelector("tr")?.appendChild(actionHead);
  const visibleColumns = columns.filter(column => !isHashColumn(column, rows));
  Array.from(body.querySelectorAll("tr")).forEach((tr, index) => {
    const row = rows[index];
    if (!row) return;
    const td = document.createElement("td");
    td.className = "table-actions";
    const edit = document.createElement("button");
    edit.className = "table-action";
    edit.type = "button";
    edit.textContent = "Editar";
    edit.addEventListener("click", () => openEditDialog(row));
    const del = document.createElement("button");
    del.className = "table-action delete";
    del.type = "button";
    del.textContent = "Eliminar";
    del.addEventListener("click", () => deleteRecord(row));
    td.append(edit, del);
    tr.appendChild(td);
  });
};

// Refresh reminder list after adding a new reminder.
const originalRecordSubmitHandler = $("recordForm").onsubmit;

$("recordForm").addEventListener("submit", () => {
  if (currentTable === "recordatorios") setTimeout(loadUpcomingReminders, 500);
});
