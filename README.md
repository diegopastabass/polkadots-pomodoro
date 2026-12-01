# Polkadots Pomodoro

Temporizador pomodoro pixel art (React + Tailwind v4 + Firebase) con amigos que se **regalan cosas canjeables por tiempo de estudio**.

- **Pomodoro**: foco / descanso / descanso largo, tareas, estadísticas, meta diaria, racha, sonidos 8-bit, notificaciones, pantalla completa y atajos de teclado.
- **Perfil**: cada usuario elige un `@usuario` único, un avatar entre 71 animales pixel art (gatos, perros, mar, bosque y granja, selva y fantasía) y, por separado, el color de fondo del avatar.
- **Amigos**: buscas a alguien por su `@usuario` exacto y le envías una solicitud. Nadie puede listar a los usuarios ni ver sus correos.
- **Actividad**: tus amigos que están estudiando o en descanso aparecen en color y animados, con el tiempo restante y su tarea. Los inactivos se ven en gris con “zzz”.
- **Estados**: cada uno puede escribir un texto breve (hasta 80 caracteres), que aparece como globo en la actividad. El tuyo se edita tocándolo.
- **Chat**: conversación simple entre amigos, en tiempo real, con aviso de mensajes sin leer. Cada uno puede borrar sus propios mensajes.
- **Estudio en conjunto**: si tus sesiones de foco y las de un amigo se solapan al menos 10 minutos el mismo día, se publica una felicitación automática en su chat. Los días se acumulan como una racha que no exige estudiar a diario: sigue viva mientras el siguiente estudio en conjunto llegue dentro de 7 días. Se muestra como 🔥 N en el chat, junto con el total.
- **Ranking**: en Stats compites con tus amigos por minutos estudiados hoy, esta semana (desde el lunes) o este mes. Hay podio para los tres primeros, y el primer lugar lleva el distintivo **☝️🤓** en la esquina de su avatar. Se calcula a partir de las sesiones ya validadas por las reglas, así que no se puede inflar.
- **Regalos**: le envías a un amigo algo (“Helado doble”) que podrá canjear cuando estudie X tiempo. Su progreso se ve como objetivo en el timer.
- **Moderación** (`diego.vilches@mayor.cl`, con correo verificado): ve todos los regalos y usuarios, elimina o revierte regalos, revisa la actividad y bonifica o descuenta tiempo.

## Cómo funcionan el saldo y los regalos

`saldo = minutos estudiados − minutos gastados en regalos canjeados`

- Cada pomodoro de foco completado suma sus minutos. Si terminas el foco antes (botón ⏭), se guardan los minutos enteros que alcanzaste a hacer.
- **Enviar**: solo a amigos, y el costo del regalo no puede superar tu saldo disponible. Ejemplo: estudiaste 2h y canjeaste un regalo de 30m, así que puedes enviar regalos de hasta 1h30. Enviar no descuenta tu saldo.
- **Canjear**: quien lo recibe lo canjea con su propio saldo, y el regalo pasa a **Canjeado**. Quien lo envió lo marca como **Entregado**. Mientras siga disponible, quien lo envió puede editarlo o retirarlo.
- `firestore.rules` impide hacer trampa: el saldo solo cambia junto a una sesión o un canje dentro del mismo batch; una sesión de N minutos solo se acepta si pasaron al menos N minutos reales (hora del servidor) desde la anterior; y los topes de amistad y saldo se validan en el servidor.

## Puesta en marcha

```bash
git clone git@github.com:diegopastabass/polkadots-pomodoro.git
cd polkadots-pomodoro
npm install
cp .env.example .env.local   # rellena las credenciales
npm run dev
```

### Configuración de Firebase (una sola vez)

1. Crea un proyecto en <https://console.firebase.google.com>.
2. **Authentication → Método de acceso**: habilita *Correo/contraseña* y *Google*.
3. **Firestore Database**: créala en modo producción. Las reglas se suben con el deploy.
4. **Configuración del proyecto → Tus apps → Web**: registra una app y copia la config en `.env.local`.
5. Pon el ID del proyecto en `FIREBASE_PROJECT_ID` (`.env.local`) y en `.firebaserc`.
6. Si usas un dominio propio, agrégalo en **Authentication → Configuración → Dominios autorizados**.

