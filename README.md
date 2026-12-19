# Daily Client — sitio web

Sitio estático (HTML + CSS + JS, sin dependencias ni build). Idiomas: ES / EN. Temas: oscuro / claro.

## Estructura

```
index.html            Página principal
terms.html            Términos y privacidad (ES/EN)
admin/index.html      Panel de edición de contenido
data/content.json     Contenido editable (fuente de verdad)
css/styles.css        Estilos del sitio público
css/admin.css         Estilos del panel
js/theme-init.js      Aplica tema e idioma guardados antes de pintar
js/i18n.js            Textos fijos de la interfaz (ES/EN)
js/content-loader.js  Lee content.json y pinta las secciones
js/content-fallback.js Copia de content.json para abrir el sitio sin servidor
js/main.js            Navegación, tema, idioma, descarga, pestañas
js/admin.js           Lógica del panel
assets/               Logos e iconos
```

## Qué se edita y dónde

- **Textos de contenido** (titular, funciones, FAQ, cambios, descarga, enlaces): `data/content.json` o el panel `/admin/`.
- **Textos fijos de la interfaz** (menú, botones, pie): `js/i18n.js`.
- **Enlace de descarga**: `site.downloadUrl`. Mientras sea `#`, el botón avisa que aún no está disponible.
- **Discord / X**: `site.discord` y `site.twitter`. Si valen `#`, los enlaces se ocultan.
- **Capturas**: la vista previa del inicio se arma con `gallery`: una pestaña por captura (el título es el nombre de la pestaña), en el orden de la lista. Se editan desde el panel (pestaña Galería): subir, cambiar, reordenar y eliminar. Las imágenes subidas se comprimen solas y van dentro de `content.json`; también puedes poner archivos en `assets/screenshots/` y usar la ruta.
- Si `gallery` está vacía, el inicio muestra una maqueta HTML ilustrativa (en `index.html`, dentro de `#showcase-mock`).

## Panel de administración

URL: `/admin/`. Contraseña inicial: `DailyAdmin2026!` (ya no aparece en la pantalla de login; cámbiala desde la pestaña Seguridad).

1. Edita el contenido y pulsa **Exportar JSON**: descarga `content.json` y `content-fallback.js`.
2. Reemplaza `data/content.json` y `js/content-fallback.js` en el repositorio.
3. Commit + push.

El panel no escribe en el servidor. La contraseña se valida solo en el navegador, así que no sustituye a una autenticación real.

## Probar en local

```
python3 -m http.server 8000
```

Abre http://localhost:8000. Si abres `index.html` con doble clic también funciona, usando `content-fallback.js`.
