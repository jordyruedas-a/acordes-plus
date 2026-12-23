# Acordes+ para Cifra Club

Extensión para Chrome y Firefox. Cambia cualquier acorde de una cifra en cifraclub.com / cifraclub.com.br,
no solo por medios tonos: C → C#, Cb, Cm, C#m, C7, C/E, etc.


<!-- demo -->
<p align="center"><img src="docs/portada.png" alt="Acordes+ para Cifra Club" width="720"></p>

## Así se ve

<p align="center"><img src="docs/demo.gif" alt="Demostración: editar y transponer acordes" width="720"></p>

*Demostración (también en [`docs/demo.mp4`](docs/demo.mp4)): clic en un acorde, cámbialo, y transpón toda la canción desde el panel.*

| Editor de un acorde | Panel de transposición |
|---|---|
| <img src="docs/editor.png" alt="Editor de acorde con nota, tipo y bajo"> | <img src="docs/panel.png" alt="Panel Acordes+ para transponer"> |
| **Menú de la extensión** | **Canción lista para guardar** |
| <img src="docs/menu.png" alt="Menú de la extensión" width="300"> | <img src="docs/pagina.png" alt="Cifra con los acordes cambiados"> |

La canción se puede guardar como imagen **JPG** o **PDF** con tus acordes ya modificados:

<img src="docs/ejemplo.jpg" alt="Cifra exportada en JPG" width="360">
<!-- /demo -->

## Uso

