package com.hrmanagement.app.ui.screens

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.location.Location
import android.os.Build
import android.os.SystemClock
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.animation.core.*
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.FlashOff
import androidx.compose.material.icons.filled.FlashOn
import androidx.compose.material.icons.filled.FlashlightOff
import androidx.compose.material.icons.filled.FlashlightOn
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.google.android.gms.location.CurrentLocationRequest
import com.google.android.gms.location.Granularity
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.android.gms.tasks.CancellationTokenSource
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import com.hrmanagement.app.ui.components.HrCard
import com.hrmanagement.app.ui.components.NavyHeader
import com.hrmanagement.app.ui.components.ProEmptyState
import com.hrmanagement.app.ui.components.ProSectionTitle
import com.hrmanagement.app.ui.components.StatusBadge
import com.hrmanagement.app.ui.theme.*
import com.hrmanagement.app.viewmodel.HrUiState
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.TextStyle
import java.util.Locale
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

@Composable
fun AttendanceScreen(
    state: HrUiState,
    onOpenQrScanner: () -> Unit,
    onSubmitLateRequest: (String, String, String) -> Unit
) {
    val isKh = state.language == "KH"
    var selectedTab by remember { mutableIntStateOf(0) }
    var showLateDialog by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BackgroundSoft)
    ) {
        NavyHeader(
            title = if (isKh) "វត្តមាន" else "Attendance",
            subtitle = "Today: ${state.attendance?.todayAttendance ?: "Present"}",
            trailing = {
                Surface(
                    shape = CircleShape,
                    color = Color.White.copy(alpha = 0.18f),
                    onClick = onOpenQrScanner
                ) {
                    Icon(
                        Icons.Default.QrCodeScanner,
                        contentDescription = "QR Scan",
                        tint = Color.White,
                        modifier = Modifier.padding(10.dp)
                    )
                }
            }
        )

        // Pro Segmented Pill Tabs
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp)
                .background(SurfaceWhite, RoundedCornerShape(16.dp))
                .padding(4.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            listOf(
                0 to (if (isKh) "កំណត់ត្រាវត្តមាន" else "Attendance"),
                1 to (if (isKh) "សំណើមកយឺត" else "Late Requests (${state.attendance?.lateRequests?.size ?: 0})")
            ).forEach { (idx, label) ->
                val active = selectedTab == idx
                Surface(
                    color = if (active) NavyPrimary else Color.Transparent,
                    shape = RoundedCornerShape(12.dp),
                    onClick = { selectedTab = idx },
                    modifier = Modifier.weight(1f)
                ) {
                    Box(
                        modifier = Modifier.padding(vertical = 10.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = label,
                            color = if (active) Color.White else TextSecondary,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp
                        )
                    }
                }
            }
        }

        if (selectedTab == 0) {
            val att = state.attendance
            val dayOffs = att?.defaultDayOffWeekdays ?: listOf(0)
            val customCal = att?.calendarDays ?: emptyMap()
            var currentMonth by remember { mutableStateOf(YearMonth.now()) }
            val today = remember { LocalDate.now() }
            val weekLabels = listOf("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat")

            val daysInMonth = currentMonth.lengthOfMonth()
            val firstDow = currentMonth.atDay(1).dayOfWeek.value % 7 // 0=Sun..6=Sat
            val monthDayOffNumbers = (1..daysInMonth).filter { d ->
                val dateKey = currentMonth.atDay(d).toString()
                val override = customCal[dateKey]
                if (override != null) override.equals("DayOff", ignoreCase = true)
                else (currentMonth.atDay(d).dayOfWeek.value % 7) in dayOffs
            }

            LazyColumn(
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    HrCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            IconButton(onClick = { currentMonth = currentMonth.minusMonths(1) }) {
                                Icon(Icons.Default.ChevronLeft, contentDescription = "Previous month", tint = NavyPrimary)
                            }
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(
                                    text = "${currentMonth.month.getDisplayName(TextStyle.FULL, Locale.ENGLISH)} ${currentMonth.year}",
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 15.sp,
                                    color = TextPrimary
                                )
                                Text(
                                    text = "${monthDayOffNumbers.size} Day Off · ${daysInMonth - monthDayOffNumbers.size} Working",
                                    fontSize = 11.sp,
                                    color = AccentBlue,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                            IconButton(onClick = { currentMonth = currentMonth.plusMonths(1) }) {
                                Icon(Icons.Default.ChevronRight, contentDescription = "Next month", tint = NavyPrimary)
                            }
                        }

                        Spacer(Modifier.height(8.dp))

                        // Weekday Header
                        Row(modifier = Modifier.fillMaxWidth()) {
                            weekLabels.forEachIndexed { idx, w ->
                                Box(
                                    modifier = Modifier.weight(1f),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = w,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (idx in dayOffs) RedText else TextSecondary
                                    )
                                }
                            }
                        }

                        Spacer(Modifier.height(6.dp))

                        // Calendar Grid
                        val totalCells = firstDow + daysInMonth
                        val rows = (totalCells + 6) / 7
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            for (row in 0 until rows) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    for (col in 0 until 7) {
                                        val cellIdx = row * 7 + col
                                        val dayNum = cellIdx - firstDow + 1
                                        if (dayNum in 1..daysInMonth) {
                                            val dateObj = currentMonth.atDay(dayNum)
                                            val dateKey = dateObj.toString()
                                            val override = customCal[dateKey]
                                            val isDayOff = if (override != null) {
                                                override.equals("DayOff", ignoreCase = true)
                                            } else {
                                                (dateObj.dayOfWeek.value % 7) in dayOffs
                                            }
                                            val isToday = dateObj == today

                                            Surface(
                                                color = if (isDayOff) RedBg else GreenBg,
                                                shape = RoundedCornerShape(10.dp),
                                                border = if (isToday) BorderStroke(1.8.dp, NavyPrimary) else null,
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .height(42.dp)
                                            ) {
                                                Column(
                                                    horizontalAlignment = Alignment.CenterHorizontally,
                                                    verticalArrangement = Arrangement.Center
                                                ) {
                                                    Text(
                                                        text = "$dayNum",
                                                        fontSize = 12.sp,
                                                        fontWeight = FontWeight.ExtraBold,
                                                        color = if (isDayOff) RedText else GreenText
                                                    )
                                                    Text(
                                                        text = if (isDayOff) "OFF" else "W",
                                                        fontSize = 8.sp,
                                                        fontWeight = FontWeight.Bold,
                                                        color = if (isDayOff) RedText else GreenText
                                                    )
                                                }
                                            }
                                        } else {
                                            Spacer(modifier = Modifier.weight(1f).height(42.dp))
                                        }
                                    }
                                }
                            }
                        }

                        Spacer(Modifier.height(10.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                StatusBadge("OFF = Day Off")
                                StatusBadge("W = Working")
                            }
                        }
                        if (monthDayOffNumbers.isNotEmpty()) {
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = "Day Off dates: ${monthDayOffNumbers.joinToString(", ")}",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = RedText
                            )
                        }
                    }
                }

                item {
                    HrCard {
                        ProSectionTitle(title = if (isKh) "ថ្ងៃឈប់សម្រាក" else "Company Holidays")
                        Spacer(Modifier.height(8.dp))
                        val holidays = att?.holidays.orEmpty()
                        if (holidays.isEmpty()) {
                            Text("No upcoming holidays", fontSize = 12.sp, color = TextSecondary)
                        } else {
                            holidays.forEach { h ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 4.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(h.name, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                    Text(h.date, fontSize = 12.sp, color = AccentBlue, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }

                item {
                    ProSectionTitle(title = if (isKh) "ប្រវត្តិស្កេន QR" else "QR Scan History")
                }

                val logs = att?.qrLogs.orEmpty()
                if (logs.isEmpty()) {
                    item {
                        ProEmptyState(
                            icon = Icons.Default.QrCodeScanner,
                            title = if (isKh) "មិនទាន់មានកំណត់ត្រាស្កេន" else "No QR Scans Yet",
                            subtitle = if (isKh) "ចុចស្កេន QR ដើម្បីចូលធ្វើការ" else "Tap the QR button above to clock in or out"
                        )
                    }
                } else {
                    items(logs) { log ->
                        HrCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${log.action} · ${log.deviceDate} ${log.deviceTime}", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                    Text(log.note, fontSize = 12.sp, color = TextSecondary)
                                }
                                StatusBadge(log.attendanceStatus)
                            }
                        }
                    }
                }
            }
        } else {
            Box(modifier = Modifier.fillMaxSize()) {
                val lateList = state.attendance?.lateRequests.orEmpty()
                LazyColumn(
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    if (lateList.isEmpty()) {
                        item {
                            ProEmptyState(
                                icon = Icons.Default.LocationOn,
                                title = if (isKh) "មិនមានសំណើមកយឺតទេ" else "No Late Requests",
                                subtitle = if (isKh) "ចុច + ដើម្បីដាក់សំណើមកយឺតទៅ HR" else "Tap + below to submit a late arrival request"
                            )
                        }
                    } else {
                        items(lateList) { req ->
                            HrCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${req.date} · ${req.expectedTime}", fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = NavyPrimary)
                                        Spacer(Modifier.height(2.dp))
                                        Text(req.reason, fontSize = 12.sp, color = TextPrimary)
                                    }
                                    StatusBadge(req.status)
                                }
                                if (!req.adminNote.isNullOrBlank()) {
                                    Spacer(Modifier.height(8.dp))
                                    Surface(
                                        color = BlueSoftBg,
                                        shape = RoundedCornerShape(10.dp),
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Text(
                                            text = "HR Note: ${req.adminNote}",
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
                FloatingActionButton(
                    onClick = { showLateDialog = true },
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
        }
    }

    if (showLateDialog) {
        var date by remember { mutableStateOf(LocalDate.now().toString()) }
        var expectedTime by remember { mutableStateOf("08:30") }
        var reason by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { showLateDialog = false },
            title = { Text(if (isKh) "ដាក់សំណើមកយឺត" else "Submit Late Request", fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = date, onValueChange = { date = it }, label = { Text("Date (YYYY-MM-DD)") })
                    OutlinedTextField(value = expectedTime, onValueChange = { expectedTime = it }, label = { Text("Expected Time (HH:mm)") })
                    OutlinedTextField(value = reason, onValueChange = { reason = it }, label = { Text("Reason") })
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onSubmitLateRequest(date, expectedTime, reason)
                        showLateDialog = false
                    },
                    enabled = reason.isNotBlank(),
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
                ) { Text("Submit") }
            },
            dismissButton = {
                TextButton(onClick = { showLateDialog = false }) { Text("Cancel") }
            }
        )
    }
}

@SuppressLint("MissingPermission")
@Composable
fun QrScannerScreen(
    state: HrUiState,
    onBack: () -> Unit,
    onSubmitScan: (String, Double?, Double?, Boolean) -> Unit
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val isKh = state.language == "KH"

    var hasPermissions by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED &&
                ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        )
    }
    var scanLocked by remember { mutableStateOf(false) }
    val scanLock = remember { AtomicBoolean(false) }
    var waitingForLocation by remember { mutableStateOf(false) }
    var torchEnabled by remember { mutableStateOf(false) }
    var cameraRef by remember { mutableStateOf<Camera?>(null) }
    val fused = remember(context) { LocationServices.getFusedLocationProviderClient(context) }
    var latestLocation by remember { mutableStateOf<Location?>(null) }
    val cameraExecutor = remember { Executors.newSingleThreadExecutor() }

    DisposableEffect(cameraExecutor) {
        onDispose { cameraExecutor.shutdown() }
    }

    val locationCallback = remember(fused) {
        object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                result.lastLocation?.let { latestLocation = it }
            }
        }
    }

    DisposableEffect(hasPermissions, fused, locationCallback) {
        if (hasPermissions) {
            val request = LocationRequest.Builder(
                Priority.PRIORITY_HIGH_ACCURACY,
                1_500L
            )
                .setMinUpdateIntervalMillis(750L)
                .setMaxUpdateAgeMillis(0L)
                .build()
            fused.requestLocationUpdates(
                request,
                locationCallback,
                android.os.Looper.getMainLooper()
            )
        }
        onDispose { fused.removeLocationUpdates(locationCallback) }
    }

    val launcher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { perms ->
        hasPermissions = perms.values.all { it }
    }

    LaunchedEffect(Unit) {
        if (!hasPermissions) {
            launcher.launch(
                arrayOf(
                    Manifest.permission.CAMERA,
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                )
            )
        }
    }

    fun extractQrToken(raw: String): String {
        val trimmed = raw.trim()
        val match = Regex("HRQR-[A-Z0-9]+", RegexOption.IGNORE_CASE).find(trimmed)
        return match?.value?.uppercase() ?: trimmed
    }

    fun isMockLocation(location: Location): Boolean {
        @Suppress("DEPRECATION")
        val fromMockProvider = location.isFromMockProvider
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            location.isMock || fromMockProvider
        } else {
            fromMockProvider
        }
    }

    fun fetchLocationAndSend(rawValue: String) {
        val token = extractQrToken(rawValue)
        val cachedLocation = latestLocation
        val cachedAgeNanos = cachedLocation?.let {
            SystemClock.elapsedRealtimeNanos() - it.elapsedRealtimeNanos
        }
        if (
            cachedLocation != null &&
            !isMockLocation(cachedLocation) &&
            cachedAgeNanos != null &&
            cachedAgeNanos in 0..10_000_000_000L
        ) {
            onSubmitScan(token, cachedLocation.latitude, cachedLocation.longitude, false)
            return
        }

        waitingForLocation = true
        val handler = android.os.Handler(android.os.Looper.getMainLooper())
        val cancellation = CancellationTokenSource()
        var sent = false
        var timeout: Runnable? = null

        fun sendWithLocation(location: Location?) {
            if (sent) return
            sent = true
            waitingForLocation = false
            timeout?.let(handler::removeCallbacks)
            val isMock = location?.let(::isMockLocation) ?: false
            onSubmitScan(token, location?.latitude, location?.longitude, isMock)
        }

        // Do not fall back to lastLocation: it can be a cached mock fix even
        // after a mock-location app has been stopped or removed.
        timeout = Runnable {
            cancellation.cancel()
            sendWithLocation(null)
        }
        timeout?.let { handler.postDelayed(it, 8_000L) }

        val request = CurrentLocationRequest.Builder()
            .setPriority(Priority.PRIORITY_HIGH_ACCURACY)
            .setGranularity(Granularity.GRANULARITY_PERMISSION_LEVEL)
            .setDurationMillis(8_000L)
            .setMaxUpdateAgeMillis(0L)
            .build()

        fused.getCurrentLocation(request, cancellation.token)
            .addOnSuccessListener { location: Location? -> sendWithLocation(location) }
            .addOnFailureListener { sendWithLocation(null) }
    }

    val infiniteTransition = rememberInfiniteTransition(label = "qrLaser")
    val laserProgress by infiniteTransition.animateFloat(
        initialValue = 0.08f,
        targetValue = 0.92f,
        animationSpec = infiniteRepeatable(
            animation = tween(1800, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "laserY"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
    ) {
        if (hasPermissions) {
            // Fullscreen Camera Viewfinder
            AndroidView(
                factory = { ctx ->
                    val previewView = PreviewView(ctx).apply {
                        implementationMode = PreviewView.ImplementationMode.COMPATIBLE
                        scaleType = PreviewView.ScaleType.FILL_CENTER
                    }
                    val cameraProviderFuture = ProcessCameraProvider.getInstance(ctx)
                    val options = BarcodeScannerOptions.Builder()
                        .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
                        .build()
                    val scanner = BarcodeScanning.getClient(options)

                    cameraProviderFuture.addListener({
                        val cameraProvider = cameraProviderFuture.get()
                        val preview = Preview.Builder().build().also {
                            it.surfaceProvider = previewView.surfaceProvider
                        }
                        val analysis = ImageAnalysis.Builder()
                            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                            .build()
                            .also { imageAnalysis ->
                                imageAnalysis.setAnalyzer(cameraExecutor) { imageProxy ->
                                    val mediaImage = imageProxy.image
                                    if (mediaImage != null && !scanLock.get()) {
                                        val input = InputImage.fromMediaImage(
                                            mediaImage,
                                            imageProxy.imageInfo.rotationDegrees
                                        )
                                        scanner.process(input)
                                            .addOnSuccessListener { barcodes ->
                                                val value = barcodes.firstNotNullOfOrNull { barcode ->
                                                    barcode.rawValue?.takeIf(String::isNotBlank)
                                                }
                                                if (!value.isNullOrBlank() && scanLock.compareAndSet(false, true)) {
                                                    ContextCompat.getMainExecutor(ctx).execute {
                                                        scanLocked = true
                                                        fetchLocationAndSend(value)
                                                    }
                                                }
                                            }
                                            .addOnCompleteListener { imageProxy.close() }
                                    } else {
                                        imageProxy.close()
                                    }
                                }
                            }
                        cameraProvider.unbindAll()
                        cameraRef = cameraProvider.bindToLifecycle(
                            lifecycleOwner,
                            CameraSelector.DEFAULT_BACK_CAMERA,
                            preview,
                            analysis
                        )
                    }, ContextCompat.getMainExecutor(ctx))

                    previewView
                },
                modifier = Modifier.fillMaxSize()
            )

            // Banking-style dark mask + viewfinder cutout + animated laser line
            Canvas(
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
            ) {
                val boxSize = size.width * 0.68f
                val left = (size.width - boxSize) / 2f
                val top = (size.height - boxSize) / 2f - 40.dp.toPx()

                // Dimmed surround
                drawRect(color = Color.Black.copy(alpha = 0.58f))

                // Transparent cutout
                drawRoundRect(
                    color = Color.Transparent,
                    topLeft = Offset(left, top),
                    size = Size(boxSize, boxSize),
                    cornerRadius = CornerRadius(24.dp.toPx(), 24.dp.toPx()),
                    blendMode = BlendMode.Clear
                )

                // Corner brackets
                val cornerLen = 28.dp.toPx()
                val stroke = 4.dp.toPx()
                val bracketColor = Color(0xFF38BDF8)

                // Top-left
                drawLine(bracketColor, Offset(left, top + cornerLen), Offset(left, top), stroke, StrokeCap.Round)
                drawLine(bracketColor, Offset(left, top), Offset(left + cornerLen, top), stroke, StrokeCap.Round)
                // Top-right
                drawLine(bracketColor, Offset(left + boxSize - cornerLen, top), Offset(left + boxSize, top), stroke, StrokeCap.Round)
                drawLine(bracketColor, Offset(left + boxSize, top), Offset(left + boxSize, top + cornerLen), stroke, StrokeCap.Round)
                // Bottom-left
                drawLine(bracketColor, Offset(left, top + boxSize - cornerLen), Offset(left, top + boxSize), stroke, StrokeCap.Round)
                drawLine(bracketColor, Offset(left, top + boxSize), Offset(left + cornerLen, top + boxSize), stroke, StrokeCap.Round)
                // Bottom-right
                drawLine(bracketColor, Offset(left + boxSize - cornerLen, top + boxSize), Offset(left + boxSize, top + boxSize), stroke, StrokeCap.Round)
                drawLine(bracketColor, Offset(left + boxSize, top + boxSize - cornerLen), Offset(left + boxSize, top + boxSize), stroke, StrokeCap.Round)

                // Animated scan laser
                if (!scanLocked) {
                    val y = top + boxSize * laserProgress
                    drawLine(
                        color = Color(0xFF38BDF8),
                        start = Offset(left + 16.dp.toPx(), y),
                        end = Offset(left + boxSize - 16.dp.toPx(), y),
                        strokeWidth = 3.dp.toPx(),
                        cap = StrokeCap.Round
                    )
                }
            }
        } else {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(BackgroundSoft)
                    .padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                HrCard {
                    Text(
                        text = if (isKh) "ត្រូវការសិទ្ធិកាមេរ៉ា និងទីតាំង GPS ដើម្បីស្កេន QR" else "Camera & GPS Location permissions are required to scan QR.",
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(Modifier.height(12.dp))
                    Button(
                        onClick = {
                            launcher.launch(
                                arrayOf(
                                    Manifest.permission.CAMERA,
                                    Manifest.permission.ACCESS_FINE_LOCATION
                                )
                            )
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
                    ) { Text("Grant Permissions") }
                }
            }
        }

        // Top Overlay Bar (Back + Centered Title)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Surface(
                shape = CircleShape,
                color = Color.Black.copy(alpha = 0.52f),
                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.18f)),
                onClick = onBack
            ) {
                Icon(
                    imageVector = Icons.Default.ArrowBack,
                    contentDescription = "Back",
                    tint = Color.White,
                    modifier = Modifier.padding(10.dp)
                )
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = if (isKh) "ស្កេន QR វត្តមាន" else "Scan Attendance QR",
                    color = Color.White,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 17.sp
                )
                Surface(
                    color = Color(0xFF0F172A).copy(alpha = 0.72f),
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, Color(0xFF38BDF8).copy(alpha = 0.35f)),
                    modifier = Modifier.padding(top = 4.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.VerifiedUser,
                            contentDescription = null,
                            tint = Color(0xFF38BDF8),
                            modifier = Modifier.size(12.dp)
                        )
                        Text(
                            text = "GPS Verified",
                            color = Color(0xFFBAE6FD),
                            fontSize = 10.5.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.size(42.dp))
        }

        // Centered Flashlight (ពិល) Button below the scan box
        if (hasPermissions) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(top = 240.dp),
                contentAlignment = Alignment.Center
            ) {
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    color = if (torchEnabled) Color(0xFF38BDF8) else Color(0xFF0F172A).copy(alpha = 0.78f),
                    border = BorderStroke(
                        1.2.dp,
                        if (torchEnabled) Color.White.copy(alpha = 0.6f) else Color.White.copy(alpha = 0.22f)
                    ),
                    shadowElevation = 6.dp,
                    onClick = {
                        torchEnabled = !torchEnabled
                        cameraRef?.cameraControl?.enableTorch(torchEnabled)
                    }
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 18.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = if (torchEnabled) Icons.Default.FlashlightOn else Icons.Default.FlashlightOff,
                            contentDescription = "Flashlight",
                            tint = if (torchEnabled) Color(0xFF0F172A) else Color.White,
                            modifier = Modifier.size(20.dp)
                        )
                        Text(
                            text = if (isKh) {
                                if (torchEnabled) "បិទពិល" else "បើកពិល"
                            } else {
                                if (torchEnabled) "Torch ON" else "Flashlight"
                            },
                            color = if (torchEnabled) Color(0xFF0F172A) else Color.White,
                            fontSize = 12.5.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }

        // Bottom Banking-Style Status Sheet
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (state.isLoading || waitingForLocation) {
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = SurfaceWhite,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        CircularProgressIndicator(modifier = Modifier.size(22.dp), strokeWidth = 2.5.dp, color = NavyPrimary)
                        Text(
                            text = when {
                                waitingForLocation && !state.isLoading && isKh -> "កំពុងទទួលទីតាំង GPS..."
                                waitingForLocation && !state.isLoading -> "Getting a fresh GPS location..."
                                isKh -> "កំពុងផ្ទៀងផ្ទាត់ទីតាំង GPS និងកត់ត្រាវត្តមាន..."
                                else -> "Verifying GPS & recording attendance..."
                            },
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp
                        )
                    }
                }
            } else if (scanLocked) {
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = SurfaceWhite,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        state.lastQrScanResult?.record?.let { rec ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("${rec.action} · ${rec.deviceTime}", fontWeight = FontWeight.ExtraBold, fontSize = 15.sp, color = NavyPrimary)
                                StatusBadge(rec.attendanceStatus)
                            }
                            Text(rec.note, fontSize = 13.sp, color = TextSecondary)
                        } ?: state.lastQrError?.let { err ->
                            Text(
                                text = if (isKh) "ស្កេនមិនជោគជ័យ" else "Scan Failed",
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 15.sp,
                                color = RedText
                            )
                            Text(err, fontSize = 13.sp, color = RedText)
                        } ?: run {
                            Text(
                                text = if (isKh) "ការស្កេនត្រូវបានបញ្ចប់" else "Scan processed",
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp
                            )
                        }

                        Button(
                            onClick = {
                                scanLocked = false
                                scanLock.set(false)
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.QrCodeScanner, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text(if (isKh) "ស្កេនម្តងទៀត" else "Scan Again", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            } else {
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = Color.Black.copy(alpha = 0.65f),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(Icons.Default.LocationOn, contentDescription = null, tint = Color(0xFF38BDF8))
                        Text(
                            text = if (isKh) "ដាក់កាមេរ៉ាត្រង់ QR Code នៅកន្លែងធ្វើការ (ហាម Fake GPS)" else "Align the office QR code inside the frame (GPS verified)",
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }
            }
        }
    }
}
