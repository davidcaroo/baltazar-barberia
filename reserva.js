// ===== DATOS DEL NEGOCIO (editar aquí) =====
const NEGOCIO = {
  whatsapp: "573003573381",
  // [nombre, precio, minutos]. Precios y duraciones de EJEMPLO: reemplazar por los reales
  // y quitar los avisos de demo en index.html. Los tres primeros salen destacados.
  servicios: [
    ["Corte de cabello", 20000, 45],
    ["Corte de barba", 12000, 30],
    ["Corte y barba", 30000, 60],
    ["Afeitado", 15000, 30],
    ["Corte para niños", 18000, 30],
    ["Lavado", 8000, 15],
    ["Colorimetría", 60000, 120],
  ],
  barberos: ["El primero disponible", "Luis Alfonso", "Barbero 2", "Barbero 3"],
  // Minutos desde medianoche: [abre, cierra]
  horario: { semana: [8 * 60 + 30, 20 * 60 + 30], domingoFestivo: [9 * 60 + 30, 17 * 60] },
  intervalo: 30,
  diasVisibles: 12,
  descuentoEstudiante: 0.25, // lunes a viernes, con carné
};

// ===== Fechas =====
const sumarDias = (f, n) => new Date(f.getFullYear(), f.getMonth(), f.getDate() + n);
const clave = (f) => `${f.getFullYear()}-${f.getMonth() + 1}-${f.getDate()}`;

