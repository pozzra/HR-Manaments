package com.hrmanagement.app.ui.screens

import android.Manifest
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.hrmanagement.app.data.model.HelpDeskTicket
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.NavyHeader
import com.hrmanagement.app.ui.components.ProEmptyState
import com.hrmanagement.app.ui.components.StatusBadge
import com.hrmanagement.app.ui.theme.*
import com.hrmanagement.app.viewmodel.HrUiState
import java.io.ByteArrayOutputStream
import java.io.File

@Composable
fun HelpDeskScreen(
    state: HrUiState,
    initialTicketId: String? = null,
    onConsumeInitialTicket: () -> Unit = {},
    onChangeFilter: (String, String) -> Unit,
    onCreateTicket: (String, String, String, String, String) -> Unit,
    onReplyTicket: (String, String, String?, String?) -> Unit
) {
    val isKh = state.language == "KH"
    var selectedTicket by remember { mutableStateOf<HelpDeskTicket?>(null) }
    var showCreateDialog by remember { mutableStateOf(false) }

    LaunchedEffect(initialTicketId, state.tickets) {
        if (!initialTicketId.isNullOrBlank()) {
            val found = state.tickets?.tickets?.find {
                it.id.equals(initialTicketId, ignoreCase = true)
            }
            if (found != null) {
                selectedTicket = found
                onConsumeInitialTicket()
            }
        }
    }

    val freshSelected = selectedTicket?.let { sel ->
        state.tickets?.tickets?.find { it.id == sel.id } ?: sel
    }

    if (freshSelected != null) {
        TicketDetailScreen(
            ticket = freshSelected,
            onBack = { selectedTicket = null },
            onSendReply = { msg, img, voice ->
                onReplyTicket(freshSelected.id, msg, img, voice)
            }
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
    onSendReply: (String, String?, String?) -> Unit
) {
    val context = LocalContext.current
    var replyText by remember { mutableStateOf("") }
    var pendingImageDataUrl by remember { mutableStateOf<String?>(null) }
    var pendingVoiceDataUrl by remember { mutableStateOf<String?>(null) }
    var isRecording by remember { mutableStateOf(false) }
    var recorderRef by remember { mutableStateOf<MediaRecorder?>(null) }
    var voiceTempFile by remember { mutableStateOf<File?>(null) }
    var playingReplyId by remember { mutableStateOf<String?>(null) }
    var mediaPlayerRef by remember { mutableStateOf<MediaPlayer?>(null) }

    DisposableEffect(Unit) {
        onDispose {
            try { recorderRef?.release() } catch (_: Exception) {}
            try { mediaPlayerRef?.release() } catch (_: Exception) {}
        }
    }

    val imagePickerLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        if (uri != null) {
            try {
                context.contentResolver.openInputStream(uri)?.use { stream ->
                    val bmp = BitmapFactory.decodeStream(stream)
                    if (bmp != null) {
                        val maxDim = 900f
                        val scale = minOf(maxDim / bmp.width, maxDim / bmp.height, 1f)
                        val resized = if (scale < 1f) {
                            Bitmap.createScaledBitmap(
                                bmp,
                                (bmp.width * scale).toInt(),
                                (bmp.height * scale).toInt(),
                                true
                            )
                        } else bmp
                        val out = ByteArrayOutputStream()
                        resized.compress(Bitmap.CompressFormat.JPEG, 75, out)
                        val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
                        pendingImageDataUrl = "data:image/jpeg;base64,$b64"
                    }
                }
            } catch (_: Exception) {}
        }
    }

    fun startRecording() {
        try {
            val file = File(context.cacheDir, "voice_${System.currentTimeMillis()}.m4a")
            val rec = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                MediaRecorder(context)
            } else {
                @Suppress("DEPRECATION")
                MediaRecorder()
            }
            rec.setAudioSource(MediaRecorder.AudioSource.MIC)
            rec.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            rec.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            rec.setAudioEncodingBitRate(64000)
            rec.setAudioSamplingRate(22050)
            rec.setOutputFile(file.absolutePath)
            rec.prepare()
            rec.start()
            voiceTempFile = file
            recorderRef = rec
            isRecording = true
        } catch (_: Exception) {
            isRecording = false
        }
    }

    fun stopRecording() {
        try {
            recorderRef?.stop()
            recorderRef?.release()
        } catch (_: Exception) {}
        recorderRef = null
        isRecording = false
        voiceTempFile?.let { file ->
            if (file.exists() && file.length() > 0) {
                val bytes = file.readBytes()
                val b64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
                pendingVoiceDataUrl = "data:audio/mp4;base64,$b64"
            }
        }
    }

    val micPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) startRecording()
    }

    fun togglePlayVoice(replyId: String, voiceDataUrl: String) {
        if (playingReplyId == replyId) {
            try { mediaPlayerRef?.stop(); mediaPlayerRef?.release() } catch (_: Exception) {}
            mediaPlayerRef = null
            playingReplyId = null
            return
        }
        try {
            mediaPlayerRef?.release()
            val commaIdx = voiceDataUrl.indexOf(',')
            val b64 = if (commaIdx >= 0) voiceDataUrl.substring(commaIdx + 1) else voiceDataUrl
            val bytes = Base64.decode(b64, Base64.DEFAULT)
            val ext = if (voiceDataUrl.contains("webm")) "webm" else "m4a"
            val tmp = File(context.cacheDir, "play_${replyId}.$ext")
            tmp.writeBytes(bytes)
            val mp = MediaPlayer().apply {
                setDataSource(tmp.absolutePath)
                prepare()
                setOnCompletionListener {
                    playingReplyId = null
                }
                start()
            }
            mediaPlayerRef = mp
            playingReplyId = replyId
        } catch (_: Exception) {
            playingReplyId = null
        }
    }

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
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(
                                text = "${r.author} · ${r.time}",
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp,
                                color = if (isAdmin) AccentBlue else Color(0xFFBFDBFE)
                            )
                            if (r.message.isNotBlank()) {
                                Text(
                                    text = r.message,
                                    fontSize = 13.sp,
                                    color = if (isAdmin) TextPrimary else Color.White
                                )
                            }
                            if (!r.imageUrl.isNullOrBlank()) {
                                val imgBmp = remember(r.imageUrl) { decodeDataUriBitmap(r.imageUrl) }
                                if (imgBmp != null) {
                                    Image(
                                        bitmap = imgBmp.asImageBitmap(),
                                        contentDescription = "Attachment",
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(170.dp)
                                            .clip(RoundedCornerShape(12.dp))
                                    )
                                }
                            }
                            if (!r.voiceUrl.isNullOrBlank()) {
                                val isPlaying = playingReplyId == r.id
                                Surface(
                                    color = if (isAdmin) BlueSoftBg else Color.White.copy(alpha = 0.16f),
                                    shape = RoundedCornerShape(12.dp),
                                    onClick = { togglePlayVoice(r.id, r.voiceUrl) }
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Icon(
                                            imageVector = if (isPlaying) Icons.Default.Stop else Icons.Default.PlayArrow,
                                            contentDescription = "Play voice",
                                            tint = if (isAdmin) NavyPrimary else Color.White
                                        )
                                        Text(
                                            text = if (isPlaying) "Playing voice..." else "Voice message",
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (isAdmin) NavyPrimary else Color.White
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        Surface(
            color = SurfaceWhite,
            shadowElevation = 6.dp
        ) {
            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                if (pendingImageDataUrl != null || pendingVoiceDataUrl != null) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        if (pendingImageDataUrl != null) {
                            Surface(color = BlueSoftBg, shape = RoundedCornerShape(10.dp)) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Icon(Icons.Default.Image, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(16.dp))
                                    Text("Image attached", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = AccentBlue)
                                    Icon(
                                        Icons.Default.Close,
                                        contentDescription = "Remove",
                                        tint = RedText,
                                        modifier = Modifier
                                            .size(16.dp)
                                            .clickable { pendingImageDataUrl = null }
                                    )
                                }
                            }
                        }
                        if (pendingVoiceDataUrl != null) {
                            Surface(color = GreenBg, shape = RoundedCornerShape(10.dp)) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Icon(Icons.Default.Mic, contentDescription = null, tint = GreenText, modifier = Modifier.size(16.dp))
                                    Text("Voice recorded", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = GreenText)
                                    Icon(
                                        Icons.Default.Close,
                                        contentDescription = "Remove",
                                        tint = RedText,
                                        modifier = Modifier
                                            .size(16.dp)
                                            .clickable { pendingVoiceDataUrl = null }
                                    )
                                }
                            }
                        }
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Surface(
                        shape = CircleShape,
                        color = BackgroundSoft,
                        onClick = { imagePickerLauncher.launch("image/*") }
                    ) {
                        Icon(
                            Icons.Default.Image,
                            contentDescription = "Attach Image",
                            tint = AccentBlue,
                            modifier = Modifier.padding(10.dp)
                        )
                    }

                    Surface(
                        shape = CircleShape,
                        color = if (isRecording) RedBg else BackgroundSoft,
                        onClick = {
                            if (isRecording) {
                                stopRecording()
                            } else if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                                startRecording()
                            } else {
                                micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                            }
                        }
                    ) {
                        Icon(
                            imageVector = if (isRecording) Icons.Default.Stop else Icons.Default.Mic,
                            contentDescription = "Record Voice",
                            tint = if (isRecording) RedText else AccentBlue,
                            modifier = Modifier.padding(10.dp)
                        )
                    }

                    OutlinedTextField(
                        value = replyText,
                        onValueChange = { replyText = it },
                        placeholder = { Text(if (isRecording) "Recording..." else "Message...") },
                        shape = RoundedCornerShape(24.dp),
                        modifier = Modifier.weight(1f),
                        singleLine = true
                    )

                    Surface(
                        shape = CircleShape,
                        color = NavyPrimary,
                        onClick = {
                            if (replyText.isNotBlank() || pendingImageDataUrl != null || pendingVoiceDataUrl != null) {
                                onSendReply(replyText.trim(), pendingImageDataUrl, pendingVoiceDataUrl)
                                replyText = ""
                                pendingImageDataUrl = null
                                pendingVoiceDataUrl = null
                            }
                        }
                    ) {
                        Icon(
                            Icons.Default.Send,
                            contentDescription = "Send",
                            tint = Color.White,
                            modifier = Modifier.padding(11.dp)
                        )
                    }
                }
            }
        }
    }
}

private fun decodeDataUriBitmap(dataUri: String): Bitmap? {
    return try {
        val commaIdx = dataUri.indexOf(',')
        val b64 = if (commaIdx >= 0) dataUri.substring(commaIdx + 1) else dataUri
        val bytes = Base64.decode(b64, Base64.DEFAULT)
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
    } catch (_: Exception) {
        null
    }
}
