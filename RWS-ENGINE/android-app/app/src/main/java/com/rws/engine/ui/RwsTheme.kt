package com.rws.engine.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val RwsDarkColors = darkColorScheme(
    primary = Color(0xFFF28B44),
    onPrimary = Color(0xFF170D06),
    secondary = Color(0xFF6EC9B8),
    background = Color(0xFF0A0B0E),
    surface = Color(0xFF13151B),
    surfaceVariant = Color(0xFF1D2029),
    onBackground = Color(0xFFF3EFE8),
    onSurface = Color(0xFFF3EFE8),
    outline = Color(0xFF2B303D),
)

@Composable
fun RwsTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = RwsDarkColors, content = content)
}