function pascua(a) {
  const c = a % 19, s = Math.floor(a / 100), r = a % 100;
  const h = (19 * c + s - Math.floor(s / 4) - Math.floor((s - Math.floor((s + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (s % 4) + 2 * Math.floor(r / 4) - h - (r % 4)) % 7;
  const m = Math.floor((c + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(a, Math.floor(n / 31) - 1, (n % 31) + 1);
}

// Festivos de Colombia: fijos, trasladados al lunes (Ley Emiliani) y los que dependen de Pascua
function festivos(a) {
  const fijos = [[1, 1], [5, 1], [7, 20], [8, 7], [12, 8], [12, 25]].map(([m, d]) => new Date(a, m - 1, d));
  const lunes = [[1, 6], [3, 19], [6, 29], [8, 15], [10, 12], [11, 1], [11, 11]].map(([m, d]) => {
    const f = new Date(a, m - 1, d);
    return sumarDias(f, (8 - f.getDay()) % 7);
  });
  const p = pascua(a);
  return new Set([...fijos, ...lunes, ...[-3, -2, 43, 64, 71].map((n) => sumarDias(p, n))].map(clave));
}
const esFestivo = (f) => festivos(f.getFullYear()).has(clave(f));

const rango = (f) => (f.getDay() === 0 || esFestivo(f) ? NEGOCIO.horario.domingoFestivo : NEGOCIO.horario.semana);

// Horas para pedir en una fecha: el servicio debe terminar antes del cierre y, si es hoy, solo las que faltan
function horas(fecha, ahora, duracion = NEGOCIO.intervalo) {
  const [abre, cierra] = rango(fecha);
  const minimo = clave(fecha) === clave(ahora) ? ahora.getHours() * 60 + ahora.getMinutes() : -1;
  const lista = [];
  for (let t = abre; t <= cierra - duracion; t += NEGOCIO.intervalo) if (t > minimo) lista.push(t);
  return lista;
}
const textoHora = (t) => `${Math.floor(t / 60) % 12 || 12}:${String(t % 60).padStart(2, "0")} ${t < 720 ? "a. m." : "p. m."}`;
const textoDuracion = (m) => [m >= 60 && `${Math.floor(m / 60)} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(" ");
const textoFecha = (f) => f.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });
const textoPrecio = (n) => "$" + String(n).replace(/\B(?=(\d{3})+$)/g, ".");

// ¿Está abierto ahora? Devuelve el texto que se muestra en la portada
function estado(ahora) {
  const t = ahora.getHours() * 60 + ahora.getMinutes();
  const [abre, cierra] = rango(ahora);
  if (t >= abre && t < cierra) return { abierto: true, texto: `Abierto ahora, hasta las ${textoHora(cierra)}` };
  if (t < abre) return { abierto: false, texto: `Cerrado. Abrimos hoy a las ${textoHora(abre)}` };
  return { abierto: false, texto: `Cerrado. Abrimos mañana a las ${textoHora(rango(sumarDias(ahora, 1))[0])}` };
}
const valor = (precio, estudiante) => (estudiante ? Math.round(precio * (1 - NEGOCIO.descuentoEstudiante)) : precio);

function mensaje(r) {
  return [
    `Hola, Baltazar Barbería. Soy ${r.nombre} y quiero reservar una cita:`,
    "",
    `*Servicio:* ${r.servicio}`,
    `*Barbero:* ${r.barbero}`,
    `*Día:* ${r.dia}`,
    `*Hora:* ${r.hora}`,
    `*Valor:* ${r.valor}${r.estudiante ? " (descuento de estudiante, llevo mi carné)" : ""}`,
    "",
    "¿Me confirman, por favor?",
  ].join("\n");
}

// ===== Página =====
if (typeof document !== "undefined") {
  const $ = (s) => document.querySelector(s);
  const form = $("#form-reserva");
  // Hora de Cartagena, aunque el celular tenga otra zona horaria
  const ahoraBogota = () => new Date(new Date().toLocaleString("en-US", { timeZone: "America/Bogota" }));
  const hoy = ahoraBogota();

  const e = estado(hoy);
  $("#estado").textContent = e.texto;
  $("#estado").classList.toggle("abierto", e.abierto);

  const opcion = (grupo, valor, html, marcado) =>
    `<label class="opcion"><input type="radio" name="${grupo}" value="${valor}" ${marcado ? "checked" : ""}><span>${html}</span></label>`;

  $("#lista-servicios").innerHTML = NEGOCIO.servicios
    .map(([n, p, m], i) => `<li><a href="#reservar" data-servicio="${i}"><span>${n} <small>${textoDuracion(m)}</small></span><b>${textoPrecio(p)}</b><i>Reservar</i></a></li>`).join("");
  $("#op-servicio").innerHTML = NEGOCIO.servicios.map(([n, p], i) => opcion("servicio", i, `${n} <small>${textoPrecio(p)}</small>`)).join("");
  $("#op-barbero").innerHTML = NEGOCIO.barberos.map((b, i) => opcion("barbero", i, b)).join("");

  const dias = [];
  for (let i = 0; dias.length < NEGOCIO.diasVisibles; i++) {
    const f = sumarDias(hoy, i);
    if (horas(f, hoy).length) dias.push(f);
  }
  $("#op-dia").innerHTML = dias.map((f, i) => {
    const nombre = clave(f) === clave(hoy) ? "Hoy" : f.toLocaleDateString("es-CO", { weekday: "short" });
    const mes = f.toLocaleDateString("es-CO", { month: "short" }).replace(".", "");
    return opcion("dia", i, `<small>${nombre}</small><strong>${f.getDate()}</strong><small>${esFestivo(f) ? "festivo" : mes}</small>`);
  }).join("");

  // ----- Pasos: uno abierto a la vez; los respondidos quedan en una línea con "Cambiar" -----
  const PASOS = ["servicio", "barbero", "dia", "hora", "datos"];
  const elegido = (g) => (form.elements[g] ? form.elements[g].value : "");
  const duracion = () => NEGOCIO.servicios[elegido("servicio")][2];
  const primeroPendiente = () => PASOS.find((g) => g === "datos" || elegido(g) === "");
  const texto = {
    servicio: () => NEGOCIO.servicios[elegido("servicio")][0],
    barbero: () => NEGOCIO.barberos[elegido("barbero")],
    dia: () => textoFecha(dias[elegido("dia")]),
    hora: () => textoHora(+elegido("hora")),
  };

  function pintarHoras() {
    const f = dias[elegido("dia")];
    const previa = elegido("hora");
    const lista = horas(f, ahoraBogota(), duracion());
    const grupos = [["Mañana", 0, 720], ["Tarde", 720, 1080], ["Noche", 1080, 1440]];
    $("#op-hora").innerHTML = grupos.map(([nombre, a, b]) => {
      const g = lista.filter((t) => t >= a && t < b);
      return g.length ? `<p>${nombre}</p><div class="horas">${g.map((t) => opcion("hora", t, textoHora(t), String(t) === previa)).join("")}</div>` : "";
    }).join("") || "<p>Ese día ya no alcanza el tiempo para este servicio. Cambia el día.</p>";
    const habil = f.getDay() > 0 && f.getDay() < 6;
    $("#campo-estudiante").hidden = !habil;
    if (!habil) form.estudiante.checked = false;
  }

  // Cambiar el día o el servicio (su duración) puede invalidar la hora ya elegida
  function recalcularHoras(campo) {
    if (["dia", "servicio"].includes(campo) && elegido("dia") !== "" && elegido("servicio") !== "") pintarHoras();
  }

  function pintar(abierto) {
    const pendiente = PASOS.indexOf(primeroPendiente());
    PASOS.forEach((g, i) => {
      const paso = $(`#paso-${g}`), boton = paso.querySelector("h3 button");
      const hecho = g !== "datos" && elegido(g) !== "";
      paso.classList.toggle("abierto", g === abierto);
      boton.setAttribute("aria-expanded", g === abierto);
      boton.disabled = i > pendiente;
      boton.querySelector("b").textContent = hecho && g !== abierto ? texto[g]() : "";
      boton.querySelector("i").textContent = hecho && g !== abierto ? "Cambiar" : "";
      const seguir = paso.querySelector(".seguir");
      if (seguir) seguir.hidden = !hecho;
    });
    const listos = PASOS.slice(0, 4).filter((g) => elegido(g) !== "").length + (form.nombre.value.trim() ? 1 : 0);
    $("#poste").style.setProperty("--avance", listos / 5);
    if (primeroPendiente() === "datos") {
      const precio = NEGOCIO.servicios[elegido("servicio")][1];
      $("#resumen-cita").textContent = `${texto.servicio()}, ${texto.dia()} a las ${texto.hora().replace(/ /g, " ")}`;
      $("#resumen-valor").textContent = textoPrecio(valor(precio, form.estudiante.checked));
    }
  }
  const pasoAbierto = () => PASOS.find((g) => $(`#paso-${g}`).classList.contains("abierto"));

  function abrir(g, enfocar = true) {
    if (g === "hora") pintarHoras();
    pintar(g);
    if (!enfocar) return;
    $(`#paso-${g} h3 button`).focus({ preventScroll: true });
    $(`#paso-${g}`).scrollIntoView({ block: "nearest" });
  }

  form.addEventListener("click", (ev) => {
    const cabecera = ev.target.closest("h3 button");
    if (cabecera) return abrir(cabecera.closest(".paso").id.slice(5));
    if (ev.target.closest(".seguir")) return abrir(primeroPendiente());
    // Con el dedo o el mouse avanza solo. Con las flechas del teclado (detail 0) se usa "Continuar".
    if (ev.target.type === "radio" && ev.detail > 0) {
      recalcularHoras(ev.target.name); // "click" llega antes que "input": sin esto avanzaría con una hora que ya no sirve
      abrir(primeroPendiente());
    }
  });
  form.addEventListener("input", (ev) => {
    recalcularHoras(ev.target.name);
    if (ev.target.name === "nombre") error("");
    pintar(pasoAbierto());
  });

  document.addEventListener("click", (ev) => {
    const a = ev.target.closest("[data-servicio]");
    if (!a) return;
    form.servicio.value = a.dataset.servicio;
    if (elegido("dia") !== "") pintarHoras();
    mostrarListo(false);
    abrir(primeroPendiente(), false);
  });

  function error(t) {
    $("#error-nombre").textContent = t;
    form.nombre.setAttribute("aria-invalid", Boolean(t));
  }
  function mostrarListo(si) {
    $("#listo").hidden = !si;
    form.hidden = si;
  }
  $("#editar").addEventListener("click", () => { mostrarListo(false); abrir("datos"); });

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const pendiente = primeroPendiente();
    if (pendiente !== "datos") return abrir(pendiente);
    const nombre = form.nombre.value.trim();
    if (!nombre) {
      error("Escribe tu nombre para apartar la cita.");
      return form.nombre.focus();
    }
    // La página pudo quedar abierta un buen rato: la hora elegida debe seguir vigente
    if (!horas(dias[elegido("dia")], ahoraBogota(), duracion()).includes(+elegido("hora"))) return abrir("hora");
    const estudiante = form.estudiante.checked;
    const url = `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(mensaje({
      nombre, estudiante,
      servicio: texto.servicio(), barbero: texto.barbero(), dia: texto.dia(), hora: texto.hora(),
      valor: textoPrecio(valor(NEGOCIO.servicios[elegido("servicio")][1], estudiante)),
    }))}`;
    $("#reabrir").href = url;
    mostrarListo(true);
    // El formulario se encoge al ocultarse: sin esto la confirmación queda fuera de pantalla
    $("#listo h3").focus({ preventScroll: true });
    $("#reservar").scrollIntoView({ behavior: "instant" });
    if (!window.open(url, "_blank")) location.href = url;
  });

  abrir("servicio", false);

  const cinta = $("#cinta");
  cinta.append(cinta.firstElementChild.cloneNode(true));
  cinta.addEventListener("click", () => cinta.setAttribute("aria-pressed", cinta.getAttribute("aria-pressed") !== "true"));

  // Reseñas: cambian cada 3 s; se detienen con el botón, con el cursor encima o si el equipo pide menos movimiento
  const rotador = $("#rotador"), pausa = $("#pausa");
  let reloj;
  const siguiente = () => {
    if (matchMedia("(hover: hover)").matches && rotador.matches(":hover")) return;
    const actual = rotador.querySelector(".visible");
    actual.classList.remove("visible");
    (actual.nextElementSibling || rotador.firstElementChild).classList.add("visible");
  };
  const rotar = (activo) => {
    clearInterval(reloj);
    reloj = activo ? setInterval(siguiente, 3000) : 0;
    pausa.textContent = activo ? "Pausar reseñas" : "Reproducir reseñas";
  };
  pausa.hidden = false;
  pausa.addEventListener("click", () => rotar(!reloj));
  rotar(!matchMedia("(prefers-reduced-motion: reduce)").matches);
}

if (typeof module !== "undefined") module.exports = { festivos, horas, textoHora, textoPrecio, mensaje, clave, estado, valor, textoDuracion };
