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
3. On the Login screen (or **More → Server URL**), set the backend Base URL:
   - Android Emulator: `http://10.0.2.2:3000/` (default)
   - Vercel Production: `https://<your-project>.vercel.app/`
4. Run on an Android device or emulator (`minSdk 26`, `targetSdk 35`).
