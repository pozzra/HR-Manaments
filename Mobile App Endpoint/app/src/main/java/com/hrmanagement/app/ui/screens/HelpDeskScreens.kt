package com.hrmanagement.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.SupportAgent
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
import com.hrmanagement.app.ui.components.ProEmptyState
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
            NavyHeader(
                title = if (isKh) "ជំនួយបច្ចេកទេស IT" else "Help Desk",
                subtitle = "IT Support & Team Queue"
            )

            // Scope Tabs
            val scopes = listOf("my" to "My Requests", "team" to "Team Queue", "assigned" to "Assigned")
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp)
                    .background(SurfaceWhite, RoundedCornerShape(14.dp))
                    .padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                scopes.forEach { (key, label) ->
                    val active = state.ticketScope == key
                    Surface(
                        color = if (active) NavyPrimary else Color.Transparent,
                        shape = RoundedCornerShape(10.dp),
                        onClick = { onChangeFilter(key, state.ticketStatusFilter) },
                        modifier = Modifier.weight(1f)
                    ) {
                        Box(
                            modifier = Modifier.padding(vertical = 8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = label,
                                color = if (active) Color.White else TextSecondary,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp
                            )
                        }
                    }
                }
            }

            // Status Filter Pills
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 4.dp),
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

            val ticketList = state.tickets?.tickets.orEmpty()
            LazyColumn(
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (ticketList.isEmpty()) {
                    item {
                        ProEmptyState(
                            icon = Icons.Default.SupportAgent,
                            title = "No Support Tickets",
                            subtitle = "Tap + below to create a new IT support ticket"
                        )
                    }
                } else {
                    items(ticketList) { ticket ->
                        HrCard(modifier = Modifier.clickable { selectedTicket = ticket }) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(ticket.id, fontWeight = FontWeight.ExtraBold, fontSize = 12.sp, color = AccentBlue)
                                    StatusBadge(ticket.priority)
                                }
                                StatusBadge(ticket.status)
                            }
                            Spacer(Modifier.height(6.dp))
                            Text(ticket.title, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextPrimary)
                            Spacer(Modifier.height(2.dp))
                            Text(
                                "${ticket.supportType} · ${ticket.issueType} · ${ticket.replies.size} replies",
                                fontSize = 12.sp,
                                color = TextSecondary
                            )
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
        var title by remember { mutableStateOf("") }
        var issueType by remember { mutableStateOf("Computer / hardware") }
        var priority by remember { mutableStateOf("Medium") }
        var desc by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text("New Support Ticket", fontWeight = FontWeight.Bold) },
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
                    enabled = title.isNotBlank(),
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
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
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("${ticket.supportType} · ${ticket.issueType}", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        StatusBadge(ticket.status)
                    }
                    Spacer(Modifier.height(6.dp))
                    Text("Priority: ${ticket.priority} · Assigned: ${ticket.assignedTo}", fontSize = 12.sp, color = TextSecondary)
                }
            }

            items(ticket.replies) { r ->
                val isAdmin = r.role.equals("Admin", ignoreCase = true)
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = if (isAdmin) Alignment.Start else Alignment.End
                ) {
                    Surface(
                        color = if (isAdmin) SurfaceWhite else NavyPrimary,
                        shape = RoundedCornerShape(
                            topStart = 16.dp,
                            topEnd = 16.dp,
                            bottomStart = if (isAdmin) 4.dp else 16.dp,
                            bottomEnd = if (isAdmin) 16.dp else 4.dp
                        ),
                        shadowElevation = 1.dp,
                        modifier = Modifier.widthIn(max = 290.dp)
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(
                                text = "${r.author} · ${r.time}",
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp,
                                color = if (isAdmin) AccentBlue else Color(0xFFBFDBFE)
                            )
                            Spacer(Modifier.height(3.dp))
                            Text(
                                text = r.message,
                                fontSize = 13.sp,
                                color = if (isAdmin) TextPrimary else Color.White
                            )
                        }
                    }
                }
            }
        }

        Surface(
            color = SurfaceWhite,
            shadowElevation = 6.dp
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = replyText,
                    onValueChange = { replyText = it },
                    placeholder = { Text("Write a reply...") },
                    shape = RoundedCornerShape(24.dp),
                    modifier = Modifier.weight(1f),
                    singleLine = true
                )
                Spacer(Modifier.width(8.dp))
                Surface(
                    shape = RoundedCornerShape(50),
                    color = NavyPrimary,
                    onClick = {
                        if (replyText.isNotBlank()) {
                            onSendReply(replyText.trim())
                            replyText = ""
                        }
                    }
                ) {
                    Icon(
                        Icons.Default.Send,
                        contentDescription = "Send",
                        tint = Color.White,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }
        }
    }
}
