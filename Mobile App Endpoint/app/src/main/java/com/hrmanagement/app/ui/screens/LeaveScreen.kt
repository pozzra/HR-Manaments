package com.hrmanagement.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.NavyHeader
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
                title = if (isKh) "សមតុល្យការឈប់សម្រាក" else "Leave Balance"
            )

            LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    HrCard {
                        Text(
                            text = if (isKh) "កូតាឈប់សម្រាក" else "Leave Summary",
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp
                        )
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            BalanceChip("Annual", "${balances?.annual?.remaining ?: 0}/${balances?.annual?.total ?: 18} d", Modifier.weight(1f))
                            BalanceChip("Special", "${balances?.special?.used ?: 0}/${balances?.special?.total ?: 7} d", Modifier.weight(1f))
                        }
                        Spacer(Modifier.height(8.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            BalanceChip("Sick", "${balances?.sick?.daysUsed ?: 0} d", Modifier.weight(1f))
                            BalanceChip("Unpaid", "${balances?.unpaid?.used ?: 0}/${balances?.unpaid?.total ?: 6} d", Modifier.weight(1f))
                        }
                    }
                }

                item {
                    Text(
                        text = if (isKh) "សំណើរបស់ខ្ញុំ" else "My Requests",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp
                    )
                }

                val reqs = leave?.requests.orEmpty()
                if (reqs.isEmpty()) {
                    item {
                        HrCard {
                            Text("No leave requests yet.", color = TextSecondary, fontSize = 13.sp)
                        }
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
                                    Text("${req.type} Leave · ${req.days} day(s)", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                    Text("${req.dateRange} · ${req.reason}", fontSize = 12.sp, color = TextSecondary)
                                }
                                StatusBadge(req.status)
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
            title = { Text(if (isKh) "ស្នើសុំឈប់សម្រាក" else "Request Leave") },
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
                    enabled = reason.isNotBlank() && dateRange.isNotBlank()
                ) { Text("Submit") }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun BalanceChip(label: String, value: String, modifier: Modifier = Modifier) {
    Surface(
        color = BackgroundSoft,
        shape = MaterialTheme.shapes.medium,
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Text(label, fontSize = 11.sp, color = TextSecondary)
            Text(value, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = NavyPrimary)
        }
    }
}
