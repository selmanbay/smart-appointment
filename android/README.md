# android

Kotlin customer app. Planned for after the web MVP (ADR-0005). No code yet.

## Demo APK (Capacitor shell, ADR-0021)

Until the native app exists, the demo APK wraps the web client. Its native project is
`web/android/`, not this folder. It needs Node 24 or later, Android SDK Platform 37 and
`ANDROID_HOME` pointing at the SDK.

```bash
cd web
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleDebug   # app/build/outputs/apk/debug/app-debug.apk
```

Start the stack (`make up`) with `http://localhost` in `CORS_ALLOWED_ORIGINS`, then on the emulator:

```bash
adb reverse tcp:8080 tcp:8080   # again after every emulator start
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Set the emulator to the organization's time zone; the app shows times in the device time zone.

## Planned stack

- Kotlin 2.x, Jetpack Compose, Gradle wrapper + `gradle/libs.versions.toml`
- Retrofit + kotlinx.serialization, Hilt
- Firebase Cloud Messaging (push)

## Scope (first release)

Sign in / sign up, book appointment (UC-3), my appointments, cancel and reschedule (UC-4, 5, 6), feedback (UC-7), push notifications.

## Folder layout (ADR-0009)

```text
app/src/
  main/java/com/smartappointment/android/<feature>/         code
  test/java/com/smartappointment/android/<feature>/         local unit tests (JUnit)
  androidTest/java/com/smartappointment/android/<feature>/  instrumented UI tests (Compose testing)
```

## Notes

- Backend address from the emulator: `http://10.0.2.2:8080`.
- `app/google-services.json` is never committed; get it from the team.
- Android does not run in Docker; open it in Android Studio.
