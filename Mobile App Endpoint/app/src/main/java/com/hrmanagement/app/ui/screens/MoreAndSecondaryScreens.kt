package com.hrmanagement.app.ui.screens

import android.os.Build
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.hrmanagement.app.data.model.WorkTask
import com.hrmanagement.app.ui.components.AnimatedPressCard
import com.hrmanagement.app.ui.components.AnimatedProgressBar
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.NavyHeader
import com.hrmanagement.app.ui.components.ProEmptyState
import com.hrmanagement.app.ui.components.StatusBadge
import com.hrmanagement.app.ui.components.UserAvatar
import com.hrmanagement.app.ui.theme.*
import com.hrmanagement.app.viewmodel.HrUiState
import kotlin.math.roundToInt

@Composable
fun WorkTasksScreen(
    state: HrUiState,
    onBack: () -> Unit,
    onUpdateTask: (String, String, Int, String) -> Unit
) {
    val isKh = state.language == "KH"
    var editingTask by remember { mutableStateOf<WorkTask?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        NavyHeader(
            title = if (isKh) "ដំណើរការការងារ" else "Work Tasks",
            subtitle = "${state.workTasks.size} assigned task(s)",
            onBack = onBack
        )

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (state.workTasks.isEmpty()) {
                item {
                    ProEmptyState(
                        icon = Icons.Default.Assignment,
                        title = "No Work Tasks",
                        subtitle = "Tasks assigned by HR/Admin will appear here"
                    )
                }
            } else {
                items(state.workTasks) { task ->
                    AnimatedPressCard(onClick = { editingTask = task }) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(task.title, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp, modifier = Modifier.weight(1f), color = NavyPrimary)
                            StatusBadge(task.status)
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(task.description, fontSize = 12.sp, color = TextSecondary)
                        Spacer(Modifier.height(10.dp))
                        AnimatedProgressBar(
                            targetProgress = task.progress / 100f,
                            barColor = AccentBlue
                        )
                        Spacer(Modifier.height(6.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("${task.progress}% complete", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = AccentBlue)
                            Text("Due ${task.dueDate}", fontSize = 11.sp, color = TextSecondary)
                        }
                    }
                }
            }
        }
    }

    editingTask?.let { task ->
        var status by remember { mutableStateOf(task.status) }
        var progress by remember { mutableFloatStateOf(task.progress.toFloat()) }
        var note by remember { mutableStateOf(task.progressNote ?: "") }

        AlertDialog(
            onDismissRequest = { editingTask = null },
            title = { Text(task.title, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("Pending", "Processing", "Completed").forEach { st ->
                            FilterChip(
                                selected = status == st,
                                onClick = { status = st },
                                label = { Text(st, fontSize = 11.sp) }
                            )
                        }
                    }
                    Text("Progress: ${progress.roundToInt()}%", fontWeight = FontWeight.SemiBold)
                    Slider(
                        value = progress,
                        onValueChange = { progress = it },
                        valueRange = 0f..100f
                    )
                    OutlinedTextField(
                        value = note,
                        onValueChange = { note = it },
                        label = { Text("Progress Note") }
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onUpdateTask(task.id, status, progress.roundToInt(), note)
                        editingTask = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
                ) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { editingTask = null }) { Text("Cancel") }
            }
        )
    }
}

