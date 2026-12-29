package com.hrmanagement.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.viewmodel.compose.viewModel
import com.hrmanagement.app.ui.screens.*
import com.hrmanagement.app.ui.theme.*
import com.hrmanagement.app.viewmodel.HrViewModel

private enum class AppRoute {
    HOME, ATTENDANCE, LEAVE, HELP_DESK, MORE,
    QR_SCANNER, WORK_TASKS, NOTIFICATIONS, SESSIONS
}

class MainActivity : ComponentActivity() {

    private var pendingDeepLink by mutableStateOf<Intent?>(null)

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        pendingDeepLink = intent
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (intent?.getBooleanExtra("open_notifications", false) == true) {
            pendingDeepLink = intent
        }
        setContent {
            val vm: HrViewModel = viewModel()
            val state by vm.uiState.collectAsState()
            HrManagementTheme(themeMode = state.themeMode) {
                val snackbarHostState = remember { SnackbarHostState() }
                var showSplash by remember {
                    mutableStateOf(intent?.getBooleanExtra("open_notifications", false) != true)
                }
                var currentRoute by remember { mutableStateOf(AppRoute.HOME) }
                var deepLinkTicketId by remember { mutableStateOf<String?>(null) }
                var showManualUpdateDialog by remember { mutableStateOf(false) }

                val currentVersion = remember {
                    try {
                        packageManager.getPackageInfo(packageName, 0).versionName ?: "1.0.0"
                    } catch (_: Exception) {
                        "1.0.0"
                    }
                }
                val updateInfo = state.mobileAppUpdate
                val hasNewVersion = updateInfo != null &&
                    updateInfo.latestVersion.isNotBlank() &&
                    compareSemanticVersions(currentVersion, updateInfo.latestVersion) < 0
                val belowMinVersion = updateInfo != null &&
                    updateInfo.minVersion.isNotBlank() &&
                    compareSemanticVersions(currentVersion, updateInfo.minVersion) < 0
                val mustForceUpdate = updateInfo != null &&
                    hasNewVersion &&
                    (updateInfo.forceUpdate || belowMinVersion)

                LaunchedEffect(pendingDeepLink) {
                    val dl = pendingDeepLink ?: return@LaunchedEffect
                    if (dl.getBooleanExtra("open_notifications", false)) {
                        showSplash = false
                        val notifId = dl.getStringExtra("notification_id")
                        val title = dl.getStringExtra("notification_title") ?: ""
                        val link = dl.getStringExtra("notification_link") ?: ""

                        if (!notifId.isNullOrBlank()) {
                            vm.markNotificationRead(notifId)
                        }

                        val ticketMatch = Regex("IT-\\d+", RegexOption.IGNORE_CASE).find("$link $title")
                        when {
                            ticketMatch != null -> {
                                deepLinkTicketId = ticketMatch.value.uppercase()
                                vm.loadTickets("team", "All")
                                currentRoute = AppRoute.HELP_DESK
                            }
                            link.contains("attendance", ignoreCase = true) -> {
                                currentRoute = AppRoute.ATTENDANCE
                            }
                            link.contains("leave", ignoreCase = true) -> {
                                currentRoute = AppRoute.LEAVE
                            }
                            else -> {
                                currentRoute = AppRoute.NOTIFICATIONS
                            }
                        }
                        pendingDeepLink = null
                    }
                }

                val notifPermissionLauncher = rememberLauncherForActivityResult(
                    ActivityResultContracts.RequestPermission()
                ) {}

                LaunchedEffect(Unit) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                        ContextCompat.checkSelfPermission(
                            this@MainActivity,
                            Manifest.permission.POST_NOTIFICATIONS
                        ) != PackageManager.PERMISSION_GRANTED
                    ) {
                        notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    }
                }

                LaunchedEffect(state.toastMessage) {
                    val msg = state.toastMessage
                    if (!msg.isNullOrBlank()) {
                        snackbarHostState.showSnackbar(msg)
                        vm.clearToast()
                    }
                }

