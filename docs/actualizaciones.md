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

Requiere Java 17, el SDK de Android y la carpeta `.finanzas-firma` del usuario de Windows, que está **fuera del repositorio**: contiene la llave de firma, su clave y el script de compilación. Aquí sí se usa el archivo `.env`.

```powershell
npx expo prebuild --platform android
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\.finanzas-firma\compilar-apk.ps1"
```

- `prebuild` vuelve a crear la carpeta `android` y cambia los comandos `android` e `ios` de `package.json`: descarta ese cambio.
- La APK queda en `dist/finanzas-personales.apk` y se instala encima de la anterior.
- **Guarda una copia de `.finanzas-firma` en un lugar seguro.** Sin esa llave no se puede actualizar la app instalada: habría que desinstalarla.
- No uses la APK de `eas build` sobre esta: se firma con otra llave.
