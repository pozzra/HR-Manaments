package com.hrmanagement.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EventNote
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.NavyHeader
import com.hrmanagement.app.ui.components.ProEmptyState
import com.hrmanagement.app.ui.components.ProSectionTitle
import com.hrmanagement.app.ui.components.StatusBadge
import com.hrmanagement.app.ui.theme.*
import com.hrmanagement.app.viewmodel.HrUiState

@Composable
fun LeaveScreen(
    state: HrUiState,
    onSubmitLeave: (String, String, Int, String) -> Unit
) {
    val isKh = state.language == "KH"
    val leave = state.leave
    val balances = leave?.balances
    var showCreateDialog by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        Column(modifier = Modifier.fillMaxSize()) {
            NavyHeader(
                title = if (isKh) "សមតុល្យការឈប់សម្រាក" else "Leave Balance",
                subtitle = if (isKh) "កូតា និងសំណើឈប់សម្រាករបស់អ្នក" else "Annual quotas & leave requests"
            )

            LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    HrCard {
                        ProSectionTitle(
                            title = if (isKh) "កូតាឈប់សម្រាក" else "Leave Quotas",
                            trailingText = "${balances?.annual?.remaining ?: 0} d left"
                        )
                        Spacer(Modifier.height(12.dp))
                        QuotaBarRow(
                            label = "Annual Leave",
                            used = balances?.annual?.used ?: 0,
                            total = balances?.annual?.total ?: 18,
                            barColor = AccentBlue
                        )
                        Spacer(Modifier.height(10.dp))
                        QuotaBarRow(
                            label = "Special Leave",
                            used = balances?.special?.used ?: 0,
                            total = balances?.special?.total ?: 7,
                            barColor = SkyAccent
                        )
                        Spacer(Modifier.height(10.dp))
                        QuotaBarRow(
                            label = "Unpaid Leave",
                            used = balances?.unpaid?.used ?: 0,
                            total = balances?.unpaid?.total ?: 6,
                            barColor = YellowText
                        )
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Sick Leave Used", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = TextSecondary)
                            Text("${balances?.sick?.daysUsed ?: 0} day(s)", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = NavyPrimary)
                        }
                    }
                }

                item {
                    ProSectionTitle(
                        title = if (isKh) "សំណើរបស់ខ្ញុំ" else "My Leave Requests",
                        trailingText = "${leave?.requests?.size ?: 0} total"
                    )
                }

                val reqs = leave?.requests.orEmpty()
                if (reqs.isEmpty()) {
                    item {
                        ProEmptyState(
                            icon = Icons.Default.EventNote,
                            title = if (isKh) "មិនទាន់មានសំណើឈប់សម្រាក" else "No Leave Requests",
                            subtitle = if (isKh) "ចុច + ដើម្បីដាក់សំណើឈប់សម្រាក" else "Tap + below to submit a new leave request"
                        )
                    }
                } else {
                    items(reqs) { req ->
                        HrCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${req.type} Leave · ${req.days} day(s)", fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = NavyPrimary)
                                    Text("${req.dateRange} · ${req.reason}", fontSize = 12.sp, color = TextSecondary)
                                }
                                StatusBadge(req.status)
                            }
                            if (!req.adminComment.isNullOrBlank()) {
                                Spacer(Modifier.height(8.dp))
                                Surface(
                                    color = BlueSoftBg,
                                    shape = RoundedCornerShape(10.dp),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(
                                        text = "HR Comment: ${req.adminComment}",
                                        fontSize = 12.sp,
                                        color = AccentBlue,
                                        fontWeight = FontWeight.SemiBold,
                                        modifier = Modifier.padding(10.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        FloatingActionButton(
            onClick = { showCreateDialog = true },
            containerColor = NavyPrimary,
            contentColor = Color.White,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(16.dp)
        ) {
            Text("+", fontSize = 22.sp, fontWeight = FontWeight.Bold)
        }
    }

    if (showCreateDialog) {
        var type by remember { mutableStateOf("Annual") }
        var dateRange by remember { mutableStateOf("Dec 28 - Dec 29") }
        var days by remember { mutableStateOf("1") }
        var reason by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text(if (isKh) "ស្នើសុំឈប់សម្រាក" else "Request Leave", fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("Annual", "Special", "Sick", "Unpaid").forEach { opt ->
                            FilterChip(
                                selected = type == opt,
                                onClick = { type = opt },
                                label = { Text(opt, fontSize = 11.sp) }
                            )
                        }
                    }
                    OutlinedTextField(value = dateRange, onValueChange = { dateRange = it }, label = { Text("Date Range") })
                    OutlinedTextField(value = days, onValueChange = { days = it }, label = { Text("Days") })
                    OutlinedTextField(value = reason, onValueChange = { reason = it }, label = { Text("Reason") })
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onSubmitLeave(type, dateRange, days.toIntOrNull() ?: 1, reason)
                        showCreateDialog = false
                    },
                    enabled = reason.isNotBlank() && dateRange.isNotBlank(),
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
                ) { Text("Submit") }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun QuotaBarRow(label: String, used: Int, total: Int, barColor: Color) {
    val ratio = if (total > 0) (used.toFloat() / total.toFloat()).coerceIn(0f, 1f) else 0f
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
            Text("$used / $total days", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = NavyPrimary)
        }
        LinearProgressIndicator(
            progress = { ratio },
            color = barColor,
            trackColor = BackgroundSoft,
            modifier = Modifier
                .fillMaxWidth()
                .height(7.dp)
                .clip(RoundedCornerShape(50))
        )
    }
}
