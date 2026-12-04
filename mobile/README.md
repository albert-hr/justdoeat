# Just Do Eat — app Android (Capacitor)

O APK é uma casca nativa que abre o site publicado (`https://justdoeat-kohl.vercel.app`).
Cada deploy na Vercel atualiza o app sem gerar APK novo. Sem internet, mostra `www/offline.html`.

## Gerar o APK de debug
Requisitos: Node, Android SDK (`ANDROID_HOME`) e JDK 21+ (o JBR do Android Studio serve).

```
cd mobile
npm install
npx cap sync android
cd android
JAVA_HOME="C:/Program Files/Android/Android Studio/jbr" ./gradlew assembleDebug
```
Saída: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

## Release (Play Store)
Crie uma keystore própria e rode `./gradlew bundleRelease`. Guarde a keystore fora do repositório.
