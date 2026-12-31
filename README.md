# PrestaYa

Aplicación minimalista para el control personal de préstamos, abonos y clientes en pesos colombianos (COP). Diseñada con una estética **Dark-First OLED**, pensada para operar rápido desde el celular con una sola mano.

---

## Características principales

* **Dashboard en tiempo real:** Bento asimétrico con 4 métricas clave (*Recaudado hoy*, *Capital prestado*, *Por cobrar* y *Préstamos activos*), selector de fecha y lista priorizada de cobro.
* **Abono rápido en un toque:** Registro desde un *Bottom Sheet* con chips inteligentes (`Cuota`, `2x cuota`, `Liquidar`), toggle táctil `Efectivo / Transferencia` y vista previa del saldo resultante.
* **Gestión de préstamos:** Creación rápida con **cálculo mensual en vivo** (interés simple mensual, total a pagar y cuota sugerida), filtros por estado (`Activos`, `Vencidos`, `Pagados`, `Todos`) e historial editable/anulable de abonos.
* **Directorio de clientes:** Listado limpio con búsqueda por nombre o teléfono, acceso directo a llamada y WhatsApp, y protección ante archivado/eliminación cuando existen préstamos activos o historial.
* **Experiencia nativa Android:** Botón físico/gesto *Atrás* integrado (cierra modales antes de navegar), barra de estado oscura, ajuste automático de teclado y pantalla de carga sin destellos blancos.

---

## Descarga e instalación (Android)

> **Nota:** Esta aplicación se distribuye como archivo **APK** para instalación directa en dispositivos Android.

### Opción 1: Instalar el APK desde releases / enlace directo

1. Descarga el archivo `PrestaYa.apk` (o `app-debug.apk`) en tu teléfono Android.
2. Abre el archivo descargado desde las notificaciones o tu gestor de archivos.
3. Si Android lo solicita, habilita **"Instalar apps desconocidas"** para tu navegador o gestor de archivos.
4. Pulsa **Instalar** y luego **Abrir**.

### Opción 2: Instalar mediante USB (ADB)

Si tienes el APK compilado localmente y depuración USB activa en tu teléfono:

```powershell
adb install -r android\app\build\outputs\apk\debug\app-debug.apk
```

---

## Stack tecnológico

* **Frontend:** React, Vite, Tailwind CSS v4, Framer Motion, React Hook Form, Zod, Axios, Lucide Icons, Sonner.
* **Móvil:** Capacitor 9 (Android) con `@capacitor/app`, `@capacitor/keyboard`, `@capacitor/splash-screen` y `@capacitor/status-bar`.
* **Backend (API):** Node.js, Express y PostgreSQL (formato de moneda COP y fechas en zona horaria `America/Bogota`).

---

## Desarrollo local y compilación

### 1. Instalar dependencias

```powershell
npm install
```

### 2. Variables de entorno

Crea o ajusta los archivos de entorno en la raíz del proyecto:

* **`.env.development`** (pruebas locales):

  ```env
  VITE_API_URL=http://localhost:4000/api
  ```
* **`.env.production`** (URL HTTPS del backend antes de compilar el APK final):

  ```env
  VITE_API_URL=https://tu-backend-prestaya.onrender.com/api
  ```

### 3. Ejecutar en navegador

```powershell
npm run dev
```

### 4. Sincronizar y compilar el APK

```powershell
# Compilar la web y sincronizar con Android
npm run android:sync

# Generar APK Debug por consola
cd android
.\gradlew.bat assembleDebug
cd ..
```

El APK generado quedará en:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

También puedes abrir el proyecto en Android Studio para firmar un APK Release con tu *Keystore*:

```powershell
npm run android:open
```

---

## Notas de configuración

* **CORS en el backend:** Asegúrate de permitir los orígenes de Capacitor en `CORS_ORIGINS`:

  ```env
  CORS_ORIGINS=http://localhost:5173,https://localhost,capacitor://localhost,http://localhost
  ```
* **Actualización de logo / splash:** Si reemplazas `public/logo.jpeg`, vuelve a ejecutar el script generador de recursos Android antes de recompilar el APK y desinstala la versión previa en el teléfono para evitar caché del icono.

---

## Licencia

Uso personal / proyecto privado **PrestaYa**.