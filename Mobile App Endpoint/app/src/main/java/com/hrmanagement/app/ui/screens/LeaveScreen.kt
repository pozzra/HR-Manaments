package com.hrmanagement.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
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
import com.hrmanagement.app.ui.components.AnimatedProgressBar
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.KhmerDatePickerDialog
import com.hrmanagement.app.ui.components.NavyHeader
import com.hrmanagement.app.ui.components.ProEmptyState
import com.hrmanagement.app.ui.components.ProSectionTitle
import com.hrmanagement.app.ui.components.StatusBadge
import com.hrmanagement.app.ui.components.formatLocalizedDate
import com.hrmanagement.app.ui.theme.*
import com.hrmanagement.app.viewmodel.HrUiState
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale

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
                            trailingText = if (isKh) "នៅសល់ ${balances?.annual?.remaining ?: 0} ថ្ងៃ" else "${balances?.annual?.remaining ?: 0} d left"
                        )
                        Spacer(Modifier.height(12.dp))
                        QuotaBarRow(
                            label = if (isKh) "ច្បាប់ប្រចាំឆ្នាំ (Annual)" else "Annual Leave",
                            used = balances?.annual?.used ?: 0,
                            total = balances?.annual?.total ?: 18,
                            barColor = AccentBlue,
                            isKh = isKh
                        )
                        Spacer(Modifier.height(10.dp))
                        QuotaBarRow(
                            label = if (isKh) "ច្បាប់ពិសេស (Special)" else "Special Leave",
                            used = balances?.special?.used ?: 0,
                            total = balances?.special?.total ?: 7,
                            barColor = SkyAccent,
                            isKh = isKh
                        )
                        Spacer(Modifier.height(10.dp))
                        QuotaBarRow(
                            label = if (isKh) "ច្បាប់គ្មានប្រាក់ឈ្នួល (Unpaid)" else "Unpaid Leave",
                            used = balances?.unpaid?.used ?: 0,
                            total = balances?.unpaid?.total ?: 6,
                            barColor = YellowText,
                            isKh = isKh
                        )
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = if (isKh) "ច្បាប់ឈឺបានប្រើ" else "Sick Leave Used",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = TextSecondary
                            )
                            Text(
                                text = if (isKh) "${balances?.sick?.daysUsed ?: 0} ថ្ងៃ" else "${balances?.sick?.daysUsed ?: 0} day(s)",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary
                            )
                        }
                    }
                }

                item {
                    ProSectionTitle(
                        title = if (isKh) "សំណើរបស់ខ្ញុំ" else "My Leave Requests",
                        trailingText = if (isKh) "សរុប ${leave?.requests?.size ?: 0}" else "${leave?.requests?.size ?: 0} total"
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
                                    Text(
                                        text = if (isKh) "${req.type} · ${req.days} ថ្ងៃ" else "${req.type} Leave · ${req.days} day(s)",
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 14.sp,
                                        color = NavyPrimary
                                    )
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
        var startDate by remember { mutableStateOf(LocalDate.now()) }
        var endDate by remember { mutableStateOf(LocalDate.now()) }
        var reason by remember { mutableStateOf("") }
        var showStartPicker by remember { mutableStateOf(false) }
        var showEndPicker by remember { mutableStateOf(false) }

        val calcDays = (ChronoUnit.DAYS.between(startDate, endDate).toInt() + 1).coerceAtLeast(1)
        val rangeFmt = DateTimeFormatter.ofPattern("MMM dd", Locale.ENGLISH)
        val formattedRange = if (startDate == endDate) {
            startDate.format(rangeFmt)
        } else {
            "${startDate.format(rangeFmt)} - ${endDate.format(rangeFmt)}"
        }

        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = {
                Text(
                    text = if (isKh) "ស្នើសុំឈប់សម្រាក" else "Request Leave",
                    fontWeight = FontWeight.Bold,
                    color = TextPrimary
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        listOf("Annual", "Special", "Sick", "Unpaid").forEach { opt ->
                            val label = if (isKh) {
                                when (opt) {
                                    "Annual" -> "ប្រចាំឆ្នាំ"
                                    "Special" -> "ពិសេស"
                                    "Sick" -> "ឈឺ"
                                    else -> "គ្មានប្រាក់ឈ្នួល"
                                }
                            } else opt
                            FilterChip(
                                selected = type == opt,
                                onClick = { type = opt },
                                label = { Text(label, fontSize = 11.sp) }
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = BackgroundSoft,
                            border = BorderStroke(1.dp, BorderSlate),
                            onClick = { showStartPicker = true },
                            modifier = Modifier.weight(1f)
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(
                                    text = if (isKh) "ថ្ងៃចាប់ផ្តើម" else "Start Date",
                                    fontSize = 10.5.sp,
                                    color = TextSecondary
                                )
                                Spacer(Modifier.height(2.dp))
                                Text(
                                    text = formatLocalizedDate(startDate, isKh),
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPrimary
                                )
                            }
                        }

                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = BackgroundSoft,
                            border = BorderStroke(1.dp, BorderSlate),
                            onClick = { showEndPicker = true },
                            modifier = Modifier.weight(1f)
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(
                                    text = if (isKh) "ថ្ងៃបញ្ចប់" else "End Date",
                                    fontSize = 10.5.sp,
                                    color = TextSecondary
                                )
                                Spacer(Modifier.height(2.dp))
                                Text(
                                    text = formatLocalizedDate(endDate, isKh),
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPrimary
                                )
                            }
                        }
                    }

                    Surface(
                        color = BlueSoftBg,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(Icons.Default.CalendarMonth, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(16.dp))
                                Text(
                                    text = if (isKh) "ចំនួនថ្ងៃឈប់សម្រាកសរុប" else "Total Leave Days",
                                    fontSize = 12.sp,
                                    color = AccentBlue,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                            Text(
                                text = if (isKh) "$calcDays ថ្ងៃ" else "$calcDays day(s)",
                                fontSize = 13.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = NavyPrimary
                            )
                        }
                    }

                    OutlinedTextField(
                        value = reason,
                        onValueChange = { reason = it },
                        label = { Text(if (isKh) "មូលហេតុឈប់សម្រាក" else "Reason") },
                        placeholder = { Text(if (isKh) "សូមបញ្ជាក់មូលហេតុ..." else "Enter reason...") },
                        shape = RoundedCornerShape(14.dp),
                        minLines = 2,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onSubmitLeave(type, formattedRange, calcDays, reason.trim())
                        showCreateDialog = false
                    },
                    enabled = reason.isNotBlank(),
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                    shape = RoundedCornerShape(12.dp)
                ) { Text(if (isKh) "ដាក់ស្នើ" else "Submit", fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text(if (isKh) "បោះបង់" else "Cancel") }
            }
        )

        if (showStartPicker) {
            KhmerDatePickerDialog(
                initialDate = startDate,
                isKh = isKh,
                onDismiss = { showStartPicker = false },
                onConfirm = { picked ->
                    startDate = picked
                    if (endDate.isBefore(picked)) endDate = picked
                    showStartPicker = false
                }
            )
        }

        if (showEndPicker) {
            KhmerDatePickerDialog(
                initialDate = endDate,
                isKh = isKh,
                onDismiss = { showEndPicker = false },
                onConfirm = { picked ->
                    endDate = if (picked.isBefore(startDate)) startDate else picked
                    showEndPicker = false
                }
            )
        }
    }
}

@Composable
private fun QuotaBarRow(label: String, used: Int, total: Int, barColor: Color, isKh: Boolean = false) {
    val ratio = if (total > 0) (used.toFloat() / total.toFloat()).coerceIn(0f, 1f) else 0f
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
            Text(
                text = if (isKh) "$used / $total ថ្ងៃ" else "$used / $total days",
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                color = NavyPrimary
            )
        }
        AnimatedProgressBar(
            targetProgress = ratio,
            barColor = barColor
        )
    }
}