                AnimatedContent(
                    targetState = showSplash,
                    transitionSpec = {
                        fadeIn(tween(450)) togetherWith fadeOut(tween(450))
                    },
                    label = "splashTransition"
                ) { isSplashing ->
                    if (isSplashing) {
                        SplashScreen(
                            companyName = state.companyName,
                            companyLogo = state.companyLogo,
                            onFinished = { showSplash = false }
                        )
                    } else {
                        Scaffold(
                            snackbarHost = { SnackbarHost(snackbarHostState) },
                            bottomBar = {
                                if (state.isLoggedIn && currentRoute in listOf(
                                        AppRoute.HOME,
                                        AppRoute.ATTENDANCE,
                                        AppRoute.LEAVE,
                                        AppRoute.HELP_DESK
                                    )
                                ) {
                                    FloatingBottomNavBar(
                                        currentRoute = currentRoute,
                                        isKh = state.language == "KH",
                                        onSelect = { currentRoute = it }
                                    )
                                }
                            }
                        ) { innerPadding ->
                            Box(modifier = Modifier.padding(innerPadding)) {
                                if (state.maintenanceMode) {
                                    MaintenanceScreen(
                                        companyName = state.companyName,
                                        message = state.maintenanceMessage,
                                        isKh = state.language == "KH",
                                        onRetry = vm::refreshCompanyStatus
                                    )
                                } else if (!state.isLoggedIn) {
                                    LoginScreen(
                                        state = state,
                                        onLogin = vm::login,
                                        onLanguageChange = vm::setLanguage
                                    )
                                } else {
                                    AnimatedContent(
                                        targetState = currentRoute,
                                        transitionSpec = {
                                            (fadeIn(tween(220)) + slideInHorizontally(tween(220)) { it / 16 }) togetherWith
                                                fadeOut(tween(150))
                                        },
                                        label = "routeTransition"
                                    ) { route ->
                                        when (route) {
                                            AppRoute.HOME -> HomeScreen(
                                                state = state,
                                                onOpenQrScanner = { currentRoute = AppRoute.QR_SCANNER },
                                                onOpenLeave = { currentRoute = AppRoute.LEAVE },
                                                onOpenLateRequest = { currentRoute = AppRoute.ATTENDANCE },
                                                onOpenWorkTasks = { currentRoute = AppRoute.WORK_TASKS },
                                                onOpenHelpDesk = { currentRoute = AppRoute.HELP_DESK },
                                                onOpenNotifications = { currentRoute = AppRoute.NOTIFICATIONS },
                                                onOpenSettings = { currentRoute = AppRoute.MORE }
                                            )
                                            AppRoute.ATTENDANCE -> AttendanceScreen(
                                                state = state,
                                                onOpenQrScanner = { currentRoute = AppRoute.QR_SCANNER },
                                                onSubmitLateRequest = vm::submitLateRequest
                                            )
                                            AppRoute.QR_SCANNER -> QrScannerScreen(
                                                state = state,
                                                onBack = { currentRoute = AppRoute.HOME },
                                                onSubmitScan = vm::submitQrScan
                                            )
                                            AppRoute.LEAVE -> LeaveScreen(
                                                state = state,
                                                onSubmitLeave = vm::submitLeave
                                            )
                                            AppRoute.HELP_DESK -> HelpDeskScreen(
                                                state = state,
                                                initialTicketId = deepLinkTicketId,
                                                onConsumeInitialTicket = { deepLinkTicketId = null },
                                                onChangeFilter = vm::loadTickets,
                                                onCreateTicket = vm::createTicket,
                                                onReplyTicket = { id, msg, img, voice ->
                                                    vm.replyTicket(id, msg, img, voice)
                                                },
                                                onUpdateReply = vm::updateTicketReply,
                                                onDeleteReply = vm::deleteTicketReply
                                            )
                                            AppRoute.MORE -> MoreScreen(
                                                state = state,
                                                hasNewAppVersion = hasNewVersion,
                                                onBack = { currentRoute = AppRoute.HOME },
                                                onOpenAppUpdate = { showManualUpdateDialog = true },
                                                onOpenWorkTasks = { currentRoute = AppRoute.WORK_TASKS },
                                                onOpenNotifications = { currentRoute = AppRoute.NOTIFICATIONS },
                                                onOpenSessions = { currentRoute = AppRoute.SESSIONS },
                                                onLanguageChange = vm::setLanguage,
                                                onThemeModeChange = vm::setThemeMode,
                                                onScanSoundEnabledChange = vm::setScanSoundEnabled,
                                                onLogout = vm::logout
                                            )
                                            AppRoute.WORK_TASKS -> WorkTasksScreen(
                                                state = state,
                                                onBack = { currentRoute = AppRoute.MORE },
                                                onUpdateTask = vm::updateWorkTask
                                            )
                                            AppRoute.NOTIFICATIONS -> NotificationsScreen(
                                                state = state,
                                                onBack = { currentRoute = AppRoute.HOME },
                                                onMarkRead = vm::markNotificationRead,
                                                onMarkAllRead = vm::markAllNotificationsRead
                                            )
                                            AppRoute.SESSIONS -> SessionsScreen(
                                                state = state,
                                                onBack = { currentRoute = AppRoute.MORE },
                                                onRevokeSession = vm::revokeSession,
                                                onRevokeAllSessions = { vm.revokeSession(null, true) }
                                            )
                                        }
                                    }

                                    BackHandler(
                                        enabled = state.isLoggedIn &&
                                            !state.maintenanceMode &&
                                            currentRoute != AppRoute.HOME
                                    ) {
                                        currentRoute = when (currentRoute) {
                                            AppRoute.WORK_TASKS, AppRoute.SESSIONS -> AppRoute.MORE
                                            else -> AppRoute.HOME
                                        }
                                    }
                                }
                            }
                        }

                        val showUpdateDialog = showManualUpdateDialog || (
                            updateInfo != null &&
                                hasNewVersion && (
                                    mustForceUpdate || (
                                        !state.maintenanceMode &&
                                            state.dismissedUpdateVersion != updateInfo.latestVersion
                                        )
                                    )
                            )

                        if (state.deviceBanned) {
                            val isKh = state.language == "KH"
                            AlertDialog(
                                onDismissRequest = {},
                                properties = DialogProperties(
                                    dismissOnBackPress = false,
                                    dismissOnClickOutside = false
                                ),
                                icon = {
                                    Icon(
                                        imageVector = Icons.Default.Block,
                                        contentDescription = null,
                                        tint = RedText,
                                        modifier = Modifier.size(36.dp)
                                    )
                                },
                                title = {
                                    Text(
                                        text = if (isKh) "ឧបករណ៍ត្រូវបានផ្អាក" else "Device Banned",
                                        fontWeight = FontWeight.Bold,
                                        color = RedText
                                    )
                                },
                                text = {
                                    Text(
                                        text = state.banReason.ifBlank {
                                            if (isKh) {
                                                "ឧបករណ៍នេះត្រូវបានផ្អាកដោយអ្នកគ្រប់គ្រង HR។ សូមទាក់ទងផ្នែក IT ឬ HR។"
                                            } else {
                                                "This device has been banned by HR Admin. Please contact support."
                                            }
                                        }
                                    )
                                },
                                confirmButton = {
                                    Button(
                                        onClick = { vm.refreshCompanyStatus() },
                                        colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
                                    ) {
                                        Text(if (isKh) "ពិនិត្យម្តងទៀត" else "Check Again")
                                    }
                                }
                            )
                        } else if (showUpdateDialog && updateInfo != null) {
                            val isKh = state.language == "KH"
                            AlertDialog(
                                onDismissRequest = {
                                    if (!mustForceUpdate) {
                                        showManualUpdateDialog = false
                                        vm.dismissUpdateDialog(updateInfo.latestVersion)
                                    }
                                },
                                properties = DialogProperties(
                                    dismissOnBackPress = !mustForceUpdate,
                                    dismissOnClickOutside = !mustForceUpdate
                                ),
                                icon = {
                                    Icon(
                                        imageVector = Icons.Default.SystemUpdate,
                                        contentDescription = null,
                                        tint = if (mustForceUpdate) RedText else NavyPrimary,
                                        modifier = Modifier.size(34.dp)
                                    )
                                },
                                title = {
                                    Text(
                                        text = if (mustForceUpdate) {
                                            if (isKh) {
                                                "តម្រូវឲ្យអាប់ដេត v${updateInfo.latestVersion}"
                                            } else {
                                                "Update Required (v${updateInfo.latestVersion})"
                                            }
                                        } else {
                                            if (isKh) {
                                                "មានកំណែថ្មី v${updateInfo.latestVersion}"
                                            } else {
                                                "Update Available (v${updateInfo.latestVersion})"
                                            }
                                        },
                                        fontWeight = FontWeight.Bold
                                    )
                                },
                                text = {
                                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Text(
                                            text = if (isKh) {
                                                "កំណែបច្ចុប្បន្ន: v$currentVersion • កំណែថ្មី: v${updateInfo.latestVersion}"
                                            } else {
                                                "Current: v$currentVersion • Latest: v${updateInfo.latestVersion}"
                                            },
                                            fontSize = 12.sp,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        if (updateInfo.releaseNotes.isNotBlank()) {
                                            Text(
                                                text = updateInfo.releaseNotes,
                                                fontSize = 13.sp
                                            )
                                        } else {
                                            Text(
                                                text = if (isKh) {
                                                    "សូមអាប់ដេតកម្មវិធីដើម្បីទទួលបានមុខងារថ្មីៗ និងការកែលម្អប្រព័ន្ធ។"
                                                } else {
                                                    "Please update to the latest version for new features and stability improvements."
                                                },
                                                fontSize = 13.sp
                                            )
                                        }
                                    }
                                },
                                confirmButton = {
                                    Button(
                                        onClick = {
                                            val url = updateInfo.updateUrl.trim()
                                            if (url.startsWith("http://") || url.startsWith("https://")) {
                                                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                                            } else if (!mustForceUpdate) {
                                                vm.dismissUpdateDialog(updateInfo.latestVersion)
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
                                    ) {
                                        Text(if (isKh) "អាប់ដេតឥឡូវនេះ" else "Update Now")
                                    }
                                },
                                dismissButton = if (!mustForceUpdate) {
                                    {
                                        TextButton(
                                            onClick = {
                                                showManualUpdateDialog = false
                                                vm.dismissUpdateDialog(updateInfo.latestVersion)
                                            }
                                        ) {
                                            Text(if (isKh) "ពេលក្រោយ" else "Later")
                                        }
                                    }
                                } else null
                            )
                        }
                    }
                }
            }
        }
    }
}

