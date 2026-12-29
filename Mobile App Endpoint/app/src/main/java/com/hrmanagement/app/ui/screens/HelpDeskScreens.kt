package com.hrmanagement.app.ui.screens

import android.Manifest
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.util.LruCache
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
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
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.ContextCompat
import com.hrmanagement.app.data.model.HelpDeskTicket
import com.hrmanagement.app.data.model.TicketReply
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.NavyHeader
import com.hrmanagement.app.ui.components.ProEmptyState
import com.hrmanagement.app.ui.components.StatusBadge
import com.hrmanagement.app.ui.theme.*
import com.hrmanagement.app.viewmodel.HrUiState
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream

private object ChatImageCache {
    private val cache = object : LruCache<String, Bitmap>(24) {}
    fun get(key: String): Bitmap? = cache.get(key)
    fun put(key: String, bmp: Bitmap) { cache.put(key, bmp) }
}

@Composable
fun HelpDeskScreen(
    state: HrUiState,
    initialTicketId: String? = null,
    onConsumeInitialTicket: () -> Unit = {},
    onChangeFilter: (String, String) -> Unit,
    onCreateTicket: (String, String, String, String, String) -> Unit,
    onReplyTicket: (String, String, String?, String?) -> Unit,
    onUpdateReply: (String, String, String) -> Unit = { _, _, _ -> },
    onDeleteReply: (String, String) -> Unit = { _, _ -> }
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
        BackHandler { selectedTicket = null }
        TicketDetailScreen(
            ticket = freshSelected,
            currentUserName = state.home?.user?.name ?: "",
            onBack = { selectedTicket = null },
            onSendReply = { msg, img, voice ->
                onReplyTicket(freshSelected.id, msg, img, voice)
            },
            onUpdateReply = { replyId, msg ->
                onUpdateReply(freshSelected.id, replyId, msg)
            },
            onDeleteReply = { replyId ->
                onDeleteReply(freshSelected.id, replyId)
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
                subtitle = if (isKh) "សំណើជំនួយ IT និងក្រុមការងារ" else "IT Support & Team Queue"
            )

            val scopes = if (isKh) {
                listOf("my" to "សំណើរបស់ខ្ញុំ", "team" to "សំណើក្រុម", "assigned" to "បានប្រគល់")
            } else {
                listOf("my" to "My Requests", "team" to "Team Queue", "assigned" to "Assigned")
            }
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
                    val label = if (isKh) {
                        when (st) {
                            "All" -> "ទាំងអស់"
                            "Open" -> "កំពុងបើក"
                            "In Progress" -> "កំពុងដោះស្រាយ"
                            "Resolved" -> "បានដោះស្រាយ"
                            else -> st
                        }
                    } else st
                    FilterChip(
                        selected = state.ticketStatusFilter == st,
                        onClick = { onChangeFilter(state.ticketScope, st) },
                        label = { Text(label, fontSize = 12.sp) }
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
                            title = if (isKh) "មិនមានសំណើជំនួយទេ" else "No Support Tickets",
                            subtitle = if (isKh) "ចុច + ខាងក្រោមដើម្បីបង្កើតសំណើថ្មី" else "Tap + below to create a new IT support ticket"
                        )
                    }
                } else {
                    itemsIndexed(ticketList, key = { idx, ticket -> "${ticket.id}_$idx" }) { _, ticket ->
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
                                "${ticket.supportType} · ${ticket.issueType} · ${ticket.replies.size} messages",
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
            title = {
                Text(
                    text = if (isKh) "បង្កើតសំណើជំនួយ IT ថ្មី" else "New Support Ticket",
                    fontWeight = FontWeight.Bold,
                    color = TextPrimary
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it },
                        label = { Text(if (isKh) "ចំណងជើងបញ្ហា" else "Ticket Title") },
                        placeholder = { Text(if (isKh) "ឧ. បញ្ហាអ៊ីនធឺណិត ឬកុំព្យូទ័រ..." else "e.g. Wi-Fi or laptop issue...") },
                        shape = RoundedCornerShape(14.dp),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Text(
                        text = if (isKh) "ប្រភេទបញ្ហា" else "Issue Category",
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = TextSecondary
                    )
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        listOf(
                            "Computer / hardware",
                            "Network / VPN",
                            "Software / Email",
                            "HR / Other"
                        ).forEach { cat ->
                            FilterChip(
                                selected = issueType == cat,
                                onClick = { issueType = cat },
                                label = { Text(cat, fontSize = 10.5.sp) }
                            )
                        }
                    }

                    Text(
                        text = if (isKh) "កម្រិតអាទិភាព" else "Priority",
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = TextSecondary
                    )
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        listOf("Low", "Medium", "High", "Urgent").forEach { p ->
                            val pLabel = if (isKh) {
                                when (p) {
                                    "Low" -> "ទាប"
                                    "Medium" -> "មធ្យម"
                                    "High" -> "ខ្ពស់"
                                    else -> "បន្ទាន់"
                                }
                            } else p
                            FilterChip(
                                selected = priority == p,
                                onClick = { priority = p },
                                label = { Text(pLabel, fontSize = 10.5.sp) }
                            )
                        }
                    }

                    OutlinedTextField(
                        value = desc,
                        onValueChange = { desc = it },
                        label = { Text(if (isKh) "ព័ត៌មានលម្អិត" else "Description") },
                        placeholder = { Text(if (isKh) "រៀបរាប់ពីបញ្ហាដែលកំពុងជួបប្រទះ..." else "Describe the issue...") },
                        shape = RoundedCornerShape(14.dp),
                        minLines = 2,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onCreateTicket(title.trim(), "IT Support", issueType, priority, desc.trim())
                        showCreateDialog = false
                    },
                    enabled = title.isNotBlank(),
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                    shape = RoundedCornerShape(12.dp)
                ) { Text(if (isKh) "បង្កើតសំណើ" else "Create", fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) {
                    Text(if (isKh) "បោះបង់" else "Cancel")
                }
            }
        )
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun TicketDetailScreen(
    ticket: HelpDeskTicket,
    currentUserName: String,
    onBack: () -> Unit,
    onSendReply: (String, String?, String?) -> Unit,
    onUpdateReply: (String, String) -> Unit,
    onDeleteReply: (String) -> Unit
) {
    val context = LocalContext.current
    val listState = rememberLazyListState()
    var replyText by remember { mutableStateOf("") }
    var pendingImageDataUrl by remember { mutableStateOf<String?>(null) }
    var pendingVoiceDataUrl by remember { mutableStateOf<String?>(null) }
    var isRecording by remember { mutableStateOf(false) }
    var recorderRef by remember { mutableStateOf<MediaRecorder?>(null) }
    var voiceTempFile by remember { mutableStateOf<File?>(null) }
    var playingReplyId by remember { mutableStateOf<String?>(null) }
    var mediaPlayerRef by remember { mutableStateOf<MediaPlayer?>(null) }

    var fullScreenImageUrl by remember { mutableStateOf<String?>(null) }
    var actionTargetReply by remember { mutableStateOf<TicketReply?>(null) }
    var editingReply by remember { mutableStateOf<TicketReply?>(null) }
    var editMessageText by remember { mutableStateOf("") }

    LaunchedEffect(ticket.replies.size) {
        if (ticket.replies.isNotEmpty()) {
            listState.animateScrollToItem(ticket.replies.size)
        }
    }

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
                setOnCompletionListener { playingReplyId = null }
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
            .imePadding()
    ) {
        NavyHeader(
            title = ticket.id,
            subtitle = ticket.title,
            onBack = onBack
        )

        LazyColumn(
            state = listState,
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item(key = "ticket_info") {
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = SurfaceWhite,
                    border = BorderStroke(1.dp, BorderSlate),
                    shadowElevation = 2.dp,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "${ticket.supportType} · ${ticket.issueType}",
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.5.sp,
                                color = TextPrimary,
                                modifier = Modifier.weight(1f)
                            )
                            StatusBadge(ticket.status)
                        }
                        Text(
                            text = "Priority: ${ticket.priority} · Assigned: ${ticket.assignedTo}",
                            fontSize = 12.sp,
                            color = TextSecondary
                        )
                        Text(
                            text = "Tip: Tap & hold your message to Edit or Delete",
                            fontSize = 11.sp,
                            color = AccentBlue,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }
            }

            itemsIndexed(ticket.replies, key = { idx, r -> "${r.id}_$idx" }) { _, r ->
                val isAdmin = r.role.equals("Admin", ignoreCase = true)
                val isOwn = !isAdmin && r.author.equals(currentUserName, ignoreCase = true)

                val decodedBitmap by produceState<Bitmap?>(initialValue = ChatImageCache.get(r.id), r.imageUrl) {
                    if (!r.imageUrl.isNullOrBlank() && value == null) {
                        value = withContext(Dispatchers.Default) {
                            decodeDataUriBitmap(r.imageUrl)?.also { ChatImageCache.put(r.id, it) }
                        }
                    }
                }

                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = if (isAdmin) Alignment.Start else Alignment.End
                ) {
                    Surface(
                        color = if (isAdmin) SurfaceWhite else NavyPrimary,
                        shape = RoundedCornerShape(
                            topStart = 18.dp,
                            topEnd = 18.dp,
                            bottomStart = if (isAdmin) 4.dp else 18.dp,
                            bottomEnd = if (isAdmin) 18.dp else 4.dp
                        ),
                        shadowElevation = 1.5.dp,
                        modifier = Modifier
                            .widthIn(min = 120.dp, max = 295.dp)
                            .combinedClickable(
                                onClick = {},
                                onLongClick = {
                                    if (isOwn) actionTargetReply = r
                                }
                            )
                    ) {
                        Column(
                            modifier = Modifier.padding(horizontal = 13.dp, vertical = 10.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "${r.author} · ${r.time}",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 10.sp,
                                    color = if (isAdmin) AccentBlue else Color(0xFFBFDBFE)
                                )
                                if (isOwn) {
                                    Icon(
                                        imageVector = Icons.Default.MoreVert,
                                        contentDescription = "Message options",
                                        tint = Color(0xFFBFDBFE),
                                        modifier = Modifier
                                            .size(15.dp)
                                            .clickable { actionTargetReply = r }
                                    )
                                }
                            }

                            if (r.message.isNotBlank()) {
                                Text(
                                    text = r.message,
                                    fontSize = 13.5.sp,
                                    color = if (isAdmin) TextPrimary else Color.White
                                )
                            }

                            decodedBitmap?.let { bmp ->
                                Box {
                                    Image(
                                        bitmap = bmp.asImageBitmap(),
                                        contentDescription = "Attachment",
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(175.dp)
                                            .clip(RoundedCornerShape(12.dp))
                                            .clickable { fullScreenImageUrl = r.imageUrl }
                                    )
                                    Surface(
                                        color = Color.Black.copy(alpha = 0.5f),
                                        shape = RoundedCornerShape(8.dp),
                                        modifier = Modifier
                                            .align(Alignment.BottomEnd)
                                            .padding(6.dp)
                                    ) {
                                        Text(
                                            text = "Tap to view",
                                            color = Color.White,
                                            fontSize = 10.sp,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 3.dp)
                                        )
                                    }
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

        // Modern Messenger-style input bar
        Surface(
            color = SurfaceWhite,
            shadowElevation = 10.dp,
            border = BorderStroke(1.dp, BorderSlate),
            shape = RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp)
        ) {
            Column(
                modifier = Modifier
                    .navigationBarsPadding()
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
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
                                    Text("Image ready", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = AccentBlue)
                                    Icon(
                                        Icons.Default.Close,
                                        contentDescription = "Remove",
                                        tint = RedText,
                                        modifier = Modifier.size(16.dp).clickable { pendingImageDataUrl = null }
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
                                    Text("Voice ready", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = GreenText)
                                    Icon(
                                        Icons.Default.Close,
                                        contentDescription = "Remove",
                                        tint = RedText,
                                        modifier = Modifier.size(16.dp).clickable { pendingVoiceDataUrl = null }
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
                        color = BlueSoftBg,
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
                        color = if (isRecording) RedBg else BlueSoftBg,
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
                        placeholder = { Text(if (isRecording) "Recording voice..." else "Type message...") },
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

    // Message Edit / Delete Options Dialog
    actionTargetReply?.let { target ->
        AlertDialog(
            onDismissRequest = { actionTargetReply = null },
            title = { Text("Message Options", fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (target.message.isNotBlank()) {
                        Button(
                            onClick = {
                                editingReply = target
                                editMessageText = target.message
                                actionTargetReply = null
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = AccentBlue),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.Edit, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text("Edit Message")
                        }
                    }
                    Button(
                        onClick = {
                            onDeleteReply(target.id)
                            actionTargetReply = null
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = RedText),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.Delete, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text("Delete Message")
                    }
                }
            },
            confirmButton = {},
            dismissButton = {
                TextButton(onClick = { actionTargetReply = null }) { Text("Cancel") }
            }
        )
    }

    // Edit Message Text Dialog
    editingReply?.let { target ->
        AlertDialog(
            onDismissRequest = { editingReply = null },
            title = { Text("Edit Message", fontWeight = FontWeight.Bold) },
            text = {
                OutlinedTextField(
                    value = editMessageText,
                    onValueChange = { editMessageText = it },
                    label = { Text("Message") },
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (editMessageText.isNotBlank()) {
                            onUpdateReply(target.id, editMessageText.trim())
                            editingReply = null
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
                ) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { editingReply = null }) { Text("Cancel") }
            }
        )
    }

    // Full-Screen Image Viewer + Save to Device
    fullScreenImageUrl?.let { imgUrl ->
        val fullBmp = remember(imgUrl) { decodeDataUriBitmap(imgUrl) }
        Dialog(
            onDismissRequest = { fullScreenImageUrl = null },
            properties = DialogProperties(usePlatformDefaultWidth = false)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black)
            ) {
                if (fullBmp != null) {
                    Image(
                        bitmap = fullBmp.asImageBitmap(),
                        contentDescription = "Full screen image",
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(12.dp)
                    )
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .statusBarsPadding()
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Surface(
                        shape = CircleShape,
                        color = Color.White.copy(alpha = 0.2f),
                        onClick = { fullScreenImageUrl = null }
                    ) {
                        Icon(
                            Icons.Default.Close,
                            contentDescription = "Close",
                            tint = Color.White,
                            modifier = Modifier.padding(10.dp)
                        )
                    }

                    if (fullBmp != null) {
                        Button(
                            onClick = {
                                val saved = saveBitmapToGallery(context, fullBmp)
                                Toast.makeText(
                                    context,
                                    if (saved) "Saved image to Gallery!" else "Failed to save image",
                                    Toast.LENGTH_SHORT
                                ).show()
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            Icon(Icons.Default.Download, contentDescription = null)
                            Spacer(Modifier.width(6.dp))
                            Text("Save to Phone", fontWeight = FontWeight.Bold)
                        }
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

private fun saveBitmapToGallery(context: Context, bitmap: Bitmap): Boolean {
    return try {
        val filename = "HR_Image_${System.currentTimeMillis()}.jpg"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Images.Media.DISPLAY_NAME, filename)
                put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
                put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/HR Management")
                put(MediaStore.Images.Media.IS_PENDING, 1)
            }
            val uri = context.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                ?: return false
            context.contentResolver.openOutputStream(uri)?.use { out ->
                bitmap.compress(Bitmap.CompressFormat.JPEG, 95, out)
            }
            values.clear()
            values.put(MediaStore.Images.Media.IS_PENDING, 0)
            context.contentResolver.update(uri, values, null, null)
            true
        } else {
            val dir = File(
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
                "HR Management"
            )
            if (!dir.exists()) dir.mkdirs()
            val file = File(dir, filename)
            FileOutputStream(file).use { out ->
                bitmap.compress(Bitmap.CompressFormat.JPEG, 95, out)
            }
            true
        }
    } catch (_: Exception) {
        false
    }
}
