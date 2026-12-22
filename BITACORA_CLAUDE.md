# Bitácora de Claude · Acordes+ (tono y pitch del video)

PARA RETOMAR: leer este archivo completo. La sección **EN CURSO** dice qué sigue.
Marcar cada paso con [x] y su resultado al terminarlo.

## Encargo (4-dic-2026)
El usuario pidió que Acordes+ haga lo de la extensión del TikTok https://vt.tiktok.com/ZSstxK95b/
(= "Key Detector – Musical Key & BPM Finder", Chrome Web Store):
- detectar la tonalidad (key) de la canción del video de YouTube (y BPM);
- subir/bajar el pitch ("speech" = pitch) de la canción, en semitonos;
- (extra) velocidad sin cambiar el tono.
Debe funcionar en Chrome, Firefox PC y Firefox Android, y probarlo en los tres.

Nota: el mensaje también decía "sigue Downloads\instrucciones finales": esos videos son de los tableros THD,
trabajo TERMINADO el 29-nov y reemplazado por rondas posteriores (ver Downloads\cables\...\BITACORA_CLAUDE.md). No se rehizo.

## Diseño
- `audio.js`: content script en frames de YouTube (youtube.com/watch y /embed, all_frames) — Cifra Club muestra el video en iframe de YouTube.
  - Captura `<video>` con WebAudio (createMediaElementSource).
  - Tonalidad: cromagrama (AnalyserNode FFT) + perfiles Krumhansl-Schmuckler (24 tonos). BPM: autocorrelación de energía de onsets.
  - Pitch: AudioWorklet granular (2 lecturas con crossfade); respaldo ScriptProcessor si el worklet no carga.
  - Velocidad: video.playbackRate con preservesPitch=true.
- Comunicación Cifra Club ↔ iframe: window.postMessage con etiqueta `acordesplus-audio`.
- Panel de Cifra Club: sección "Audio del video": Detectar tono, Tono −/+, Velocidad, botón "Pasar a los acordes".
- En youtube.com directo: mini panel flotante propio.

## Pasos
- [x] Analizar TikTok (video-analyzer).
- [x] Revisar video de Cifra Club: al clic en la miniatura ▶ (arriba der.) crea `iframe` https://www.youtube.com/embed/<id>?enablejsapi=1&autoplay=1. Antes del clic NO hay iframe. Prueba: pruebas/explora_video3.js.
- [x] pitch-core.js (worklet+respaldo), audio.js (motor en frames YouTube + mini panel en youtube.com), audio-ui.js (controles compartidos), content.js (sección .ausec, transponerTodo, mensajes; respaldo dist/content_v120.js.bak).
- [x] UI en panel Cifra Club + mini panel YouTube (popup sin cambios).
- [x] manifest 1.3.0.
- [ ] Prueba Chrome (Playwright headed + --load-extension).
- [ ] Prueba Firefox PC (selenium + installAddon).
- [ ] Firefox Android: gecko_android ya 142; probar si hay emulador/adb, si no, revisar compatibilidad.
- [ ] dist (zip/xpi), README, memoria, GitHub (repo acordes-plus).

## TERMINADO (5-dic-2026)
- Chrome PC (pruebas/t_audio.js): Tempo Perdido -> Em, 94 BPM (Cifra Club dice 93), "coincide con la cifra"; pitch, velocidad, acordes siguen al audio OK.
- Firefox PC (pruebas/ff_audio.js): Em, 94 BPM, AudioWorklet OK, playbackRate 0.95 con preservesPitch.
- Teléfono: Chrome angosto (t_audio.js "" movil) y Firefox angosto con UA Android (ff_audio.js "" movil): Em, 94 BPM, pitch +2 -> F#m.
  Sin dispositivo Android real. En el teléfono el sitio a veces cierra el video solo: la extensión desactiva botones y pide reabrirlo.
  Con miniatura abierta por JS (sin toque real) Firefox bloquea autoplay: la extensión NO conecta el audio (correcto, evita video mudo).
- youtube.com (pruebas/t_youtube.js): botón ♯ Tono, Em 94 BPM, −½ -> Ebm, 105%. El "Se produjo un error" del reproductor también sale SIN la extensión
  (t_youtube_sin.js): es YouTube bloqueando el navegador automatizado.
- Anuncios: con `.ad-showing` no se analiza (antes detectaba el tono del anuncio). En Firefox limpio salen varios anuncios seguidos.
- dist/acordes-plus-1.3.0.zip y .xpi. README local y del repo actualizados.
- Repo repos-github/acordes-plus: commit LOCAL 84eeca1. El `git push` y el Release v1.3.0 los NEGÓ el clasificador de permisos: falta que el usuario lo apruebe
  (luego: git push origin main + Release v1.3.0 con los .zip/.xpi vía API, ver memoria project-repos-extensiones).

## v1.4.0 (5-dic-2026): audio solo desde el ícono + interfaz nueva — TERMINADO
Pedido: "que se abra solamente cuando le pida al ícono de la extensión, no quiero que esté ahí flotando (ruido visual); mejora la interfaz".
- audio.js: se quitó el mini panel flotante de youtube.com; ahora escucha `runtime.onMessage {tipo:'ccx-audio', cmd}` y contesta `{sitio:'youtube', estado}`.
  Un anuncio ya no borra lo detectado (solo se reinicia si cambia el id del video).
- content.js: se quitó la sección `.ausec` del panel; queda solo el puente con el iframe y `ordenAudio()` para el menú
  (`accion: transponer | sigue | guardar`, contesta `{sitio:'cifra', estado, tonoCifra, sigue, iframe}`).
- popup.html/js/css: pestañas "Audio del video" / "Acordes" en Cifra Club; en YouTube solo audio. Consulta cada 500 ms con `frameId: 0`.
  `popup.html?prueba` = usa la primera pestaña que conteste (solo para pruebas automáticas).
- audio-ui.js rediseñado: tarjeta con tono grande, anillo de seguridad, chips (BPM, "Suena en…", alternativa), ecualizador al escuchar,
  barra de velocidad. La comparación con la cifra sale ya durante el análisis si seg ≥ 12 y seguridad ≥ 80 %.
- manifest 1.4.0 (audio-ui.js ya no se inyecta en páginas). dist/acordes-plus-1.4.0.zip/.xpi. Respaldos v1.3.0 en Tools\_respaldos_acordes.
- Pruebas: pruebas/t_popup_audio.js (Chrome; abre el menú en otra ventana por CDP Target.createTarget) y pruebas/ff_popup_audio.js
  (Firefox; geckodriver `--allow-system-access` + contexto chrome para cargar moz-extension://). Las de v1.3.0 se movieron a _respaldos_acordes/pruebas_v130.
  Resultados: Chrome YouTube Em 94 BPM; Chrome Cifra Em 93 BPM, acordes siguen; Chrome teléfono Em 94 BPM "coincide con la cifra";
  Firefox Cifra Em 94 BPM, worklet, rate 0.9; Firefox YouTube: menú, pitch y velocidad OK, pero anuncios reales de 60 s impidieron ver la tonalidad.
- Repo acordes-plus: commit LOCAL a9ae17b (sobre 84eeca1). Push y Releases v1.3.0/v1.4.0 siguen pendientes de aprobación.
