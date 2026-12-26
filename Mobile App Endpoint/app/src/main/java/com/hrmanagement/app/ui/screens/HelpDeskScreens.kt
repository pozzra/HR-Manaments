package com.hrmanagement.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.hrmanagement.app.data.model.HelpDeskTicket
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.NavyHeader
import com.hrmanagement.app.ui.components.StatusBadge
import com.hrmanagement.app.ui.theme.*
import com.hrmanagement.app.viewmodel.HrUiState

@Composable
fun HelpDeskScreen(
    state: HrUiState,
    onChangeFilter: (String, String) -> Unit,
    onCreateTicket: (String, String, String, String, String) -> Unit,
    onReplyTicket: (String, String) -> Unit
) {
    val isKh = state.language == "KH"
    var selectedTicket by remember { mutableStateOf<HelpDeskTicket?>(null) }
    var showCreateDialog by remember { mutableStateOf(false) }

    // Keep selected ticket fresh when list refreshes
    val freshSelected = selectedTicket?.let { sel ->
        state.tickets?.tickets?.find { it.id == sel.id } ?: sel
    }

    if (freshSelected != null) {
        TicketDetailScreen(
            ticket = freshSelected,
            onBack = { selectedTicket = null },
            onSendReply = { msg -> onReplyTicket(freshSelected.id, msg) }
        )
        return
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        Column(modifier = Modifier.fillMaxSize()) {
            NavyHeader(title = if (isKh) "ជំនួយបច្ចេកទេស IT" else "Help Desk")

            // Scope Tabs
            val scopes = listOf("my" to "My Requests", "team" to "Team Queue", "assigned" to "Assigned")
            TabRow(
                selectedTabIndex = scopes.indexOfFirst { it.first == state.ticketScope }.coerceAtLeast(0),
                containerColor = SurfaceWhite
            ) {
                scopes.forEach { (key, label) ->
                    Tab(
                        selected = state.ticketScope == key,
                        onClick = { onChangeFilter(key, state.ticketStatusFilter) },
                        text = { Text(label, fontSize = 12.sp) }
                    )
                }
            }

            // Status Filter Pills
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("All", "Open", "In Progress", "Resolved").forEach { st ->
                    FilterChip(
                        selected = state.ticketStatusFilter == st,
                        onClick = { onChangeFilter(state.ticketScope, st) },
                        label = { Text(st, fontSize = 12.sp) }
                    )
                }
            }

            LazyColumn(
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(state.tickets?.tickets.orEmpty()) { ticket ->
                    HrCard(modifier = Modifier.clickable { selectedTicket = ticket }) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("${ticket.id} · ${ticket.priority}", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = AccentBlue)
                            StatusBadge(ticket.status)
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(ticket.title, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextPrimary)
                        Text("${ticket.supportType} · ${ticket.issueType}", fontSize = 12.sp, color = TextSecondary)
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
        var title by remember { mutableStateOf("") }
        var issueType by remember { mutableStateOf("Computer / hardware") }
        var priority by remember { mutableStateOf("Medium") }
        var desc by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text("New Support Ticket") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Title") })
                    OutlinedTextField(value = issueType, onValueChange = { issueType = it }, label = { Text("Issue Type") })
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("Low", "Medium", "High", "Urgent").forEach { p ->
                            FilterChip(
                                selected = priority == p,
                                onClick = { priority = p },
                                label = { Text(p, fontSize = 10.sp) }
                            )
                        }
                    }
                    OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Description") })
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onCreateTicket(title, "IT Support", issueType, priority, desc)
                        showCreateDialog = false
                    },
                    enabled = title.isNotBlank()
                ) { Text("Create") }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun TicketDetailScreen(
    ticket: HelpDeskTicket,
    onBack: () -> Unit,
    onSendReply: (String) -> Unit
) {
    var replyText by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        NavyHeader(
            title = ticket.id,
            subtitle = ticket.title,
            trailing = {
                IconButton(onClick = onBack) {
                    Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = Color.White)
                }
            }
        )

        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item {
                HrCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("Status", fontWeight = FontWeight.Bold)
                        StatusBadge(ticket.status)
                    }
                    Spacer(Modifier.height(6.dp))
                    Text("Support: ${ticket.supportType}", fontSize = 13.sp)
                    Text("Issue: ${ticket.issueType}", fontSize = 13.sp)
                    Text("Priority: ${ticket.priority}", fontSize = 13.sp)
                    Text("Assigned: ${ticket.assignedTo}", fontSize = 13.sp)
                }
            }

            items(ticket.replies) { r ->
                HrCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("${r.author} (${r.role})", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = AccentBlue)
                        Text(r.time, fontSize = 11.sp, color = TextSecondary)
                    }
                    Spacer(Modifier.height(4.dp))
                    Text(r.message, fontSize = 13.sp)
                }
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(SurfaceWhite)
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedTextField(
                value = replyText,
                onValueChange = { replyText = it },
                placeholder = { Text("Write a reply...") },
                modifier = Modifier.weight(1f),
                singleLine = true
            )
            Spacer(Modifier.width(8.dp))
            IconButton(
                onClick = {
                    if (replyText.isNotBlank()) {
                        onSendReply(replyText.trim())
                        replyText = ""
                    }
                }
            ) {
                Icon(Icons.Default.Send, contentDescription = "Send", tint = NavyPrimary)
            }
        }
    }
}
