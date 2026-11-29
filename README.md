<p align="center">
  <img src="docs/portada.png" alt="Acordes+ — edita, transpone y guarda las cifras de Cifra Club" width="100%">
</p>

<p align="center">
  <img alt="Versión" src="https://img.shields.io/badge/versión-1.2.0-ff6a13">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-1c1c1f">
  <img alt="Chrome" src="https://img.shields.io/badge/Chrome%20·%20Edge%20·%20Brave-compatible-34a853">
  <img alt="Firefox" src="https://img.shields.io/badge/Firefox%20140%2B%20·%20Android%20142%2B-compatible-ff7139">
  <img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-blue">
</p>

**Acordes+** es una extensión para Chrome y Firefox que te deja cambiar cualquier acorde de una canción en
[Cifra Club](https://www.cifraclub.com), transponer la canción entera escribiendo con sostenidos o bemoles,
y guardarla como **imagen JPG** o **PDF limpio**, sin anuncios ni menús.

<p align="center">
  <img src="docs/demo.gif" alt="Demostración: editar un acorde, transponer la canción y guardarla en PDF" width="90%"><br>
  <sub>Editar un acorde, transponer toda la canción y guardarla. <a href="docs/demo.mp4">Ver en video (MP4)</a></sub>
</p>

> Las imágenes usan *Amazing Grace* (John Newton, 1779, dominio público) en una página de ejemplo con la misma
> estructura que una canción de Cifra Club.

## Qué hace

| | |
|---|---|
| 🎸 **Editar cualquier acorde** | Clic en un acorde y cámbialo: nota, ♭ / ♮ / ♯, −½ / +½, enarmónico (C# ⇄ Db), tipo (m, 7, m7, maj7, sus4, dim, aug…) o un sufijo libre como `m7(9)`, y bajo (`/E`, incluso Cb, Fb, E#, B#). |
| 🔁 **Aplicar a todos** | Cambia un acorde solo en ese lugar o en todos los iguales de la canción. |
| ↕️ **Transponer la canción** | −1, −½, +½ o +1 tono, eligiendo si se escribe **Auto**, con **♯** o con **♭**. |
| ⇄ **Cambios globales** | ♯ ⇄ ♭ en todos los acordes, o Mayor ⇄ menor en toda la canción. |
| 🖨️ **Guardar como JPG o PDF** | Solo título, artista, tono y cifra (letra, acordes y tablaturas), con tus cambios. Sin anuncios, encabezado, pie ni URL. El PDF tiene texto real: nítido, se puede seleccionar e imprimir, y nunca separa una línea de acordes de su letra entre páginas. |
| 💾 **Recuerda tus cambios** | Se guardan por canción. Si usas el botón de tono del propio sitio, tus cambios se mueven el mismo intervalo. |
| 📱 **Teléfono** | En Firefox para Android el panel empieza contraído y el editor sale como hoja inferior con botones grandes. |
| 🌗 **Modo claro u oscuro** | Sigue el tema del sistema. |

## Capturas

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/editor.png" alt="Editor de un acorde"><br><sub>Editor: nota, alteración, tipo y bajo</sub></td>
    <td align="center" width="50%"><img src="docs/panel.png" alt="Panel con la canción transpuesta"><br><sub>Canción transpuesta y escrita con bemoles</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/ejemplo.jpg" alt="Imagen JPG guardada" width="70%"><br><sub>Imagen JPG guardada (también hay <a href="docs/ejemplo.pdf">PDF de ejemplo</a>)</sub></td>
    <td align="center"><img src="docs/menu.png" alt="Menú del botón de la extensión" width="70%"><br><sub>Menú del botón: mostrar panel, editar al clic, guardar</sub></td>
  </tr>
</table>

## Instalar

Descarga la última versión en **[Releases](../../releases/latest)**.

**Chrome, Edge, Brave u Opera**
1. Descomprime `acordes-plus-<versión>.zip`.
2. Abre `chrome://extensions` y activa **Modo de desarrollador**.
3. **Cargar descomprimida** → elige la carpeta.

**Firefox (PC)**
- *De prueba* (se quita al cerrar Firefox): `about:debugging#/runtime/this-firefox` → **Cargar complemento temporal** → el `.xpi`.
- *Permanente*: Firefox solo instala para siempre complementos firmados por Mozilla. Súbelo gratis en
  [addons.mozilla.org/developers](https://addons.mozilla.org/developers/) como **En tu propio sitio** (no se publica en la tienda),
  descarga el `.xpi` firmado y arrástralo a Firefox.

**Firefox para Android (142 o más reciente)** — con el `.xpi` firmado en el teléfono:
1. **Ajustes → Acerca de Firefox** → toca el logo 5 veces (activa el menú de depuración).
2. **Ajustes → Instalar complemento desde archivo** → elige el `.xpi`.

## Cómo se usa

1. Abre una canción en cifraclub.com o cifraclub.com.br.
2. **Clic en un acorde** para editarlo. **Alt + clic** deja pasar el clic al sitio.
3. El **panel** (abajo a la derecha) transpone, cambia la escritura y guarda la canción. Tócalo en el encabezado para contraerlo.
4. El **botón de la extensión** (anclable a la barra) muestra u oculta el panel, activa la edición al clic y guarda la canción.

## Cómo funciona

```
cifraclub.com ──► hydration.js (página)  avisa cuando React terminó de hidratar
              └─► content.js (extensión) editor y panel en Shadow DOM, cambios guardados por canción
                    ├─ chord.js    lógica pura de acordes: parseo, transposición, enarmónicos
                    └─ captura.js  arma el JPG (canvas) o el PDF (escrito a mano, Courier) desde la cifra
```

Detalles que costaron trabajo y ya están resueltos:

- **React:** cambiar el texto antes de la hidratación rompe la página (error #418). `hydration.js` espera a que React termine.
- **Clics:** durante la carga el sitio corta los clics en `document`, así que Acordes+ escucha en `window` en fase de captura.
- **Página redibujada:** a veces el sitio vuelve a dibujar todo (por ejemplo, si otra extensión la modificó antes). El panel se vuelve a colocar solo.
- **Captura limpia:** no es una foto de la pantalla. El documento se arma desde el título, el artista, el tono y la cifra.
  El tono se actualiza si transpusiste toda la canción y se omite si solo cambiaste acordes sueltos.
- **Firefox:** dentro de la extensión `globalThis` y `window` no son el mismo objeto; los módulos se exponen en ambos.

## Privacidad

Acordes+ no envía nada a ningún servidor. Solo usa `storage` para recordar tus cambios y ajustes en tu navegador.
El JPG y el PDF se generan en tu equipo.

## Pruebas

```bash
npm install
npx playwright install chromium
npm run prueba:logica      # lógica de acordes (Node)
npm run prueba:pdf         # PDF con casos extremos
npm run prueba             # interfaz en Chromium (PC); "npm run prueba:movil" para teléfono
npm run prueba:captura     # guardar JPG y PDF en Chromium
npm run prueba:firefox     # guardar JPG y PDF en Firefox (Selenium)
```

Las pruebas abren canciones reales de Cifra Club en un navegador visible (el sitio bloquea navegadores sin ventana).
Si quieres usar un Chromium propio: `CHROMIUM=/ruta/a/chrome npm run prueba`.
La demostración se graba con `node pruebas/demo/grabar.js`.

## Archivos

| Archivo | Para qué |
|---|---|
| `manifest.json` | Manifest V3, el mismo para Chrome y Firefox (incluye `gecko_android`). |
| `content.js` / `content.css` | Editor, panel, sincronización con la página. |
| `chord.js` | Lógica de acordes. Pruebas: `node test-chord.js`. |
| `captura.js` | Guardar como JPG o PDF. |
| `hydration.js` | Corre en la página y avisa cuando React terminó. |
| `popup.html` / `popup.css` / `popup.js` | Menú del botón de la extensión. |
| `pruebas/` | Pruebas automáticas y grabación de la demostración. |

## Licencia

[MIT](LICENSE). Acordes+ no está afiliada a Cifra Club.
