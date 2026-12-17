package com.rws.engine.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.rws.engine.platform.RwsNativeBridge
import com.rws.engine.platform.RwsVulkanSurfaceView

/**
 * Phone-first mobile UI shell: 9 dedicated destinations using full screens and
 * contextual bottom sheets. Zero floating desktop windows. Zero WebView.
 */
enum class RwsScreen(val titleAr: String) {
    HOME("الرئيسية"),
    SCENE("المشهد"),
    ASSETS("الأصول"),
    CHARACTER("الشخصية"),
    ENVIRONMENT("البيئة"),
    SETTINGS("الإعدادات"),
}

enum class RwsSheet(val titleAr: String) { NONE(""), TIMELINE("الخط الزمني"), CAMERA("الكاميرا"), PROPERTIES("الخصائص") }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RwsStudioApp() {
    var screen by remember { mutableStateOf(RwsScreen.SCENE) }
    var sheet by remember { mutableStateOf(RwsSheet.NONE) }
    var vulkanReady by remember { mutableStateOf(false) }
    var playing by remember { mutableStateOf(true) }
    var playhead by remember { mutableFloatStateOf(0f) }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                listOf(RwsScreen.HOME, RwsScreen.SCENE, RwsScreen.ASSETS, RwsScreen.CHARACTER, RwsScreen.SETTINGS).forEach { dest ->
                    NavigationBarItem(
                        selected = screen == dest,
                        onClick = { screen = dest },
                        label = { Text(dest.titleAr) },
                        icon = { Text(dest.titleAr.take(1)) }
                    )
                }
            }
        }
    ) { padding ->
        Box(modifier = Modifier.fillMaxSize().padding(padding)) {
            when (screen) {
                RwsScreen.SCENE -> {
                    AndroidView(
                        modifier = Modifier.fillMaxSize(),
                        factory = { ctx ->
                            RwsVulkanSurfaceView(
                                context = ctx,
                                onSingleTap = { _, _ -> sheet = RwsSheet.PROPERTIES },
                                onStatus = { ok -> vulkanReady = ok }
                            )
                        }
                    )
                    Row(
                        modifier = Modifier.align(Alignment.TopStart).padding(12.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AssistChip(
                            onClick = {},
                            label = { Text(if (vulkanReady) "Vulkan 1.1 نشط" else "جاري التهيئة...") }
                        )
                        FilledTonalButton(onClick = { screen = RwsScreen.ENVIRONMENT }) { Text("البيئة") }
                    }
                    Row(
                        modifier = Modifier.align(Alignment.BottomCenter).padding(12.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        FilledTonalButton(onClick = { sheet = RwsSheet.TIMELINE }) { Text("الخط الزمني") }
                        FilledTonalButton(onClick = { sheet = RwsSheet.CAMERA }) { Text("الكاميرا") }
                        FilledTonalButton(onClick = { sheet = RwsSheet.PROPERTIES }) { Text("الخصائص") }
                    }
                }
                RwsScreen.HOME -> PlaceholderPanel("الرئيسية — المشاريع الحديثة", "تُحمّل المشاريع من ملفات rws.project.v1 (بدون أسماء مضمّنة في المحرك).")
                RwsScreen.ASSETS -> PlaceholderPanel("الأصول", "بطاقات الشخصيات والبيئات والأصوات من manifest.rws.json — المرحلة 6.")
                RwsScreen.CHARACTER -> PlaceholderPanel("الشخصية والحركة", "معاينة الهيكل وآلة الحالات (Idle / Walk / Run) — المرحلة 3.")
                RwsScreen.ENVIRONMENT -> PlaceholderPanel("البيئة والإضاءة", "إعدادات المكان والإضاءة والفيزياء — المرحلة 4.")
                RwsScreen.SETTINGS -> PlaceholderPanel("الإعدادات", "المرجع: Vulkan 1.1+ · ABI: arm64-v8a · C++20 · Oboe · Jolt Physics.")
            }

            if (sheet != RwsSheet.NONE) {
                ModalBottomSheet(
                    onDismissRequest = { sheet = RwsSheet.NONE },
                    containerColor = MaterialTheme.colorScheme.surface
                ) {
                    Column(modifier = Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(sheet.titleAr, style = MaterialTheme.typography.titleMedium)
                        when (sheet) {
                            RwsSheet.TIMELINE -> {
                                Slider(
                                    value = playhead,
                                    onValueChange = { playhead = it; RwsNativeBridge.nativeSeek(it.toDouble()) },
                                    valueRange = 0f..15f
                                )
                                Button(onClick = { playing = !playing; RwsNativeBridge.nativeSetPlaying(playing) }) {
                                    Text(if (playing) "إيقاف مؤقت" else "تشغيل")
                                }
                            }
                            RwsSheet.CAMERA -> {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    listOf("establishing" to "تأسيسية", "closeup" to "قريبة", "low_angle" to "منخفضة").forEach { (id, label) ->
                                        FilledTonalButton(onClick = { RwsNativeBridge.nativeApplyCameraPreset(id) }) { Text(label) }
                                    }
                                }
                            }
                            RwsSheet.PROPERTIES -> {
                                Text("لوحة خصائص سياقية للكيان المحدد (الموضع / الدوران / المقياس / الحالة).")
                            }
                            RwsSheet.NONE -> {}
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PlaceholderPanel(title: String, body: String) {
    Column(
        modifier = Modifier.fillMaxSize().background(Color(0xFF0A0B0E)).padding(24.dp),
        verticalArrangement = Arrangement.Center
    ) {
        Text(title, style = MaterialTheme.typography.headlineSmall, color = MaterialTheme.colorScheme.primary)
        Spacer(Modifier.height(10.dp))
        Text(body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurface)
    }
}