Basta con el plan gratuito Spark: no se usan Cloud Functions.

## Deploy desde terminal

Elige una opción para autenticarte:

- **Sesión personal**: `npx firebase login`
- **Cuenta de servicio**: descarga una clave JSON (Google Cloud → IAM → Cuentas de servicio), guárdala como `service-account.json` en la raíz (ya está en `.gitignore`) y pon `GOOGLE_APPLICATION_CREDENTIALS=./service-account.json` en `.env.local`.

Luego:

```bash
npm run deploy          # build + hosting + reglas e índices
npm run deploy:hosting  # solo la web
npm run deploy:rules    # solo firestore.rules / índices
```

## Desarrollo local con emuladores

Requiere Java 21 o superior (`JAVA_HOME`).

```bash
npm run emulators   # Auth :9099, Firestore :8080, UI :4000
npm run dev:emu     # la app apuntando a los emuladores
npm run test:rules  # pruebas de firestore.rules
```

En el emulador, para tener una cuenta de moderación, crea `diego.vilches@mayor.cl` y márcala como verificada desde la UI (<http://127.0.0.1:4000/auth>), o entra con Google, que en el emulador marca el correo como verificado.

## Avatares

Son los emoji de animales de [Noto Emoji](https://github.com/googlefonts/noto-emoji) (Google, Apache-2.0), guardados en `src/assets/avatars/`. En el navegador se rasterizan a 20×20 px y se escalan con `image-rendering: pixelated` para el look pixel art. El distintivo ☝️🤓 del primer lugar del ranking también son emoji de Noto (`src/assets/badge/`), pixelados igual.

Para agregar o quitar animales, edita la lista en `scripts/build-avatars.mjs` (ids de Noto) y en `src/lib/avatars.ts` (nombre y categoría), y ejecuta `node scripts/build-avatars.mjs`. No cambies los ids existentes, porque los perfiles guardan el id.

## Atajos

| Tecla | Acción |
| --- | --- |
| Espacio | Empezar / pausar |
| R | Reiniciar fase |
| N | Terminar / saltar fase |
| F | Pantalla completa |
| M | Silenciar |
| 1 · 2 · 3 | Foco · descanso · descanso largo |

## Estructura

```
src/
  context/    Auth, tema, ajustes, motor del pomodoro, toasts
  services/   Escrituras a Firestore (sesiones, vales, tareas)
  hooks/      Suscripciones en tiempo real, estadísticas, pantalla completa
  components/ UI pixel (Card, Button, ProgressBar, Modal…), Timer, Tareas, Vale
  pages/      Login, Bienvenida, Timer, Regalos, Amigos, Stats, Ajustes, Admin
firestore.rules         Seguridad y antitrampa
scripts/deploy.sh       Deploy usando .env.local
```

Colecciones: `users` (privado, saldo; sus `sessions` las leen también los amigos, para el ranking), `profiles` (público: @usuario, avatar, estado, actividad), `usernames` (registro único), `friendships` (`uidA_uidB`), `chats/{uidA_uidB}` (resumen, leídos y días de estudio en conjunto) con sus `messages`, y `vouchers` (regalos).

Para cambiar el correo de moderación, edítalo en `firestore.rules` (`isAdmin`) y en `VITE_ADMIN_EMAIL`.

## Repositorio

<https://github.com/diegopastabass/polkadots-pomodoro>

`.env.local`, las claves de cuentas de servicio y `dist/` están en `.gitignore`, así que no se suben.

## Créditos

- Iconos: [pixelarticons](https://pixelarticons.com) (MIT)
- Avatares: [Noto Emoji](https://github.com/googlefonts/noto-emoji) (Apache-2.0)
- Fuentes: Press Start 2P y VT323 (OFL) vía Fontsource
