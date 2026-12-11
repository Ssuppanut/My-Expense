<div align="center">

<img src="../public/icon.svg" alt="My Expense" width="96" height="96" />

# My Expense

**¿En qué se me fue el dinero este mes?** Un registro de gastos rápido y privado que funciona sin conexión, en el móvil o en el navegador.

[**Abrir la app**](https://expense-bill.vercel.app) · [Informar de un error](https://github.com/Ssuppanut/My-Expense/issues) · [Privacidad](https://expense-bill.vercel.app/privacy)

[English](../README.md) · [ไทย](README.th.md) · [Deutsch](README.de.md) · **Español** · [Français](README.fr.md) · [Bahasa Indonesia](README.id.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Português](README.pt.md) · [中文](README.zh.md)

</div>

<p align="center">
  <img src="screenshots/dashboard-light.png" alt="Resumen mensual" width="19%" />
  <img src="screenshots/quick-add.png" alt="Añadir con calculadora" width="19%" />
  <img src="screenshots/transactions.png" alt="Gastos agrupados por día" width="19%" />
  <img src="screenshots/bills.png" alt="Facturas y suscripciones" width="19%" />
  <img src="screenshots/dashboard-dark.png" alt="Tema oscuro" width="19%" />
</p>

## Qué es

My Expense es una app pequeña para quien quiere saber a dónde va su dinero sin hojas de cálculo, cuentas ni anuncios. Escribes el importe, tocas una categoría y listo. El resumen muestra el mes de un vistazo.

Todo se guarda **en tu dispositivo**. No hay registro ni un servidor que guarde tus datos. Las copias de seguridad son opcionales y las controlas tú.

## Funciones

- **Anota un gasto en segundos.** Escribe el importe en un teclado propio y toca una categoría para guardarlo. El teclado también es una calculadora (`+ - × ÷`), por ejemplo `65 + 35 × 2`. Un nombre opcional sugiere nombres anteriores y su categoría.
- **Resumen mensual.** Un gráfico de anillo con el total del mes en el centro, el cambio frente al mes anterior, una lista de categorías ordenada, un gráfico del ritmo de gasto, destacados y los últimos movimientos. Cambia de mes con las flechas.
- **Lista de gastos.** Agrupada por día, con búsqueda, filtros por categoría, edición, borrado con Deshacer y "Vaciar este mes" con Deshacer.
- **Facturas y suscripciones.** Mensuales o anuales, con fecha de fin opcional, pausa y reanudación, una lista de vencimientos y un resumen de costes fijos. Cada factura se registra sola como gasto en su fecha de vencimiento, y "Completar cargos pasados" repara los meses anteriores.
- **Tus propias categorías.** Edita las predeterminadas o crea otras con icono y color.
- **Copia y traslado.** Exporta e importa una copia JSON (en el móvil se abre el menú de compartir), importa y exporta CSV, y recibe un recordatorio suave a los 30 días. También puedes conectar **Google Drive** para guardar una copia en una carpeta oculta que solo esta app puede leer.
- **Para todo el mundo.** 10 idiomas y 20 monedas de visualización que siguen a tu dispositivo por defecto, tema claro, oscuro o automático, hojas inferiores en el móvil y menús con un calendario grande en el escritorio.
- **Funciona sin conexión.** Es una PWA: tras la primera visita todo funciona sin internet y se puede instalar como una app normal.

## Cómo usarla

### En el navegador

Abre **<https://expense-bill.vercel.app>**. Para echar un vistazo, toca "Cargar datos de ejemplo" en el resumen vacío.

### Instalar en el móvil o el ordenador

- **iPhone o iPad (Safari):** Compartir y luego **Añadir a pantalla de inicio**
- **Android (Chrome):** menú y luego **Instalar app** (o **Añadir a la pantalla de inicio**)
- **Escritorio (Chrome o Edge):** el icono de instalar en la barra de direcciones

### Ejecutar tu propia copia

Puedes clonarlo y usarlo enseguida. Necesitas Node.js 20.19+ o 22.12+ y npm.

```bash
git clone https://github.com/Ssuppanut/My-Expense.git
cd My-Expense
npm install
npm run dev
```

Abre <http://localhost:5173>. Para publicar tu copia, ejecuta `npm run build` y sube la carpeta `dist/` a cualquier alojamiento estático (Vercel, Netlify, Cloudflare Pages, GitHub Pages, etc.). Haz que todas las rutas vuelvan a `index.html`, como hace `vercel.json` en Vercel.

### Google Drive en tu propio dominio

El inicio de sesión de Google está ligado a las direcciones registradas en Google Cloud, así que el botón de Drive en otro dominio necesita tu propio client ID. Todo lo demás funciona sin él.

1. En Google Cloud, activa la **Google Drive API** y crea un **OAuth client ID** de tipo "Aplicación web".
2. Añade la dirección de tu sitio (y `http://localhost:5173` para desarrollo) en **Orígenes de JavaScript autorizados**.
3. En la pantalla de consentimiento, añade el ámbito `https://www.googleapis.com/auth/drive.appdata`.
4. Pon el client ID en un archivo `.env.local`: `VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com`

## Tus datos y la privacidad

- Los datos viven en el IndexedDB de tu navegador en este dispositivo. Si borras los datos del navegador o cambias de móvil, se pierden, así que haz copias.
- La app no tiene analítica, anuncios ni cuentas. No se envía nada a ningún sitio salvo que conectes Google Drive.
- Con Drive, la app solo pide el permiso `drive.appdata`: un archivo de copia en una carpeta oculta. No puede ver tus otros archivos de Drive. Puedes desconectar cuando quieras.
- Los datos se guardan por dirección, así que una copia en otro dominio empieza vacía hasta que restaures una copia de seguridad.

La política completa está en [/privacy](https://expense-bill.vercel.app/privacy).

## Para desarrolladores

La estructura del código, el modelo de datos, los scripts, las pruebas y cómo añadir un idioma están en el [README en inglés](../README.md#for-developers) y en [DECISIONS.md](../DECISIONS.md).

## Traducciones

La app y esta página están en 10 idiomas. Todas las traducciones las escribió un asistente de IA y necesitan revisión de hablantes nativos. Los pull requests que mejoren una traducción son muy bienvenidos.
