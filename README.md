# Cares Play: Combina 3

Juego de combinar fichas para Android, con 100 niveles. Funciona sin internet.

![Portada](ficha-play-store/grafico-destacado-1024x500.png)

## Qué hay aquí

- `app/src/main/assets/www`: el juego (HTML, CSS y JavaScript).
- `app/src/main/java`: la app de Android que lo muestra.
- `ficha-play-store`: ícono, portada, capturas y textos para Play Store.
- `privacidad`: la política de privacidad.

## Abrirlo

Abre esta carpeta con Android Studio. Usa Android SDK 36 y Java 17 o superior.

## Sacar una versión nueva

1. Cambia el juego en `app/src/main/assets/www`.
2. Sube `versionCode` y `versionName` en `app/build.gradle`.
3. Crea `clave.properties` en esta carpeta, con tu clave de subida:

   ```
   archivo=ruta/a/clave-de-subida-cares-play.jks
   contrasena=TU_CONTRASEÑA
   alias=caresplay
   ```

4. Ejecuta `./gradlew bundleRelease`. El paquete queda en `app/build/outputs/bundle/release`.

`clave.properties` y el archivo `.jks` no se suben a GitHub. Guárdalos en dos lugares seguros.

El nombre del paquete, `com.carlosrestrepodev.caresplay`, es provisional hasta que Google Play lo acepte.

## Licencia

Todos los derechos reservados. Lee [LICENSE](LICENSE) y [AVISOS-DE-TERCEROS.md](AVISOS-DE-TERCEROS.md).