private data class NavTabItem(
    val route: AppRoute,
    val labelEn: String,
    val labelKh: String,
    val icon: ImageVector
)

@Composable
private fun FloatingBottomNavBar(
    currentRoute: AppRoute,
    isKh: Boolean,
    onSelect: (AppRoute) -> Unit
) {
    val tabs = listOf(
        NavTabItem(AppRoute.HOME, "Home", "ទំព័រដើម", Icons.Default.Home),
        NavTabItem(AppRoute.ATTENDANCE, "Attend", "វត្តមាន", Icons.Default.CalendarMonth),
        NavTabItem(AppRoute.QR_SCANNER, "Scan QR", "ស្កេន QR", Icons.Default.QrCodeScanner),
        NavTabItem(AppRoute.LEAVE, "Leave", "ឈប់សម្រាក", Icons.Default.EventNote),
        NavTabItem(AppRoute.HELP_DESK, "Support", "ជំនួយ", Icons.Default.SupportAgent)
    )

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color.Transparent)
            .navigationBarsPadding()
            .padding(horizontal = 14.dp, vertical = 10.dp)
    ) {
        Surface(
            shape = RoundedCornerShape(26.dp),
            color = SurfaceWhite,
            shadowElevation = 10.dp,
            border = BorderStroke(1.dp, BorderSlate),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 6.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.SpaceEvenly,
                verticalAlignment = Alignment.CenterVertically
            ) {
                tabs.forEach { tab ->
                    val isCenterScan = tab.route == AppRoute.QR_SCANNER
                    val selected = currentRoute == tab.route

                    if (isCenterScan) {
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .clickable(
                                    interactionSource = remember { MutableInteractionSource() },
                                    indication = null
                                ) { onSelect(tab.route) }
                                .padding(vertical = 2.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(2.dp)
                        ) {
                            Surface(
                                shape = CircleShape,
                                shadowElevation = 4.dp,
                                border = BorderStroke(1.5.dp, SkyAccent.copy(alpha = 0.7f)),
                                modifier = Modifier.size(42.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .background(
                                            Brush.linearGradient(listOf(NavyPrimary, SkyAccent))
                                        ),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = tab.icon,
                                        contentDescription = tab.labelEn,
                                        tint = Color.White,
                                        modifier = Modifier.size(22.dp)
                                    )
                                }
                            }
                            Text(
                                text = if (isKh) tab.labelKh else tab.labelEn,
                                color = TextPrimary,
                                fontSize = 9.5.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    } else {
                        val iconScale by animateFloatAsState(
                            targetValue = if (selected) 1.14f else 1f,
                            animationSpec = spring(
                                dampingRatio = Spring.DampingRatioMediumBouncy,
                                stiffness = Spring.StiffnessMediumLow
                            ),
                            label = "navIconScale"
                        )
                        val contentColor by animateColorAsState(
                            targetValue = if (selected) Color.White else TextSecondary,
                            animationSpec = tween(180),
                            label = "navText"
                        )

                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(20.dp))
                                .then(
                                    if (selected) {
                                        Modifier.background(
                                            Brush.horizontalGradient(listOf(NavyPrimary, AccentBlue))
                                        )
                                    } else {
                                        Modifier
                                    }
                                )
                                .clickable(
                                    interactionSource = remember { MutableInteractionSource() },
                                    indication = null
                                ) { onSelect(tab.route) }
                                .padding(vertical = 8.dp, horizontal = 2.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(3.dp)
                            ) {
                                Box(modifier = Modifier.scale(iconScale)) {
                                    Icon(
                                        imageVector = tab.icon,
                                        contentDescription = tab.labelEn,
                                        tint = contentColor,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                                Text(
                                    text = if (isKh) tab.labelKh else tab.labelEn,
                                    color = contentColor,
                                    fontSize = 9.5.sp,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MaintenanceScreen(
    companyName: String,
    message: String,
    isKh: Boolean,
    onRetry: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Surface(
            shape = RoundedCornerShape(24.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            shadowElevation = 6.dp,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = YellowBg,
                    modifier = Modifier.size(64.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Default.Build,
                            contentDescription = null,
                            tint = YellowText,
                            modifier = Modifier.size(30.dp)
                        )
                    }
                }
                Text(
                    text = companyName,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = AccentBlue
                )
                Text(
                    text = if (isKh) "ប្រព័ន្ធកំពុងថែទាំ" else "Scheduled Maintenance",
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = message.ifBlank {
                        if (isKh) {
                            "កម្មវិធីទូរស័ព្ទកំពុងស្ថិតក្នុងការថែទាំបណ្តោះអាសន្ន។ សូមព្យាយាមម្តងទៀតនៅពេលបន្តិចទៀត។"
                        } else {
                            "The mobile app is currently under scheduled maintenance. Please check back shortly."
                        }
                    },
                    fontSize = 13.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(4.dp))
                Button(
                    onClick = onRetry,
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(if (isKh) "ពិនិត្យម្តងទៀត" else "Check Again", fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}

private fun compareSemanticVersions(current: String, target: String): Int {
    if (current.isBlank() || target.isBlank()) return 0
    val cParts = current.trim().removePrefix("v").split(".").map { it.toIntOrNull() ?: 0 }
    val tParts = target.trim().removePrefix("v").split(".").map { it.toIntOrNull() ?: 0 }
    val maxLen = maxOf(cParts.size, tParts.size)
    for (i in 0 until maxLen) {
        val c = cParts.getOrElse(i) { 0 }
        val t = tParts.getOrElse(i) { 0 }
        if (c != t) return c.compareTo(t)
    }
    return 0
}