@Composable
fun NotificationsScreen(
    state: HrUiState,
    onBack: () -> Unit,
    onMarkRead: (String) -> Unit,
    onMarkAllRead: () -> Unit
) {
    val isKh = state.language == "KH"

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        NavyHeader(
            title = if (isKh) "ការជូនដំណឹង" else "Notifications",
            subtitle = if (isKh) "${state.unreadNotifications} មិនទាន់អាន" else "${state.unreadNotifications} unread",
            onBack = onBack,
            trailing = {
                TextButton(onClick = onMarkAllRead) {
                    Text(if (isKh) "អានទាំងអស់" else "Mark all", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        )

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (state.notifications.isEmpty()) {
                item {
                    ProEmptyState(
                        icon = Icons.Default.Notifications,
                        title = "All Caught Up",
                        subtitle = "New announcements and HR alerts will appear here"
                    )
                }
            } else {
                items(state.notifications) { item ->
                    val isAlert = item.type.equals("Alert", ignoreCase = true)
                    val isAnnouncement = item.type.equals("Announcement", ignoreCase = true)
                    val badgeBg = when {
                        isAlert -> RedBg
                        isAnnouncement -> GreenBg
                        else -> BlueSoftBg
                    }
                    val badgeText = when {
                        isAlert -> RedText
                        isAnnouncement -> GreenText
                        else -> AccentBlue
                    }
                    Surface(
                        shape = RoundedCornerShape(18.dp),
                        color = if (item.unread) BlueSoftBg else SurfaceWhite,
                        border = BorderStroke(
                            width = if (item.unread) 1.5.dp else 1.dp,
                            color = if (item.unread) AccentBlue.copy(alpha = 0.65f) else BorderSlate
                        ),
                        shadowElevation = if (item.unread) 4.dp else 0.5.dp,
                        onClick = { onMarkRead(item.id) },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            verticalAlignment = Alignment.Top
                        ) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (item.unread) badgeBg else BackgroundSoft,
                                modifier = Modifier.size(40.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = when {
                                            isAlert -> Icons.Default.Warning
                                            isAnnouncement -> Icons.Default.Campaign
                                            else -> Icons.Default.SupportAgent
                                        },
                                        contentDescription = null,
                                        tint = if (item.unread) badgeText else TextSecondary,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = item.title,
                                        fontWeight = if (item.unread) FontWeight.ExtraBold else FontWeight.Medium,
                                        fontSize = 14.sp,
                                        color = if (item.unread) TextPrimary else TextSecondary,
                                        modifier = Modifier.weight(1f)
                                    )
                                    if (item.unread) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                                        ) {
                                            Surface(
                                                color = RedBg,
                                                shape = RoundedCornerShape(6.dp)
                                            ) {
                                                Text(
                                                    text = if (isKh) "ថ្មី" else "New",
                                                    color = RedText,
                                                    fontSize = 10.sp,
                                                    fontWeight = FontWeight.Bold,
                                                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                                )
                                            }
                                            Box(
                                                modifier = Modifier
                                                    .size(8.dp)
                                                    .clip(CircleShape)
                                                    .background(RedText)
                                            )
                                        }
                                    } else {
                                        Surface(
                                            color = BackgroundSoft,
                                            shape = RoundedCornerShape(6.dp)
                                        ) {
                                            Text(
                                                text = if (isKh) "បានអាន" else "Read",
                                                color = TextSecondary,
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Medium,
                                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                            )
                                        }
                                    }
                                }
                                Text(
                                    text = item.message,
                                    fontSize = 12.5.sp,
                                    color = if (item.unread) TextPrimary.copy(alpha = 0.85f) else TextSecondary
                                )
                                Spacer(Modifier.height(2.dp))
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Surface(
                                        color = badgeBg,
                                        shape = RoundedCornerShape(8.dp)
                                    ) {
                                        Text(
                                            text = item.type,
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = badgeText,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                        )
                                    }
                                    Text(item.time, fontSize = 11.sp, color = TextSecondary)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun SessionsScreen(
    state: HrUiState,
    onBack: () -> Unit,
    onRevokeSession: (String?, Boolean) -> Unit,
    onRevokeAllSessions: () -> Unit = {}
) {
    val isKh = state.language == "KH"
    var confirmRevokeTarget by remember { mutableStateOf<com.hrmanagement.app.data.model.ActiveSessionItem?>(null) }
    var confirmRevokeAll by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        NavyHeader(
            title = if (isKh) "ឧបករណ៍កំពុងចូលប្រើ" else "Where You Signed In",
            subtitle = if (isKh) "${state.sessions.size} ឧបករណ៍សកម្ម" else "${state.sessions.size} active device(s)",
            onBack = onBack,
            trailing = if (state.sessions.isNotEmpty()) {
                {
                    TextButton(onClick = { confirmRevokeAll = true }) {
                        Text(
                            text = if (isKh) "ចាកចេញទាំងអស់" else "Revoke All",
                            color = RedBg,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            } else null
        )

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (state.sessions.isEmpty()) {
                item {
                    ProEmptyState(
                        icon = Icons.Default.Devices,
                        title = if (isKh) "មិនមានឧបករណ៍សកម្មទេ" else "No Active Sessions",
                        subtitle = if (isKh) "ឧបករណ៍ដែលបានចូលប្រើនឹងបង្ហាញនៅទីនេះ" else "Signed-in devices will appear here"
                    )
                }
            } else {
                items(state.sessions) { s ->
                    HrCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(s.deviceModel, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = TextPrimary)
                                    if (s.isCurrent) StatusBadge("Current")
                                }
                                Text("${s.os} · ${s.ipAddress}", fontSize = 12.sp, color = TextSecondary)
                                Text("${s.location ?: "Office"} · ${s.loginTime}", fontSize = 11.sp, color = TextSecondary)
                            }
                            TextButton(onClick = { confirmRevokeTarget = s }) {
                                Text(if (isKh) "ផ្តាច់" else "Revoke", color = RedText, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                item {
                    Spacer(Modifier.height(4.dp))
                    Button(
                        onClick = { confirmRevokeAll = true },
                        colors = ButtonDefaults.buttonColors(containerColor = RedText),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(46.dp)
                    ) {
                        Icon(Icons.Default.Logout, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = if (isKh) "ផ្តាច់ឧបករណ៍ទាំងអស់ (Logout All)" else "Revoke All Devices",
                            color = Color.White,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
    }

    confirmRevokeTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { confirmRevokeTarget = null },
            icon = { Icon(Icons.Default.Devices, contentDescription = null, tint = RedText) },
            title = {
                Text(
                    text = if (isKh) "បញ្ជាក់ការផ្តាច់ឧបករណ៍" else "Revoke Device Session",
                    fontWeight = FontWeight.Bold
                )
            },
            text = {
                Text(
                    text = if (target.isCurrent) {
                        if (isKh) {
                            "នេះជាឧបករណ៍បច្ចុប្បន្នរបស់អ្នក (${target.deviceModel})។ ប្រសិនបើផ្តាច់ កម្មវិធីនឹងចាកចេញដោយស្វ័យប្រវត្តិ។ តើអ្នកចង់បន្តទេ?"
                        } else {
                            "This is your current device (${target.deviceModel}). Revoking it will automatically sign you out. Continue?"
                        }
                    } else {
                        if (isKh) {
                            "តើអ្នកពិតជាចង់ផ្តាច់ការចូលប្រើពី ${target.deviceModel} មែនទេ?"
                        } else {
                            "Revoke active session on ${target.deviceModel}?"
                        }
                    }
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        val t = target
                        confirmRevokeTarget = null
                        onRevokeSession(t.id, t.isCurrent)
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = RedText)
                ) {
                    Text(if (isKh) "បាទ/ចាស ផ្តាច់" else "Revoke", color = Color.White)
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmRevokeTarget = null }) {
                    Text(if (isKh) "បោះបង់" else "Cancel")
                }
            }
        )
    }

    if (confirmRevokeAll) {
        AlertDialog(
            onDismissRequest = { confirmRevokeAll = false },
            icon = { Icon(Icons.Default.Warning, contentDescription = null, tint = RedText) },
            title = {
                Text(
                    text = if (isKh) "ផ្តាច់ឧបករណ៍ទាំងអស់" else "Revoke All Devices",
                    fontWeight = FontWeight.Bold
                )
            },
            text = {
                Text(
                    text = if (isKh) {
                        "តើអ្នកពិតជាចង់ចាកចេញពីឧបករណ៍ដែលបានភ្ជាប់ទាំងអស់ (រួមទាំងឧបករណ៍នេះ) មែនទេ?"
                    } else {
                        "Are you sure you want to log out all connected devices, including this device?"
                    }
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        confirmRevokeAll = false
                        onRevokeAllSessions()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = RedText)
                ) {
                    Text(if (isKh) "ចាកចេញទាំងអស់" else "Logout All", color = Color.White)
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmRevokeAll = false }) {
                    Text(if (isKh) "បោះបង់" else "Cancel")
                }
            }
        )
    }
}

@Composable
fun MoreScreen(
    state: HrUiState,
    hasNewAppVersion: Boolean = false,
    onBack: () -> Unit = {},
    onOpenAppUpdate: () -> Unit = {},
    onOpenWorkTasks: () -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenSessions: () -> Unit,
    onLanguageChange: (String) -> Unit,
    onThemeModeChange: (String) -> Unit,
    onScanSoundEnabledChange: (Boolean) -> Unit = {},
    onLogout: () -> Unit
) {
    val isKh = state.language == "KH"
    val user = state.home?.user
    val deviceName = "${Build.MANUFACTURER} ${Build.MODEL}".trim()
    val deviceOs = "Android ${Build.VERSION.RELEASE}"

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        NavyHeader(
            title = if (isKh) "ប្រវត្តិរូប និងការកំណត់" else "Profile & Settings",
            subtitle = if (isKh) "ប្រវត្តិរូប ឧបករណ៍ និងការកំណត់" else "Profile, device & appearance",
            onBack = onBack
        )

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                HrCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        UserAvatar(
                            avatarUrl = user?.avatarUrl,
                            initials = user?.initials ?: "HR",
                            size = 54.dp,
                            bgColor = NavyPrimary
                        )
                        Spacer(Modifier.width(14.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(user?.name ?: "Employee", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = TextPrimary)
                            Text("${user?.role ?: ""} · ${user?.department ?: ""}", fontSize = 12.sp, color = AccentBlue, fontWeight = FontWeight.SemiBold)
                            Text(user?.email ?: "", fontSize = 12.sp, color = TextSecondary)
                        }
                    }
                }
            }

            // Current Device Login Card
            item {
                AnimatedPressCard(onClick = onOpenSessions) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = BlueSoftBg,
                            modifier = Modifier.size(40.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Default.Devices, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(21.dp))
                            }
                        }
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (isKh) "ឧបករណ៍កំពុងចូលប្រើ" else "Signed-In Device",
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                                color = TextPrimary
                            )
                            Text(
                                text = "$deviceName · $deviceOs",
                                fontSize = 12.sp,
                                color = AccentBlue,
                                fontWeight = FontWeight.SemiBold
                            )
                            Text(
                                text = if (isKh) "${state.sessions.size} ឧបករណ៍សកម្ម" else "${state.sessions.size} active session(s) · Tap to manage",
                                fontSize = 11.sp,
                                color = TextSecondary
                            )
                        }
                        Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextSecondary)
                    }
                }
            }

            // Appearance (Light / Dark / System) Switcher
            item {
                HrCard {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(Icons.Default.Palette, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(18.dp))
                        Text(
                            text = if (isKh) "រូបរាង (Theme)" else "Appearance",
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                            color = TextPrimary
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(BackgroundSoft, RoundedCornerShape(14.dp))
                            .padding(4.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        listOf(
                            Triple("light", if (isKh) "ភ្លឺ" else "Light", Icons.Default.LightMode),
                            Triple("dark", if (isKh) "ងងឹត" else "Dark", Icons.Default.DarkMode),
                            Triple("system", if (isKh) "ប្រព័ន្ធ" else "System", Icons.Default.SettingsBrightness)
                        ).forEach { (mode, label, icon) ->
                            val selected = state.themeMode.equals(mode, ignoreCase = true)
                            Surface(
                                color = if (selected) NavyPrimary else Color.Transparent,
                                shape = RoundedCornerShape(10.dp),
                                onClick = { onThemeModeChange(mode) },
                                modifier = Modifier.weight(1f)
                            ) {
                                Row(
                                    modifier = Modifier.padding(vertical = 9.dp),
                                    horizontalArrangement = Arrangement.Center,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        icon,
                                        contentDescription = label,
                                        tint = if (selected) Color.White else TextSecondary,
                                        modifier = Modifier.size(15.dp)
                                    )
                                    Spacer(Modifier.width(5.dp))
                                    Text(
                                        text = label,
                                        color = if (selected) Color.White else TextSecondary,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Language Switcher (EN | KH)
            item {
                HrCard {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(Icons.Default.Language, contentDescription = null, tint = YellowText, modifier = Modifier.size(18.dp))
                        Text(
                            text = if (isKh) "ភាសា (Language)" else "Language",
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                            color = TextPrimary
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(BackgroundSoft, RoundedCornerShape(14.dp))
                            .padding(4.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        listOf("EN" to "English (EN)", "KH" to "ភាសាខ្មែរ (KH)").forEach { (code, label) ->
                            val selected = state.language == code
                            Surface(
                                color = if (selected) NavyPrimary else Color.Transparent,
                                shape = RoundedCornerShape(10.dp),
                                onClick = { onLanguageChange(code) },
                                modifier = Modifier.weight(1f)
                            ) {
                                Box(
                                    modifier = Modifier.padding(vertical = 9.dp),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = label,
                                        color = if (selected) Color.White else TextSecondary,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // QR Scan Voice & Sound Switcher
            item {
                HrCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (state.scanSoundEnabled) GreenBg else RedBg,
                                modifier = Modifier.size(40.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = if (state.scanSoundEnabled) Icons.Default.VolumeUp else Icons.Default.VolumeOff,
                                        contentDescription = null,
                                        tint = if (state.scanSoundEnabled) GreenText else RedText,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }
                            Column {
                                Text(
                                    text = if (isKh) "សំឡេងស្កេន QR" else "QR Scan Voice & Sound",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp,
                                    color = TextPrimary
                                )
                                Text(
                                    text = if (isKh) {
                                        if (state.scanSoundEnabled) "បើកសំឡេងនិយាយពេលស្កេន" else "បិទសំឡេងពេលស្កេន"
                                    } else {
                                        if (state.scanSoundEnabled) "Voice confirmation enabled" else "Voice confirmation muted"
                                    },
                                    fontSize = 11.sp,
                                    color = TextSecondary
                                )
                            }
                        }
                        Switch(
                            checked = state.scanSoundEnabled,
                            onCheckedChange = onScanSoundEnabledChange,
                            colors = SwitchDefaults.colors(
                                checkedThumbColor = Color.White,
                                checkedTrackColor = NavyPrimary
                            )
                        )
                    }
                }
            }

            item {
                MoreMenuItem(Icons.Default.Assignment, if (isKh) "ភារកិច្ចការងារ" else "Work Tasks", GreenBg, GreenText, onClick = onOpenWorkTasks)
            }
            item {
                MoreMenuItem(
                    Icons.Default.Notifications,
                    if (isKh) "ការជូនដំណឹង (${state.unreadNotifications})" else "Notifications (${state.unreadNotifications})",
                    RedBg,
                    RedText,
                    onClick = onOpenNotifications
                )
            }
            if (hasNewAppVersion && state.mobileAppUpdate != null) {
                item {
                    MoreMenuItem(
                        Icons.Default.SystemUpdate,
                        if (isKh) {
                            "អាប់ដេតកម្មវិធីថ្មី (v${state.mobileAppUpdate.latestVersion})"
                        } else {
                            "Update Available (v${state.mobileAppUpdate.latestVersion})"
                        },
                        BlueSoftBg,
                        AccentBlue,
                        onClick = onOpenAppUpdate
                    )
                }
            }
            item {
                var showLogoutConfirm by remember { mutableStateOf(false) }
                Spacer(Modifier.height(4.dp))
                OutlinedButton(
                    onClick = { showLogoutConfirm = true },
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = RedText),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                ) {
                    Icon(Icons.Default.Logout, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text(if (isKh) "ចាកចេញ" else "Sign Out", fontWeight = FontWeight.Bold)
                }

                if (showLogoutConfirm) {
                    AlertDialog(
                        onDismissRequest = { showLogoutConfirm = false },
                        icon = {
                            Icon(
                                imageVector = Icons.Default.Logout,
                                contentDescription = null,
                                tint = RedText
                            )
                        },
                        title = {
                            Text(
                                text = if (isKh) "បញ្ជាក់ការចាកចេញ" else "Confirm Sign Out",
                                fontWeight = FontWeight.Bold
                            )
                        },
                        text = {
                            Text(
                                text = if (isKh) {
                                    "តើអ្នកពិតជាចង់ចាកចេញពីគណនីមែនទេ?"
                                } else {
                                    "Are you sure you want to sign out of your account?"
                                }
                            )
                        },
                        confirmButton = {
                            Button(
                                onClick = {
                                    showLogoutConfirm = false
                                    onLogout()
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = RedText)
                            ) {
                                Text(if (isKh) "ចាកចេញ" else "Sign Out", color = Color.White)
                            }
                        },
                        dismissButton = {
                            TextButton(onClick = { showLogoutConfirm = false }) {
                                Text(if (isKh) "បោះបង់" else "Cancel")
                            }
                        }
                    )
                }
            }
        }
    }
}

@Composable
private fun MoreMenuItem(
    icon: ImageVector,
    title: String,
    iconBg: Color,
    iconTint: Color,
    onClick: () -> Unit
) {
    AnimatedPressCard(onClick = onClick) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = iconBg,
                modifier = Modifier.size(38.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(icon, contentDescription = title, tint = iconTint, modifier = Modifier.size(20.dp))
                }
            }
            Spacer(Modifier.width(12.dp))
            Text(title, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, modifier = Modifier.weight(1f), color = TextPrimary)
            Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextSecondary)
        }
    }
}
