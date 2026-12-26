package com.hrmanagement.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val NavyPrimary = Color(0xFF0C2D6B)
val AccentBlue = Color(0xFF1E50A2)
val BackgroundSoft = Color(0xFFF5F7FB)
val SurfaceWhite = Color(0xFFFFFFFF)
val BorderSlate = Color(0xFFE2E8F0)
val TextPrimary = Color(0xFF0F172A)
val TextSecondary = Color(0xFF64748B)

// Semantic Status Colors
val RedBg = Color(0xFFFEE8E6)
val RedText = Color(0xFFC53030)
val YellowBg = Color(0xFFFFF8E7)
val YellowText = Color(0xFFB7791F)
val GreenBg = Color(0xFFE8F5E9)
val GreenText = Color(0xFF22543D)

private val HrLightColorScheme = lightColorScheme(
    primary = NavyPrimary,
    secondary = AccentBlue,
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