- **Clic en un acorde** abre el editor:
  - **Nota:** letra (C D E F G A B), ♭ / ♮ / ♯ (C → Cb, C → C#), −½ / +½, Enarmónico (C# ⇄ Db).
  - **Tipo:** Mayor ⇄ menor, botones (m, 7, m7, 7M, maj7, sus4, dim, aug…) o sufijo libre (ej. `m7(9)`).
  - **Bajo:** /C … /B, incluidos Cb, Fb, E#, B#.
  - **Aplicar a este** o **Aplicar a todos los X** (todos los acordes iguales de la canción).
- **Panel Acordes+ (abajo a la derecha):** transponer toda la canción −1, −½, +½, +1; escribir con Auto / ♯ / ♭;
  ♯ ⇄ ♭ en todos; Mayor ⇄ menor en todos; Restaurar todo. Se contrae en una píldora tocando su encabezado
  (muestra cuántos acordes cambiaste). Sigue el modo claro u oscuro del sistema.
- **Guardar canción (Imagen JPG o PDF):** en el panel o en el botón de la extensión. Guarda solo el título, el artista,
  el tono y la cifra (letra, acordes y tablaturas), con tus cambios de acordes; sin anuncios, menús, encabezado, pie ni URL.
  No es una foto de la pantalla: el documento se arma limpio. El PDF tiene texto real (nítido, se puede seleccionar e imprimir)
  y no separa una línea de acordes de su letra entre páginas. Si transpusiste toda la canción, el tono se actualiza;
  si solo cambiaste algunos acordes, el tono se omite.
- **Botón de la extensión** (se puede anclar a la barra): mostrar u ocultar el panel, activar "Editar al hacer clic"
  y abrir Cifra Club.
- **En el teléfono:** el panel empieza contraído y el editor se abre como hoja inferior con botones grandes.
- **Alt + clic** en un acorde: deja pasar el clic al sitio (sin abrir el editor). También puedes desmarcar
  "Editar acorde al hacer clic".
- Los acordes cambiados se ven resaltados; al pasar el mouse muestran el original.
- Los cambios se guardan por canción. Si usas el botón de tono del propio sitio, tus cambios se mueven el mismo intervalo.

Limitación: los diagramas de acordes que dibuja el sitio arriba de la cifra no cambian.

## Audio del video (v1.4.0)
Todo se abre desde el **ícono de la extensión**: no se agrega nada flotante a YouTube ni a Cifra Club.
- En YouTube abre un video; en Cifra Club abre el video con ▶ (junto al título). Toca el ícono de Acordes+ y pulsa
  **Detectar tono y BPM**: muestra la tonalidad (ej. Em · Mi menor), los BPM, la seguridad y una tonalidad alternativa.
  En Cifra Club la compara con el tono de la cifra.
- **Tono del audio (pitch):** −1, −½, 0, +½, +1 (hasta ±12 medios tonos) sin cambiar la velocidad.
- **Velocidad:** barra de 50 a 150 % (o − / +) sin cambiar el tono. Toca el porcentaje para volver a 100 %.
- **Mover también los acordes** (Cifra Club): la cifra se transpone junto con el audio. Botones *Llevar el audio a…* / *Llevar los acordes a…*.
- El análisis y los cambios siguen en la página aunque cierres el menú; al abrirlo de nuevo se ve el estado actual.
- Si el navegador lo pide, toca una vez dentro del video. Durante anuncios no se analiza.
- En Cifra Club el menú tiene dos pestañas: **Audio del video** y **Acordes** (panel, editar al clic, guardar JPG/PDF).

## Instalar en Chrome / Edge / Brave

1. Abre `chrome://extensions`.
2. Activa **Modo de desarrollador** (arriba a la derecha).
3. **Cargar descomprimida** → elige esta carpeta (`cifraclub-acordes`).

## Instalar en Firefox para PC (140 o más reciente)

- **Temporal (se quita al cerrar Firefox):** `about:debugging#/runtime/this-firefox` → **Cargar complemento temporal…**
  → elige `manifest.json` de esta carpeta o `dist/acordes-plus-1.4.0.zip`.
- **Permanente:** Firefox normal solo instala complementos firmados por Mozilla. Sube `dist/acordes-plus-1.4.0.xpi` a
  https://addons.mozilla.org/developers/ como "En tu propio sitio" (no listado) para firmarlo gratis y descarga el `.xpi` firmado.

## Instalar en Firefox para Android (142 o más reciente)

Con el `.xpi` firmado en el teléfono: Firefox → **Ajustes** → **Acerca de Firefox** → toca el logo 5 veces →
regresa a **Ajustes** → **Instalar complemento desde archivo** → elige el `.xpi`.

## Archivos

- `manifest.json`: Manifest V3, válido para Chrome y Firefox.
- `chord.js`: lógica de acordes (parseo, transposición, enarmónicos). Pruebas: `node test-chord.js`.
- `content.js`: editor, panel y sincronización con la página.
- `captura.js`: guardar la canción como JPG (canvas) o PDF (armado a mano, letra Courier).
- `pruebas/captura.js` (Chrome) y `pruebas/ff_captura.js` (Firefox): guardar JPG/PDF; `t_pdf.js` y `t_jpg.js`: casos extremos.
- `pruebas/ui.js`: prueba de la interfaz con Playwright (`node pruebas/ui.js` para PC, `node pruebas/ui.js "" movil` para teléfono).
- `hydration.js`: corre en la página y avisa cuando React terminó de hidratar, para no causar errores.
- `content.css`: resaltado de acordes cambiados.
- `popup.html` / `popup.css` / `popup.js`: menú del botón de la extensión (pestañas Audio del video y Acordes).
- `audio.js`: motor de audio en YouTube (página o video insertado): tonalidad, BPM, pitch y velocidad; recibe órdenes del menú.
- `audio-ui.js`: controles de audio que dibuja el menú. `pitch-core.js`: cambio de tono (AudioWorklet).
- `pruebas/t_popup_audio.js` (Chrome: `youtube` o `cifra`, opcional `movil`) y `pruebas/ff_popup_audio.js` (Firefox): audio desde el menú.
  `pruebas/t_pitch.js`: prueba del pitch sin navegador.

<!-- instalador -->
## Instalación en una PC nueva (sin Claude ni nada previo)

1. Descarga el repositorio (`Code` → `Download ZIP`, descomprime) o clónalo con `git clone`.
2. Haz doble clic en **`Instalar.bat`**.
3. Espera a que termine: prepara el entorno (Python/Node y librerías si hacen falta) y deja el proyecto listo para usarse.

Si algo falla, el instalador copia solo un **diagnóstico** al portapapeles (versión, sistema y registro de la instalación, sin datos personales). Pégalo en el chat para que te ayuden. El registro completo queda en `instalacion.log`.

Requisitos: Windows 10/11 con internet. Todo lo demás lo instala el propio `Instalar.bat` (usa `winget`).

<!-- readme-completo -->

## Requisitos

- Windows 10 u 11 con conexión a internet (para la primera instalación).
- Chrome, Edge, Brave u Opera (o Firefox) para cargar la extensión.

## Cómo funciona (diagrama)

```mermaid
flowchart LR
  A[Pagina Cifra Club] --> B[content.js lee acordes]
  B --> C[chord.js transpone/edita]
  C --> D[Interfaz en la pagina]
  E[audio.js + pitch-core.js] --> D
```

## Pruebas

`npm run prueba` (UI), `npm run prueba:movil`, `npm run prueba:captura`, `npm run prueba:firefox` (requieren `npm install` y Playwright).

## Solución de problemas

- Si `Instalar.bat` falla, pega en el chat el diagnóstico que quedó en el portapapeles (o abre `instalacion.log`).
- Vuelve a ejecutar `Instalar.bat`: es seguro repetirlo, no duplica nada.
- Si Cifra Club cambia su HTML, revisa `hydration.js` y los selectores de `content.js`.

## Diagnóstico

El instalador guarda un registro en `instalacion.log` (versión de Windows, pasos y errores) y, si algo falla, lo copia al portapapeles listo para pegar. No incluye contraseñas ni datos personales.

## Licencia

MIT, ver [`LICENSE`](LICENSE).
