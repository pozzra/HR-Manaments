package com.hrmanagement.app.ui.screens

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
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.NavyHeader
import com.hrmanagement.app.ui.components.ProEmptyState
import com.hrmanagement.app.ui.components.StatusBadge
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
            trailing = {
                IconButton(onClick = onBack) {
                    Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = Color.White)
                }
            }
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
                        LinearProgressIndicator(
                            progress = { (task.progress / 100f).coerceIn(0f, 1f) },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(7.dp)
                                .clip(RoundedCornerShape(50)),
                            color = AccentBlue,
                            trackColor = BackgroundSoft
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
            subtitle = "${state.unreadNotifications} unread",
            trailing = {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    TextButton(onClick = onMarkAllRead) {
                        Text(if (isKh) "អានទាំងអស់" else "Mark all", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                    IconButton(onClick = onBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = Color.White)
                    }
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
                    HrCard(modifier = Modifier.clickable { onMarkRead(item.id) }) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.Top
                        ) {
                            Surface(
                                shape = CircleShape,
                                color = if (item.unread) RedBg else BlueSoftBg,
                                modifier = Modifier.size(36.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        Icons.Default.Notifications,
                                        contentDescription = null,
                                        tint = if (item.unread) RedText else AccentBlue,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(item.title, fontWeight = FontWeight.Bold, fontSize = 14.sp, modifier = Modifier.weight(1f))
                                    if (item.unread) {
                                        Box(
                                            modifier = Modifier
                                                .size(8.dp)
                                                .clip(CircleShape)
                                                .background(RedText)
                                        )
                                    }
                                }
                                Spacer(Modifier.height(2.dp))
                                Text(item.message, fontSize = 12.sp, color = TextSecondary)
                                Spacer(Modifier.height(4.dp))
                                Text("${item.type} · ${item.time}", fontSize = 11.sp, color = AccentBlue, fontWeight = FontWeight.SemiBold)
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
    onRevokeSession: (String?) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        NavyHeader(
            title = "Where You Signed In",
            subtitle = "${state.sessions.size} active device(s)",
            trailing = {
                IconButton(onClick = onBack) {
                    Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = Color.White)
                }
            }
        )

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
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
                                Text(s.deviceModel, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = NavyPrimary)
                                if (s.isCurrent) StatusBadge("Current")
                            }
                            Text("${s.os} · ${s.ipAddress}", fontSize = 12.sp, color = TextSecondary)
                            Text("${s.location ?: "Office"} · ${s.loginTime}", fontSize = 11.sp, color = TextSecondary)
                        }
                        TextButton(onClick = { onRevokeSession(s.id) }) {
                            Text("Revoke", color = RedText, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun MoreScreen(
    state: HrUiState,
    onOpenWorkTasks: () -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenSessions: () -> Unit,
    onLanguageChange: (String) -> Unit,
    onSaveBaseUrl: (String) -> Unit,
    onLogout: () -> Unit
) {
    val isKh = state.language == "KH"
    val user = state.home?.user
    var showServerDialog by remember { mutableStateOf(false) }
    var serverInput by remember(state.baseUrl) { mutableStateOf(state.baseUrl) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        NavyHeader(
            title = if (isKh) "បន្ថែម" else "More",
            subtitle = "Profile, tools & settings"
        )

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item {
                HrCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Surface(
                            shape = CircleShape,
                            color = NavyPrimary,
                            modifier = Modifier.size(52.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = user?.initials ?: "HR",
                                    color = Color.White,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 17.sp
                                )
                            }
                        }
                        Spacer(Modifier.width(14.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(user?.name ?: "Employee", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = TextPrimary)
                            Text("${user?.role ?: ""} · ${user?.department ?: ""}", fontSize = 12.sp, color = AccentBlue, fontWeight = FontWeight.SemiBold)
                            Text(user?.email ?: "", fontSize = 12.sp, color = TextSecondary)
                        }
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
            item {
                MoreMenuItem(
                    Icons.Default.Devices,
                    "Where You Signed In (${state.sessions.size})",
                    BlueSoftBg,
                    AccentBlue,
                    onClick = onOpenSessions
                )
            }
            item {
                MoreMenuItem(
                    Icons.Default.Language,
                    if (isKh) "ភាសា: ខ្មែរ (ប្តូរទៅ EN)" else "Language: EN (Switch to ខ្មែរ)",
                    YellowBg,
                    YellowText,
                    onClick = { onLanguageChange(if (isKh) "EN" else "KH") }
                )
            }
            item {
                MoreMenuItem(
                    Icons.Default.Dns,
                    "Server URL: ${state.baseUrl}",
                    BlueSoftBg,
                    NavyPrimary,
                    onClick = { showServerDialog = true }
                )
            }
            item {
                Spacer(Modifier.height(4.dp))
                OutlinedButton(
                    onClick = onLogout,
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
            }
        }
    }

    if (showServerDialog) {
        AlertDialog(
            onDismissRequest = { showServerDialog = false },
            title = { Text("Server Base URL", fontWeight = FontWeight.Bold) },
            text = {
                OutlinedTextField(
                    value = serverInput,
                    onValueChange = { serverInput = it },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        onSaveBaseUrl(serverInput)
                        showServerDialog = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
                ) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { showServerDialog = false }) { Text("Cancel") }
            }
        )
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
