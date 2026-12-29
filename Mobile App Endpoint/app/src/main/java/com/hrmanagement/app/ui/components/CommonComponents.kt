package com.hrmanagement.app.ui.components

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.hrmanagement.app.ui.theme.*
import kotlinx.coroutines.delay
import java.time.LocalDate
import java.time.YearMonth

@Composable
fun AnimatedEntrance(
    delayMillis: Int = 0,
    content: @Composable () -> Unit
) {
    var visible by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        if (delayMillis > 0) delay(delayMillis.toLong())
        visible = true
    }
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(tween(380, easing = FastOutSlowInEasing)) +
            slideInVertically(tween(380, easing = FastOutSlowInEasing)) { it / 8 } +
            scaleIn(initialScale = 0.96f, animationSpec = tween(380, easing = FastOutSlowInEasing))
    ) {
        content()
    }
}

@Composable
fun AnimatedProgressBar(
    targetProgress: Float,
    barColor: Color,
    trackColor: Color = BackgroundSoft,
    height: Dp = 7.dp
) {
    var start by remember { mutableStateOf(false) }
    LaunchedEffect(targetProgress) { start = true }
    val animated by animateFloatAsState(
        targetValue = if (start) targetProgress.coerceIn(0f, 1f) else 0f,
        animationSpec = tween(durationMillis = 750, easing = FastOutSlowInEasing),
        label = "progressAnim"
    )
    LinearProgressIndicator(
        progress = { animated },
        color = barColor,
        trackColor = trackColor,
        modifier = Modifier
            .fillMaxWidth()
            .height(height)
            .clip(RoundedCornerShape(50))
    )
}

@Composable
fun CompanyLogoImage(
    logoUrl: String?,
    size: Dp = 48.dp,
    cornerRadius: Dp = 14.dp,
    elevation: Dp = 4.dp
) {
    val bitmap: Bitmap? = remember(logoUrl) {
        decodeSafeAvatarOrLogo(logoUrl, maxDim = 256)
    }

    Surface(
        shape = RoundedCornerShape(cornerRadius),
        color = Color.White,
        shadowElevation = elevation,
        modifier = Modifier.size(size)
    ) {
        if (bitmap != null) {
            Image(
                bitmap = bitmap.asImageBitmap(),
                contentDescription = "Company Logo",
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .fillMaxSize()
                    .clip(RoundedCornerShape(cornerRadius))
            )
        } else {
            Box(contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(
                        imageVector = Icons.Default.Badge,
                        contentDescription = "HR Logo",
                        tint = NavyPrimary,
                        modifier = Modifier.size(size * 0.45f)
                    )
                    if (size >= 72.dp) {
                        Text(
                            text = "HR",
                            color = AccentBlue,
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 15.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun StatusBadge(status: String) {
    val (targetBg, fg) = when (status.lowercase()) {
        "present", "approved", "active", "open", "completed", "on time", "current" -> GreenBg to GreenText
        "late", "in progress", "pending", "processing", "medium" -> YellowBg to YellowText
        "absent", "rejected", "urgent", "high", "inactive" -> RedBg to RedText
        else -> BlueSoftBg to AccentBlue
    }
    val bg by animateColorAsState(targetValue = targetBg, label = "badgeBg")

    Surface(
        color = bg,
        shape = RoundedCornerShape(50),
        modifier = Modifier.padding(vertical = 2.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp),
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(6.dp)
                    .clip(CircleShape)
                    .background(fg)
            )
            Text(
                text = status,
                color = fg,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
fun HrCard(
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit
) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceWhite),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.5.dp),
        border = BorderStroke(1.dp, BorderSlate)
    ) {
        Column(modifier = Modifier.padding(16.dp), content = content)
    }
}

@Composable
fun AnimatedPressCard(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit
) {
    var pressed by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.95f else 1f,
        animationSpec = spring(
            dampingRatio = Spring.DampingRatioMediumBouncy,
            stiffness = Spring.StiffnessMediumLow
        ),
        label = "cardScale"
    )

    Card(
        modifier = modifier
            .scale(scale)
            .pointerInput(Unit) {
                detectTapGestures(
                    onPress = {
                        pressed = true
                        tryAwaitRelease()
                        pressed = false
                    },
                    onTap = { onClick() }
                )
            },
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceWhite),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.5.dp),
        border = BorderStroke(1.dp, BorderSlate)
    ) {
        Column(modifier = Modifier.padding(16.dp), content = content)
    }
}

@Composable
fun NavyHeader(
    title: String,
    subtitle: String? = null,
    onBack: (() -> Unit)? = null,
    trailing: @Composable (() -> Unit)? = null
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .background(
                Brush.linearGradient(
                    colors = listOf(NavyPrimary, AccentBlue)
                ),
                shape = RoundedCornerShape(bottomStart = 24.dp, bottomEnd = 24.dp)
            )
    ) {
        Box(
            modifier = Modifier
                .size(110.dp)
                .align(Alignment.TopEnd)
                .offset(x = 24.dp, y = (-24).dp)
                .clip(CircleShape)
                .background(Color.White.copy(alpha = 0.08f))
        )

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 18.dp, vertical = 18.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            if (onBack != null) {
                Surface(
                    shape = CircleShape,
                    color = Color.White.copy(alpha = 0.16f),
                    onClick = onBack,
                    modifier = Modifier.padding(end = 12.dp)
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = "Back",
                        tint = Color.White,
                        modifier = Modifier.padding(9.dp)
                    )
                }
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    color = Color.White,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.ExtraBold
                )
                if (!subtitle.isNullOrBlank()) {
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = subtitle,
                        color = Color(0xFFBFDBFE),
                        fontSize = 12.sp
                    )
                }
            }
            if (trailing != null) {
                trailing()
            }
        }
    }
}

