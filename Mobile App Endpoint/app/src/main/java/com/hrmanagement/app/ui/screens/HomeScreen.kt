package com.hrmanagement.app.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInVertically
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.hrmanagement.app.ui.components.AnimatedEntrance
import com.hrmanagement.app.ui.components.AnimatedPressCard
import com.hrmanagement.app.ui.components.CompanyLogoImage
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.StatusBadge
import com.hrmanagement.app.ui.components.UserAvatar
import com.hrmanagement.app.ui.theme.*
import com.hrmanagement.app.viewmodel.HrUiState

@Composable
fun HomeScreen(
    state: HrUiState,
    onOpenQrScanner: () -> Unit,
    onOpenLeave: () -> Unit,
    onOpenLateRequest: () -> Unit,
    onOpenWorkTasks: () -> Unit,
    onOpenHelpDesk: () -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenSettings: () -> Unit
) {
    val isKh = state.language == "KH"
    val home = state.home
    val user = home?.user
    val summary = home?.summary
    var visible by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) { visible = true }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft),
        contentPadding = PaddingValues(bottom = 24.dp)
    ) {
        item {
            // Gradient Navy Header
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(
                        Brush.horizontalGradient(
                            colors = listOf(NavyPrimary, AccentBlue)
                        ),
                        shape = RoundedCornerShape(bottomStart = 24.dp, bottomEnd = 24.dp)
                    )
                    .statusBarsPadding()
                    .padding(horizontal = 18.dp, vertical = 18.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            CompanyLogoImage(
                                logoUrl = state.companyLogo ?: home?.company?.logo,
                                size = 28.dp,
                                cornerRadius = 8.dp,
                                elevation = 2.dp
                            )
                            Text(
                                text = state.companyName.ifBlank { home?.company?.name ?: "HR Management" },
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp
                            )
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            BadgedBox(
                                badge = {
                                    if (state.unreadNotifications > 0) {
                                        Badge(containerColor = RedText) {
                                            Text("${state.unreadNotifications}", color = Color.White)
                                        }
                                    }
                                }
                            ) {
                                IconButton(onClick = onOpenNotifications) {
                                    Icon(Icons.Default.Notifications, contentDescription = "Notifications", tint = Color.White)
                                }
                            }
                        }
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .clickable { onOpenSettings() }
                            .padding(vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        UserAvatar(
                            avatarUrl = user?.avatarUrl,
                            initials = user?.initials ?: "HR",
                            size = 48.dp
                        )
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (isKh) "សួស្តី, ${user?.name ?: ""}" else "Hello, ${user?.name ?: "Employee"}",
                                color = Color.White,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 18.sp
                            )
                            Text(
                                text = "${user?.role ?: "Employee"} · ${user?.department ?: ""}",
                                color = Color(0xFFBFDBFE),
                                fontSize = 12.sp
                            )
                        }
                        Icon(
                            imageVector = Icons.Default.ChevronRight,
                            contentDescription = "Settings",
                            tint = Color(0xFFBFDBFE)
                        )
                    }
                }
            }
        }

        item {
            AnimatedEntrance(delayMillis = 40) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    // Geofence & Clock-in Card
                    HrCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.weight(1f)
                            ) {
                                CompanyLogoImage(
                                    logoUrl = state.companyLogo,
                                    size = 42.dp,
                                    cornerRadius = 12.dp,
                                    elevation = 2.dp
                                )
                                Spacer(Modifier.width(10.dp))
                                Column {
                                    Text(
                                        text = home?.geofence?.officeName ?: "Head Office",
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 15.sp,
                                        color = TextPrimary
                                    )
                                    Text(
                                        text = if (isKh) {
                                            "ចម្ងាយអនុញ្ញាត៖ ${home?.geofence?.radiusKm ?: 0.2} គ.ម"
                                        } else {
                                            "Allowed Radius: ${home?.geofence?.radiusKm ?: 0.2} km"
                                        },
                                        fontSize = 12.sp,
                                        color = TextSecondary
                                    )
                                }
                            }
                            StatusBadge(summary?.todayAttendance ?: "Present")
                        }
                        Spacer(Modifier.height(14.dp))
                        Button(
                            onClick = onOpenQrScanner,
                            colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(48.dp)
                        ) {
                            Icon(Icons.Default.QrCodeScanner, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text(
                                text = if (isKh) "ស្កេន QR ចូល/ចេញធ្វើការ" else "Scan QR Clock In / Out",
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    // Quick Actions Grid
                    Text(
                        text = if (isKh) "សកម្មភាពរហ័ស" else "Quick Actions",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 16.sp,
                        color = TextPrimary
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        QuickActionTile(
                            title = if (isKh) "សុំច្បាប់" else "Request Leave",
                            subtitle = if (isKh) "${summary?.pendingLeaveCount ?: 0} កំពុងរង់ចាំ" else "${summary?.pendingLeaveCount ?: 0} pending",
                            icon = Icons.Default.EventNote,
                            iconBg = Color(0xFFEFF6FF),
                            iconTint = AccentBlue,
                            modifier = Modifier.weight(1f),
                            onClick = onOpenLeave
                        )
                        QuickActionTile(
                            title = if (isKh) "ស្នើមកយឺត" else "Arrive Late",
                            subtitle = if (isKh) "ទម្រង់ស្នើមកយឺត" else "Late form",
                            icon = Icons.Default.Schedule,
                            iconBg = YellowBg,
                            iconTint = YellowText,
                            modifier = Modifier.weight(1f),
                            onClick = onOpenLateRequest
                        )
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        QuickActionTile(
                            title = if (isKh) "ភារកិច្ចការងារ" else "Work Tasks",
                            subtitle = if (isKh) "${summary?.activeWorkTasksCount ?: 0} កំពុងធ្វើ" else "${summary?.activeWorkTasksCount ?: 0} active",
                            icon = Icons.Default.Assignment,
                            iconBg = GreenBg,
                            iconTint = GreenText,
                            modifier = Modifier.weight(1f),
                            onClick = onOpenWorkTasks
                        )
                        QuickActionTile(
                            title = if (isKh) "ជំនួយ IT" else "IT Support",
                            subtitle = if (isKh) "${summary?.openTicketsCount ?: 0} កំពុងបើក" else "${summary?.openTicketsCount ?: 0} open",
                            icon = Icons.Default.SupportAgent,
                            iconBg = RedBg,
                            iconTint = RedText,
                            modifier = Modifier.weight(1f),
                            onClick = onOpenHelpDesk
                        )
                    }

                    // Recent QR Logs header
                    Text(
                        text = if (isKh) "ប្រវត្តិស្កេន QR ថ្មីៗ" else "Recent QR Scans",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 16.sp,
                        color = TextPrimary
                    )
                }
            }
        }

        val logs = home?.recentQrLogs.orEmpty()
        if (logs.isEmpty()) {
            item {
                Box(modifier = Modifier.padding(horizontal = 16.dp)) {
                    HrCard {
                        Text(
                            text = if (isKh) "មិនទាន់មានកំណត់ត្រាស្កេន QR ទេ" else "No QR attendance scans yet.",
                            color = TextSecondary,
                            fontSize = 13.sp
                        )
                    }
                }
            }
        } else {
            items(logs) { log ->
                Box(modifier = Modifier.padding(horizontal = 16.dp, vertical = 5.dp)) {
                    HrCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "${log.action} · ${log.deviceDate} ${log.deviceTime}",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp
                                )
                                Text(
                                    text = log.note,
                                    fontSize = 12.sp,
                                    color = TextSecondary
                                )
                            }
                            StatusBadge(log.attendanceStatus)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun QuickActionTile(
    title: String,
    subtitle: String,
    icon: ImageVector,
    iconBg: Color,
    iconTint: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    AnimatedPressCard(onClick = onClick, modifier = modifier) {
        Surface(
            shape = RoundedCornerShape(12.dp),
            color = iconBg,
            modifier = Modifier.size(40.dp)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(icon, contentDescription = title, tint = iconTint, modifier = Modifier.size(22.dp))
            }
        }
        Spacer(Modifier.height(10.dp))
        Text(title, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = TextPrimary)
        Text(subtitle, fontSize = 11.sp, color = TextSecondary)
    }
}
