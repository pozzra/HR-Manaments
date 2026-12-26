package com.hrmanagement.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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
                                        AppRoute.HELP_DESK,
                                        AppRoute.MORE
                                    )
                                ) {
                                    FloatingBottomNavBar(
                                        currentRoute = currentRoute,
                                        isKh = state.language == "KH",
                                        unreadCount = state.unreadNotifications,
                                        onSelect = { currentRoute = it }
                                    )
                                }
                            }
                        ) { innerPadding ->
                            Box(modifier = Modifier.padding(innerPadding)) {
                                if (!state.isLoggedIn) {
                                    LoginScreen(
                                        state = state,
                                        onLogin = vm::login,
                                        onSaveBaseUrl = vm::saveBaseUrl,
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
                                                onRefresh = vm::refreshAll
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
                                                onOpenWorkTasks = { currentRoute = AppRoute.WORK_TASKS },
                                                onOpenNotifications = { currentRoute = AppRoute.NOTIFICATIONS },
                                                onOpenSessions = { currentRoute = AppRoute.SESSIONS },
                                                onLanguageChange = vm::setLanguage,
                                                onThemeModeChange = vm::setThemeMode,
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
                                                onRevokeSession = vm::revokeSession
                                            )
                                        }
                                    }
                                }
                            }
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
    unreadCount: Int,
    onSelect: (AppRoute) -> Unit
) {
    val tabs = listOf(
        NavTabItem(AppRoute.HOME, "Home", "ទំព័រដើម", Icons.Default.Home),
        NavTabItem(AppRoute.ATTENDANCE, "Attend", "វត្តមាន", Icons.Default.CalendarMonth),
        NavTabItem(AppRoute.LEAVE, "Leave", "ឈប់សម្រាក", Icons.Default.EventNote),
        NavTabItem(AppRoute.HELP_DESK, "Support", "ជំនួយ", Icons.Default.SupportAgent),
        NavTabItem(AppRoute.MORE, "More", "បន្ថែម", Icons.Default.GridView)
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
                    val selected = currentRoute == tab.route
                    val iconScale by animateFloatAsState(
                        targetValue = if (selected) 1.16f else 1f,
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
                            .padding(vertical = 8.dp, horizontal = 4.dp),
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
                                    modifier = Modifier.size(21.dp)
                                )
                                if (tab.route == AppRoute.MORE && unreadCount > 0) {
                                    Box(
                                        modifier = Modifier
                                            .size(8.dp)
                                            .align(Alignment.TopEnd)
                                            .background(RedText, shape = RoundedCornerShape(50))
                                    )
                                }
                            }
                            Text(
                                text = if (isKh) tab.labelKh else tab.labelEn,
                                color = contentColor,
                                fontSize = 10.sp,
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
