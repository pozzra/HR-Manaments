package com.hrmanagement.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.hrmanagement.app.data.model.WorkTask
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.NavyHeader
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
                    HrCard {
                        Text("No work tasks assigned.", color = TextSecondary, fontSize = 13.sp)
                    }
                }
            } else {
                items(state.workTasks) { task ->
                    HrCard(modifier = Modifier.clickable { editingTask = task }) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(task.title, fontWeight = FontWeight.Bold, fontSize = 15.sp, modifier = Modifier.weight(1f))
                            StatusBadge(task.status)
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(task.description, fontSize = 12.sp, color = TextSecondary)
                        Spacer(Modifier.height(8.dp))
                        LinearProgressIndicator(
                            progress = { (task.progress / 100f).coerceIn(0f, 1f) },
                            modifier = Modifier.fillMaxWidth(),
                            color = AccentBlue
                        )
                        Spacer(Modifier.height(4.dp))
                        Text("${task.progress}% · Due ${task.dueDate}", fontSize = 11.sp, color = TextSecondary)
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
            title = { Text(task.title) },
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
                    Text("Progress: ${progress.roundToInt()}%")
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
                    }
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
            trailing = {
                Row {
                    TextButton(onClick = onMarkAllRead) {
                        Text(if (isKh) "អានទាំងអស់" else "Mark all", color = Color.White, fontSize = 12.sp)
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
            items(state.notifications) { item ->
                HrCard(modifier = Modifier.clickable { onMarkRead(item.id) }) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        if (item.unread) {
                            Box(
                                modifier = Modifier
                                    .size(8.dp)
                                    .background(RedText, shape = MaterialTheme.shapes.small)
                            )
                            Spacer(Modifier.width(8.dp))
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text(item.message, fontSize = 12.sp, color = TextSecondary)
                            Text("${item.type} · ${item.time}", fontSize = 11.sp, color = AccentBlue)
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
                            Text(
                                text = s.deviceModel + if (s.isCurrent) " (This device)" else "",
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp
                            )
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
        NavyHeader(title = if (isKh) "បន្ថែម" else "More")

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item {
                HrCard {
                    Text(user?.name ?: "Employee", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    Text("${user?.role ?: ""} · ${user?.department ?: ""}", fontSize = 13.sp, color = AccentBlue)
                    Spacer(Modifier.height(4.dp))
                    Text(user?.email ?: "", fontSize = 12.sp, color = TextSecondary)
                }
            }

            item {
                MoreMenuItem(Icons.Default.Assignment, if (isKh) "ភារកិច្ចការងារ" else "Work Tasks", onClick = onOpenWorkTasks)
            }
            item {
                MoreMenuItem(
                    Icons.Default.Notifications,
                    if (isKh) "ការជូនដំណឹង (${state.unreadNotifications})" else "Notifications (${state.unreadNotifications})",
                    onClick = onOpenNotifications
                )
            }
            item {
                MoreMenuItem(
                    Icons.Default.Devices,
                    "Where You Signed In (${state.sessions.size})",
                    onClick = onOpenSessions
                )
            }
            item {
                MoreMenuItem(
                    Icons.Default.Language,
                    if (isKh) "ភាសា: ខ្មែរ (ប្តូរទៅ EN)" else "Language: EN (Switch to ខ្មែរ)",
                    onClick = { onLanguageChange(if (isKh) "EN" else "KH") }
                )
            }
            item {
                MoreMenuItem(
                    Icons.Default.Dns,
                    "Server URL: ${state.baseUrl}",
                    onClick = { showServerDialog = true }
                )
            }
            item {
                OutlinedButton(
                    onClick = onLogout,
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = RedText),
                    modifier = Modifier.fillMaxWidth()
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
            title = { Text("Server Base URL") },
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
                    }
                ) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { showServerDialog = false }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun MoreMenuItem(icon: ImageVector, title: String, onClick: () -> Unit) {
    HrCard(modifier = Modifier.clickable(onClick = onClick)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(icon, contentDescription = title, tint = NavyPrimary)
            Spacer(Modifier.width(12.dp))
            Text(title, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, modifier = Modifier.weight(1f))
            Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextSecondary)
        }
    }
}
