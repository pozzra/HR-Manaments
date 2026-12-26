package com.hrmanagement.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import com.hrmanagement.app.ui.screens.*
import com.hrmanagement.app.ui.theme.HrManagementTheme
import com.hrmanagement.app.ui.theme.NavyPrimary
import com.hrmanagement.app.viewmodel.HrViewModel

private enum class AppRoute {
    HOME, ATTENDANCE, LEAVE, HELP_DESK, MORE,
    QR_SCANNER, WORK_TASKS, NOTIFICATIONS, SESSIONS
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            HrManagementTheme {
                val vm: HrViewModel = viewModel()
                val state by vm.uiState.collectAsState()
                val snackbarHostState = remember { SnackbarHostState() }
                var showSplash by remember { mutableStateOf(true) }
                var currentRoute by remember { mutableStateOf(AppRoute.HOME) }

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
                        SplashScreen(onFinished = { showSplash = false })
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
                                    NavigationBar {
                                        NavigationBarItem(
                                            selected = currentRoute == AppRoute.HOME,
                                            onClick = { currentRoute = AppRoute.HOME },
                                            icon = { Icon(Icons.Default.Home, contentDescription = "Home") },
                                            label = { Text("Home") },
                                            colors = NavigationBarItemDefaults.colors(selectedIconColor = NavyPrimary, selectedTextColor = NavyPrimary)
                                        )
                                        NavigationBarItem(
                                            selected = currentRoute == AppRoute.ATTENDANCE,
                                            onClick = { currentRoute = AppRoute.ATTENDANCE },
                                            icon = { Icon(Icons.Default.CalendarMonth, contentDescription = "Attendance") },
                                            label = { Text("Attendance") },
                                            colors = NavigationBarItemDefaults.colors(selectedIconColor = NavyPrimary, selectedTextColor = NavyPrimary)
                                        )
                                        NavigationBarItem(
                                            selected = currentRoute == AppRoute.LEAVE,
                                            onClick = { currentRoute = AppRoute.LEAVE },
                                            icon = { Icon(Icons.Default.EventNote, contentDescription = "Leave") },
                                            label = { Text("Leave") },
                                            colors = NavigationBarItemDefaults.colors(selectedIconColor = NavyPrimary, selectedTextColor = NavyPrimary)
                                        )
                                        NavigationBarItem(
                                            selected = currentRoute == AppRoute.HELP_DESK,
                                            onClick = { currentRoute = AppRoute.HELP_DESK },
                                            icon = { Icon(Icons.Default.SupportAgent, contentDescription = "Help Desk") },
                                            label = { Text("Help Desk") },
                                            colors = NavigationBarItemDefaults.colors(selectedIconColor = NavyPrimary, selectedTextColor = NavyPrimary)
                                        )
                                        NavigationBarItem(
                                            selected = currentRoute == AppRoute.MORE,
                                            onClick = { currentRoute = AppRoute.MORE },
                                            icon = { Icon(Icons.Default.Menu, contentDescription = "More") },
                                            label = { Text("More") },
                                            colors = NavigationBarItemDefaults.colors(selectedIconColor = NavyPrimary, selectedTextColor = NavyPrimary)
                                        )
                                    }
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
                                            (fadeIn(tween(260)) + slideInHorizontally(tween(260)) { it / 12 }) togetherWith
                                                fadeOut(tween(200))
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
                                                onChangeFilter = vm::loadTickets,
                                                onCreateTicket = vm::createTicket,
                                                onReplyTicket = vm::replyTicket
                                            )
                                            AppRoute.MORE -> MoreScreen(
                                                state = state,
                                                onOpenWorkTasks = { currentRoute = AppRoute.WORK_TASKS },
                                                onOpenNotifications = { currentRoute = AppRoute.NOTIFICATIONS },
                                                onOpenSessions = { currentRoute = AppRoute.SESSIONS },
                                                onLanguageChange = vm::setLanguage,
                                                onSaveBaseUrl = vm::saveBaseUrl,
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
