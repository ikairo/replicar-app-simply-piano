# replicar-app-simply-piano

**Marfil**: app web para aprender piano, con nombre, diseño, lecciones y arreglos propios. Incluye 22 lecciones, 16 obras de dominio público, guía para teclados de 61 teclas, entrenador de lectura y oído, y piano libre. No está afiliada a Simply Piano.

## Uso

No necesita compilación ni dependencias:

```
python3 -m http.server 8000
```

Abre http://localhost:8000. El micrófono requiere `localhost` o HTTPS.

## Archivos

- `index.html`, `style.css`: página y estilos
- `data.js`: lecciones, obras y lector de la notación
- `app.js`: sonido, teclado, micrófono, práctica y pantallas
- `manifest.webmanifest`, `sw.js`, `icon-*.png`: instalación con ícono y uso sin conexión
- `check.js`: comprueba que cada compás cuadre (`node check.js`)