@Composable
fun ProSectionTitle(title: String, trailingText: String? = null) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = title,
            fontWeight = FontWeight.ExtraBold,
            fontSize = 15.sp,
            color = TextPrimary
        )
        if (!trailingText.isNullOrBlank()) {
            Text(
                text = trailingText,
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
                color = AccentBlue
            )
        }
    }
}

@Composable
fun ProEmptyState(
    icon: ImageVector,
    title: String,
    subtitle: String
) {
    HrCard {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 18.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Surface(
                shape = CircleShape,
                color = BlueSoftBg,
                modifier = Modifier.size(52.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(icon, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(26.dp))
                }
            }
            Text(title, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = TextPrimary)
            Text(subtitle, fontSize = 12.sp, color = TextSecondary)
        }
    }
}

@Composable
fun UserAvatar(
    avatarUrl: String?,
    initials: String,
    size: Dp = 48.dp,
    bgColor: Color = Color.White.copy(alpha = 0.2f)
) {
    val bitmap: Bitmap? = remember(avatarUrl) {
        decodeSafeAvatarOrLogo(avatarUrl, maxDim = 256)
    }

    Surface(
        shape = CircleShape,
        color = bgColor,
        modifier = Modifier.size(size)
    ) {
        if (bitmap != null) {
            Image(
                bitmap = bitmap.asImageBitmap(),
                contentDescription = initials,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .fillMaxSize()
                    .clip(CircleShape)
            )
        } else {
            Box(contentAlignment = Alignment.Center) {
                Text(
                    text = initials.ifBlank { "HR" },
                    color = Color.White,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = (size.value * 0.34f).sp
                )
            }
        }
    }
}

private fun decodeSafeAvatarOrLogo(dataUri: String?, maxDim: Int): Bitmap? {
    if (dataUri.isNullOrBlank()) return null
    return try {
        val commaIdx = dataUri.indexOf(',')
        val b64 = if (commaIdx >= 0) dataUri.substring(commaIdx + 1) else dataUri
        val bytes = Base64.decode(b64, Base64.DEFAULT)
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
        var sample = 1
        while (bounds.outWidth / sample > maxDim * 2 || bounds.outHeight / sample > maxDim * 2) {
            sample *= 2
        }
        val opts = BitmapFactory.Options().apply { inSampleSize = sample }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, opts)
    } catch (_: Throwable) {
        null
    }
}

private val KHMER_MONTHS = listOf(
    "មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា",
    "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"
)

private val EN_MONTHS = listOf(
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
)

fun formatLocalizedDate(date: LocalDate, isKh: Boolean): String {
    return if (isKh) {
        "${date.dayOfMonth} ${KHMER_MONTHS[date.monthValue - 1]} ${date.year}"
    } else {
        "${EN_MONTHS[date.monthValue - 1].take(3)} ${date.dayOfMonth}, ${date.year}"
    }
}

