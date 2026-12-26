# HR Management v1.0.0 — Kotlin / Jetpack Compose Mobile App

Companion Android application for the Next.js **HR Admin Controller** backend (`src/app/api/mobile/*`).

## Project Structure

```text
Mobile App Endpoint/
├── build.gradle.kts
├── settings.gradle.kts
├── gradle.properties
└── app/
    ├── build.gradle.kts
    └── src/main/
        ├── AndroidManifest.xml
        ├── res/values/strings.xml
        └── java/com/hrmanagement/app/
            ├── MainActivity.kt
            ├── data/
            │   ├── api/
            │   │   ├── ApiClient.kt
            │   │   └── HrApiService.kt
            │   ├── local/
            │   │   └── TokenStore.kt
            │   ├── model/
            │   │   └── ApiModels.kt
            │   └── repository/
            │       └── HrRepository.kt
            ├── ui/
            │   ├── components/
            │   │   └── CommonComponents.kt
            │   ├── screens/
            │   │   ├── AttendanceAndQrScreens.kt
            │   │   ├── HelpDeskScreens.kt
            │   │   ├── HomeScreen.kt
            │   │   ├── LeaveScreen.kt
            │   │   ├── LoginScreen.kt
            │   │   └── MoreAndSecondaryScreens.kt
            │   └── theme/
            │       └── Theme.kt
            └── viewmodel/
                └── HrViewModel.kt
```

## Setup in Android Studio

1. Open `Mobile App Endpoint/` in **Android Studio** (Ladybug or newer).
2. Let Gradle sync all dependencies (Jetpack Compose, Retrofit 2, OkHttp 4, DataStore, CameraX, ML Kit Barcode Scanning, Play Services Location).
3. The app connects to the configured production API at `https://hr-manaments.vercel.app/`.
   The server URL is fixed in the app and is not shown on the Login screen.
4. Run on an Android device or emulator (`minSdk 26`, `targetSdk 35`).
