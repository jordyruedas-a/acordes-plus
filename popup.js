const api = globalThis.chrome || globalThis.browser; // chrome.* acepta callbacks en Chrome y en Firefox
const store = api.storage.local;
const $ = id => document.getElementById(id);
document.documentElement.classList.toggle("pagina", matchMedia("(hover: none)").matches);

let ajustes = { editMode: true, oculto: false };
store.get("ccx:settings", r => {
  Object.assign(ajustes, (r && r["ccx:settings"]) || {});
  $("panel").checked = !ajustes.oculto;
  $("editar").checked = ajustes.editMode !== false;
  requestAnimationFrame(() => document.documentElement.classList.add("listo"));
});

function guardar(cambio) {
  // se vuelve a leer para no pisar lo que cambió la página (panel contraído, etc.)
  store.get("ccx:settings", r => {
    ajustes = Object.assign({}, (r && r["ccx:settings"]) || {}, cambio);
    store.set({ "ccx:settings": ajustes });
  });
}
$("panel").addEventListener("change", e => guardar({ oculto: !e.target.checked }));
$("editar").addEventListener("change", e => guardar({ editMode: e.target.checked }));
$("abrir").addEventListener("click", () => {
  api.tabs.create({ url: "https://www.cifraclub.com.br/" });
  window.close();
});

// Guardar la canción de la pestaña abierta (lo hace el script de la página).
document.querySelectorAll("[data-cap]").forEach(b => b.addEventListener("click", () => {
  const est = $("estado");
  const botones = document.querySelectorAll("[data-cap]");
  const fin = (texto, clase) => { est.textContent = texto; est.className = "estado " + (clase || ""); botones.forEach(x => { x.disabled = false; }); };
  botones.forEach(x => { x.disabled = true; });
  est.className = "estado"; est.textContent = "Preparando…";
  pestana(tab => {
    if (!tab) return fin("No hay pestaña abierta.", "error");
    api.tabs.sendMessage(tab.id, { tipo: "ccx-captura", formato: b.dataset.cap }, r => {
      if (api.runtime.lastError || !r) return fin("Abre una canción de Cifra Club y vuelve a intentarlo.", "error");
      if (r.error) return fin(r.error + ".", "error");
      fin("Guardado: " + r.archivo, "ok");
    });
  });
}));

// ---------- Pestaña de la página ----------
// Con ?prueba (solo pruebas automáticas) se usa la primera pestaña que conteste, porque ahí el menú es una pestaña más.
const PRUEBA = new URLSearchParams(location.search).has("prueba");
let tabFija = null;
function pestana(cb) {
  if (tabFija) return cb(tabFija);
  if (!PRUEBA) return api.tabs.query({ active: true, currentWindow: true }, tabs => cb(tabs && tabs[0]));
  api.tabs.query({}, tabs => {
    const lista = tabs || []; // la pestaña del menú no contesta: se salta sola
    let i = 0;
    const sig = () => {
      if (i >= lista.length) return cb(null);
      const t = lista[i++];
      api.tabs.sendMessage(t.id, { tipo: "ccx-audio", cmd: "estado" }, { frameId: 0 }, r => {
        if (api.runtime.lastError || !r) return sig();
        cb(t);
      });
    };
    sig();
  });
}

// ---------- Audio del video (tonalidad, BPM, tono y velocidad) ----------
// El motor vive en la página (audio.js); el menú solo muestra el estado y manda órdenes.
let ultimo = null, ui = null, tabAudio = null;
const oyentes = [];
function pedirAudio(m, cb) {
  if (!tabAudio) return cb && cb(null);
  api.tabs.sendMessage(tabAudio.id, Object.assign({ tipo: "ccx-audio" }, m), { frameId: 0 }, r => {
    if (api.runtime.lastError || !r) return cb && cb(null);
    ultimo = r;
    oyentes.forEach(f => f(r.estado || {}));
    if (cb) cb(r);
  });
}
function vista(cual) {
  document.querySelectorAll("#tabs [data-vista]").forEach(b => {
    const on = b.dataset.vista === cual;
    b.classList.toggle("on", on); b.setAttribute("aria-selected", on);
  });
  $("vista-audio").hidden = cual !== "audio";
  $("vista-cifra").hidden = cual === "audio";
}
document.querySelectorAll("#tabs [data-vista]").forEach(b => b.addEventListener("click", () => vista(b.dataset.vista)));

pestana(tab => {
  if (!tab) return;
  tabFija = tab;
  api.tabs.sendMessage(tab.id, { tipo: "ccx-audio", cmd: "estado" }, { frameId: 0 }, r => {
    if (api.runtime.lastError || !r || !r.sitio) return; // otra página: solo las opciones de acordes
    tabAudio = tab; ultimo = r;
    $("tipAudio").hidden = true;
    const enCifra = r.sitio === "cifra";
    const op = enCifra ? {
      tonoCifra: () => (ultimo && ultimo.tonoCifra) || "",
      sigue: () => !!(ultimo && ultimo.sigue),
      transponer: semis => pedirAudio({ accion: "transponer", semis }),
      guardar: a => pedirAudio({ accion: "guardar", semis: a.semis, rate: a.rate }),
      cambioSigue: v => { if (ultimo) ultimo.sigue = v; pedirAudio({ accion: "sigue", valor: v }); },
      sinVideo: "Abre el video de la canción con ▶ (arriba, junto al título) y vuelve a este menú.",
    } : { sinVideo: "Abre un video de YouTube para detectar su tono y cambiar el pitch o la velocidad." };
    ui = window.CCXAudioUI.mount($("vista-audio"), { send: m => pedirAudio(m), on: f => oyentes.push(f) }, op);
    oyentes.forEach(f => f(r.estado || {}));
    if (enCifra) {
      $("tabs").hidden = false;
      $("sub").textContent = "Cifra Club";
      $("abrir").hidden = true;
      vista(r.iframe || (r.estado && r.estado.video) ? "audio" : "cifra");
    } else {
      $("sub").textContent = "Tono, BPM y velocidad del video";
      $("vista-audio").hidden = false;
      $("vista-cifra").hidden = true;
    }
    setInterval(() => pedirAudio({ cmd: "estado" }), 500);
  });
});