@Composable
fun KhmerDatePickerDialog(
    initialDate: LocalDate,
    isKh: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (LocalDate) -> Unit
) {
    var currentMonth by remember { mutableStateOf(YearMonth.from(initialDate)) }
    var selectedDate by remember { mutableStateOf(initialDate) }
    val weekHeaders = if (isKh) {
        listOf("អា", "ច", "អ", "ព", "ព្រ", "សុ", "ស")
    } else {
        listOf("Su", "Mo", "Tu", "We", "Th", "Fr", "Sa")
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = if (isKh) "ជ្រើសរើសកាលបរិច្ឆេទ" else "Select Date",
                    fontSize = 13.sp,
                    color = TextSecondary
                )
                Text(
                    text = formatLocalizedDate(selectedDate, isKh),
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = NavyPrimary
                )
            }
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(onClick = { currentMonth = currentMonth.minusMonths(1) }) {
                        Icon(Icons.Default.ChevronLeft, contentDescription = "Prev", tint = NavyPrimary)
                    }
                    Text(
                        text = if (isKh) {
                            "${KHMER_MONTHS[currentMonth.monthValue - 1]} ${currentMonth.year}"
                        } else {
                            "${EN_MONTHS[currentMonth.monthValue - 1]} ${currentMonth.year}"
                        },
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                        color = TextPrimary
                    )
                    IconButton(onClick = { currentMonth = currentMonth.plusMonths(1) }) {
                        Icon(Icons.Default.ChevronRight, contentDescription = "Next", tint = NavyPrimary)
                    }
                }

                Row(modifier = Modifier.fillMaxWidth()) {
                    weekHeaders.forEachIndexed { idx, w ->
                        Text(
                            text = w,
                            modifier = Modifier.weight(1f),
                            textAlign = TextAlign.Center,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (idx == 0) RedText else TextSecondary
                        )
                    }
                }

                val daysInMonth = currentMonth.lengthOfMonth()
                val firstDow = currentMonth.atDay(1).dayOfWeek.value % 7
                val rows = (firstDow + daysInMonth + 6) / 7
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    for (r in 0 until rows) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(2.dp)
                        ) {
                            for (c in 0 until 7) {
                                val dayNum = r * 7 + c - firstDow + 1
                                if (dayNum in 1..daysInMonth) {
                                    val d = currentMonth.atDay(dayNum)
                                    val isSelected = d == selectedDate
                                    Surface(
                                        shape = CircleShape,
                                        color = if (isSelected) NavyPrimary else Color.Transparent,
                                        modifier = Modifier
                                            .weight(1f)
                                            .aspectRatio(1f)
                                            .clip(CircleShape)
                                            .clickable { selectedDate = d }
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Text(
                                                text = "$dayNum",
                                                fontSize = 12.sp,
                                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                                color = if (isSelected) Color.White else TextPrimary
                                            )
                                        }
                                    }
                                } else {
                                    Spacer(modifier = Modifier.weight(1f).aspectRatio(1f))
                                }
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = { onConfirm(selectedDate) },
                colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(if (isKh) "យល់ព្រម" else "OK", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(if (isKh) "បោះបង់" else "Cancel")
            }
        }
    )
}

@Composable
fun KhmerTimePickerDialog(
    initialHour: Int,
    initialMinute: Int,
    isKh: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (Int, Int) -> Unit
) {
    var hour by remember { mutableIntStateOf(initialHour.coerceIn(0, 23)) }
    var minute by remember { mutableIntStateOf(initialMinute.coerceIn(0, 59)) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(
                text = if (isKh) "ជ្រើសរើសម៉ោង" else "Select Time",
                fontWeight = FontWeight.Bold,
                color = NavyPrimary
            )
        },
        text = {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // Hour stepper
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = if (isKh) "ម៉ោង" else "Hour",
                            fontSize = 11.sp,
                            color = TextSecondary,
                            fontWeight = FontWeight.SemiBold
                        )
                        IconButton(onClick = { hour = (hour + 1) % 24 }) {
                            Icon(Icons.Default.KeyboardArrowUp, contentDescription = "Hour+", tint = NavyPrimary)
                        }
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = BlueSoftBg,
                            border = BorderStroke(1.dp, AccentBlue.copy(alpha = 0.4f))
                        ) {
                            Text(
                                text = "%02d".format(hour),
                                fontSize = 26.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = NavyPrimary,
                                modifier = Modifier.padding(horizontal = 18.dp, vertical = 10.dp)
                            )
                        }
                        IconButton(onClick = { hour = (hour + 23) % 24 }) {
                            Icon(Icons.Default.KeyboardArrowDown, contentDescription = "Hour-", tint = NavyPrimary)
                        }
                    }

                    Text(":", fontSize = 28.sp, fontWeight = FontWeight.ExtraBold, color = NavyPrimary)

                    // Minute stepper
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = if (isKh) "នាទី" else "Minute",
                            fontSize = 11.sp,
                            color = TextSecondary,
                            fontWeight = FontWeight.SemiBold
                        )
                        IconButton(onClick = { minute = (minute + 5) % 60 }) {
                            Icon(Icons.Default.KeyboardArrowUp, contentDescription = "Min+", tint = NavyPrimary)
                        }
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = BlueSoftBg,
                            border = BorderStroke(1.dp, AccentBlue.copy(alpha = 0.4f))
                        ) {
                            Text(
                                text = "%02d".format(minute),
                                fontSize = 26.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = NavyPrimary,
                                modifier = Modifier.padding(horizontal = 18.dp, vertical = 10.dp)
                            )
                        }
                        IconButton(onClick = { minute = (minute + 55) % 60 }) {
                            Icon(Icons.Default.KeyboardArrowDown, contentDescription = "Min-", tint = NavyPrimary)
                        }
                    }
                }

                // Quick time presets
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    listOf("08:15" to (8 to 15), "08:30" to (8 to 30), "09:00" to (9 to 0)).forEach { (label, pair) ->
                        FilterChip(
                            selected = hour == pair.first && minute == pair.second,
                            onClick = {
                                hour = pair.first
                                minute = pair.second
                            },
                            label = { Text(label, fontSize = 11.sp) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = { onConfirm(hour, minute) },
                colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(if (isKh) "យល់ព្រម" else "OK", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(if (isKh) "បោះបង់" else "Cancel")
            }
        }
    )
}
