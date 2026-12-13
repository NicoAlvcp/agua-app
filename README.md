# 💧 App "Hora de tomar agua" — compilación en la nube

App **Android nativa** que envía una notificación **cada 2 horas** con un apodo
aleatorio de comida/postre (115 en total): *"Es hora de tomar agua cupcake"*,
*"Es hora de tomar agua pizza"*, etc.

- ✅ Funciona con el teléfono **bloqueado** y **sin internet** (notificación local).
- ✅ Se reprograma sola tras reiniciar el teléfono.
- ✅ **No necesitas instalar Android Studio ni 10 GB en tu PC**: GitHub compila
  el `.apk` por ti en la nube y tú solo descargas el archivo final (~15 MB).
- ⚠️ Tras instalarla hay que **abrirla una vez** para conceder el permiso de
  notificaciones (obligatorio en Android para cualquier app).

---

## Cómo generar el `.apk` SIN instalar nada pesado

### Paso 1 — Crea una cuenta en GitHub (gratis)
Ve a https://github.com y regístrate (o inicia sesión si ya tienes).

### Paso 2 — Crea un repositorio
1. Arriba a la derecha: **+ → New repository**.
2. Nombre: por ejemplo `agua-app`.
3. Puede ser **Private** (privado, solo tú). Pulsa **Create repository**.

### Paso 3 — Sube estos archivos
En tu repo nuevo: **Add file → Upload files**.

Arrastra **el contenido de esta carpeta** (no la carpeta en sí), es decir:
- la carpeta `lib/`
- la carpeta `.github/`  ← importante, lleva el que compila
- la carpeta `tools/`
- la carpeta `assets/`  ← lleva el icono de botella
- el archivo `pubspec.yaml`

> Nota: al arrastrar las carpetas, GitHub conserva las rutas (incluida
> `.github/workflows/build-apk.yml`). Si tu navegador no deja arrastrar
> carpetas, créalas a mano con **Add file → Create new file** y escribe la ruta
> completa en el nombre, p. ej. `.github/workflows/build-apk.yml`.

Luego, abajo, pulsa **Commit changes**.

### Paso 4 — Espera a que compile
1. Ve a la pestaña **Actions** del repo.
2. Verás un trabajo llamado **"Build APK"** ejecutándose (círculo amarillo).
3. Tarda unos **5–10 minutos**. Cuando salga el ✅ verde, está listo.
   (Si prefieres lanzarlo a mano: en **Actions → Build APK → Run workflow**.)

### Paso 5 — Descarga el APK
1. Entra en la ejecución que terminó en ✅.
2. Abajo, en **Artifacts**, descarga **`agua-apk`** (se baja un `.zip`).
3. Descomprime el `.zip`: dentro está **`app-release.apk`**.

### Paso 6 — Instálalo / envíalo
- Para ti: pasa el `.apk` a tu móvil y ábrelo para instalar.
- Para otra persona (otra ciudad): **envíale el `.apk`** por WhatsApp, correo o
  Drive. Al abrirlo, Android pedirá permitir **"instalar apps de orígenes
  desconocidos"**: se acepta y se instala. No hace falta cable ni PC.

### Paso 7 — Primer arranque (una sola vez)
1. Abre la app.
2. Acepta el permiso de **notificaciones**.
3. Si pide permiso de **alarmas exactas**, concédelo.
4. Pulsa **"Probar notificación ahora"** para comprobar que va.
5. Recomendado: **Ajustes → Batería → quitar optimización/ahorro de batería**
   para esta app, así el sistema no la "duerme".

¡Listo! A partir de ahí llega sola cada 2 horas. 💧

---

## Qué hay en esta carpeta
| Archivo | Para qué |
|---|---|
| `lib/main.dart` | Código de la app + los 115 apodos. |
| `pubspec.yaml` | Dependencias. |
| `.github/workflows/build-apk.yml` | Receta que compila el APK en la nube. |
| `tools/patch_android.py` | Inyecta permisos y ajustes al compilar (automático). |
| `tools/make_icon.py` | Genera el icono de botella (ya ejecutado). |
| `assets/icon.png` | Icono de botella de agua (con fondo). |
| `assets/icon_fg.png` | Icono adaptativo (botella sin fondo). |

## Cambiar el icono
Las imágenes están en `assets/`. Si quieres otro diseño, reemplaza
`assets/icon.png` (1024×1024) por el tuyo y vuelve a subirlo; al recompilar,
el nuevo icono se aplica solo.

## Cambios fáciles
- **Apodos:** edita la lista `kApodos` en `lib/main.dart`.
- **Intervalo:** en `lib/main.dart` cambia `Duration(hours: 2)`.
- Tras cualquier cambio, vuelve a subirlo a GitHub y se recompila solo.

## Nota
El APK se firma con la clave de depuración (suficiente para instalarlo así,
"sideload"). No sirve para publicar en Google Play, pero sí para usarlo y
compartirlo directamente, que es lo que buscamos.
