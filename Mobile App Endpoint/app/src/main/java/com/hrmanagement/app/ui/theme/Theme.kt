package com.hrmanagement.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

val LocalIsDarkTheme = compositionLocalOf { false }

val NavyPrimary = Color(0xFF0A2463)
val AccentBlue = Color(0xFF1D4ED8)
val SkyAccent = Color(0xFF0EA5E9)

val BackgroundSoft: Color
    @Composable get() = if (LocalIsDarkTheme.current) Color(0xFF0B1120) else Color(0xFFF4F7FB)

val SurfaceWhite: Color
    @Composable get() = if (LocalIsDarkTheme.current) Color(0xFF151E32) else Color(0xFFFFFFFF)

val BorderSlate: Color
    @Composable get() = if (LocalIsDarkTheme.current) Color(0xFF26334D) else Color(0xFFE2E8F0)

val TextPrimary: Color
    @Composable get() = if (LocalIsDarkTheme.current) Color(0xFFF1F5F9) else Color(0xFF0F172A)

val TextSecondary: Color
    @Composable get() = if (LocalIsDarkTheme.current) Color(0xFF94A3B8) else Color(0xFF64748B)

val BlueSoftBg: Color
    @Composable get() = if (LocalIsDarkTheme.current) Color(0xFF1E293B) else Color(0xFFEFF6FF)

// Semantic Status Colors
val RedBg = Color(0xFFFEE2E2)
val RedText = Color(0xFFDC2626)
val YellowBg = Color(0xFFFEF3C7)
val YellowText = Color(0xFFD97706)
val GreenBg = Color(0xFFDCFCE7)
val GreenText = Color(0xFF15803D)

private val HrLightColorScheme = lightColorScheme(
    primary = NavyPrimary,
    secondary = AccentBlue,
    tertiary = SkyAccent,
    background = Color(0xFFF4F7FB),
    surface = Color(0xFFFFFFFF),
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = Color(0xFF0F172A),
    onSurface = Color(0xFF0F172A),
    outline = Color(0xFFE2E8F0)
)

private val HrDarkColorScheme = darkColorScheme(
    primary = AccentBlue,
    secondary = SkyAccent,
    tertiary = SkyAccent,
    background = Color(0xFF0B1120),
    surface = Color(0xFF151E32),
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = Color(0xFFF1F5F9),
    onSurface = Color(0xFFF1F5F9),
    outline = Color(0xFF26334D)
)

@Composable
fun HrManagementTheme(
    themeMode: String = "system",
    content: @Composable () -> Unit
) {
    val isDark = when (themeMode.lowercase()) {
        "dark" -> true
        "light" -> false
        else -> isSystemInDarkTheme()
    }
    CompositionLocalProvider(LocalIsDarkTheme provides isDark) {
        MaterialTheme(
            colorScheme = if (isDark) HrDarkColorScheme else HrLightColorScheme,
            content = content
        )
    }
}
