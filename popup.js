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
  api.tabs.query({ active: true, currentWindow: true }, tabs => {
    const tab = tabs && tabs[0];
    if (!tab) return fin("No hay pestaña abierta.", "error");
    api.tabs.sendMessage(tab.id, { tipo: "ccx-captura", formato: b.dataset.cap }, r => {
      if (api.runtime.lastError || !r) return fin("Abre una canción de Cifra Club y vuelve a intentarlo.", "error");
      if (r.error) return fin(r.error + ".", "error");
      fin("Guardado: " + r.archivo, "ok");
    });
  });
}));
