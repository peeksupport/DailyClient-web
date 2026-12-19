# Daily Client — Website

Sitio oficial de **Daily Client** (Daily Studios).

## Estructura

```
daily-client-web/
├── index.html          # Página principal
├── terms.html          # Términos y privacidad
├── admin/
│   └── index.html      # Panel de administración
├── data/
│   └── content.json    # Contenido editable (fuente de verdad)
├── css/
│   ├── styles.css
│   └── admin.css
├── js/
│   ├── content-loader.js
│   ├── main.js
│   └── admin.js
├── assets/
│   ├── logo-white.png
│   └── logo-blue.png
└── README.md
```

## Secciones públicas

- Home / Hero
- Features
- Performance
- **Changelog**
- Partners
- **FAQ**
- Download
- **Términos y Privacidad** (`terms.html`)

## Panel de administración

URL: `/admin/` (o `admin/index.html`)

**Contraseña por defecto:** `DailyAdmin2026!`

### Cómo usar el admin

1. Entrá a `/admin/` e iniciá sesión.
2. Editá Sitio, Partners, Changelog, FAQ, Features.
3. Pulsá **Exportar JSON** o **Guardar cambios**.
4. Reemplazá `data/content.json` en el repositorio con el archivo descargado.
5. Commit + push → la web se actualiza en Render / GitHub Pages.

> Hosting estático: el admin **no escribe en el servidor**. El flujo Export → commit es el método correcto y versionado.

### Seguridad del admin

- Hash SHA-256 de la contraseña (localStorage)
- Rate limit: 5 intentos → bloqueo 15 min
- Sesión 2 horas (sessionStorage)
- Página admin con `noindex, nofollow`
- CSP, nosniff, frame-ancestors none en todo el sitio
- Escape de HTML al renderizar contenido dinámico

**Importante:** en un sitio 100% estático, cualquier “login” del front es disuasorio, no un vault. No subas secretos reales al repo. Para auth real más adelante usá un backend (Supabase, Cloudflare Access, etc.).

## Deploy

### GitHub Pages
1. Subí el repo
2. Settings → Pages → branch `main` / root

### Render
1. New → Static Site
2. Publish directory: `.`
3. (Opcional) Headers de seguridad en `render.yaml` o panel de Render

### Dominio
CNAME al servicio de hosting.

## Cambiar contraseña del admin

Desde el panel → pestaña **Seguridad** → nueva contraseña (mín. 8 caracteres).  
Se guarda hasheada solo en **tu navegador**. Otros admins en otros equipos siguen con la default hasta que también la cambien, o hasta que implementes backend.

---

Hecho por **Daily Studios**
