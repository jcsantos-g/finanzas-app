# Actualizaciones y APK

La app busca cambios al abrirse y al volver a primer plano, los descarga y avisa en Inicio. Se aplican al tocar **Actualizar ahora** o la próxima vez que se abra. Usa `expo-updates` con el canal `preview`.

## ¿Publicar o generar una APK?

| Cambio | Qué hacer |
|---|---|
| Pantallas, textos, reglas, cálculos, imágenes | Publicar |
| Librería con código nativo, versión de Expo, permisos, ícono, nombre o `plugins` de `app.json` | APK nueva |

**Regla obligatoria:** con cada APK nueva se sube `version` y `android.versionCode` en `app.json`. Una actualización solo llega a las APK con la misma `version`; si se cambia algo nativo sin subirla, la app instalada puede fallar.

## Publicar una actualización

Solo la primera vez: `npx eas-cli@latest login` y revisar que el entorno `preview` tenga `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY`:

```bash
npx eas-cli@latest env:list preview
```

**Al publicar no se usa el archivo `.env`**, solo ese entorno. Si faltan, la app actualizada no podrá conectarse.

```bash
npm run publicar -- --message "Qué cambió"
```

Las migraciones de Supabase no se publican con esto: se aplican antes, aparte.

## Generar la APK en la computadora

Requiere Java 17 y el SDK de Android (`ANDROID_HOME`). Aquí sí se usa el archivo `.env`.

```bash
npx expo prebuild --platform android   # vuelve a crear la carpeta android
cd android
./gradlew assembleRelease
```

`prebuild` cambia los comandos `android` e `ios` de `package.json`: descarta ese cambio.

Queda en `android/app/build/outputs/apk/release/app-release.apk`. Se instala encima de la anterior solo si se firma con la misma llave (`android/app/debug.keystore`).
