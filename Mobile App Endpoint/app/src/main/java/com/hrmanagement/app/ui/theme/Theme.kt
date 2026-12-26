package com.hrmanagement.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val NavyPrimary = Color(0xFF0A2463)
val AccentBlue = Color(0xFF1D4ED8)
val SkyAccent = Color(0xFF0EA5E9)
val BackgroundSoft = Color(0xFFF4F7FB)
val SurfaceWhite = Color(0xFFFFFFFF)
val BorderSlate = Color(0xFFE2E8F0)
val TextPrimary = Color(0xFF0F172A)
val TextSecondary = Color(0xFF64748B)

// Semantic Status Colors
val RedBg = Color(0xFFFEE2E2)
val RedText = Color(0xFFDC2626)
val YellowBg = Color(0xFFFEF3C7)
val YellowText = Color(0xFFD97706)
val GreenBg = Color(0xFFDCFCE7)
val GreenText = Color(0xFF15803D)
val BlueSoftBg = Color(0xFFEFF6FF)

private val HrLightColorScheme = lightColorScheme(
    primary = NavyPrimary,
    secondary = AccentBlue,
    tertiary = SkyAccent,
    background = BackgroundSoft,
    surface = SurfaceWhite,
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = TextPrimary,
    onSurface = TextPrimary,
    outline = BorderSlate
)

@Composable
fun HrManagementTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = HrLightColorScheme,
        content = content
    )
}
