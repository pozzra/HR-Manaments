package com.hrmanagement.app.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.hrmanagement.app.HrNotificationBus
import com.hrmanagement.app.data.local.TokenStore
import com.hrmanagement.app.data.model.*
import com.hrmanagement.app.data.repository.HrRepository
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

data class HrUiState(
    val isLoggedIn: Boolean = false,
    val isLoading: Boolean = false,
    val language: String = "EN",
    val themeMode: String = "system",
    val baseUrl: String = TokenStore.DEFAULT_BASE_URL,
    val companyName: String = "HR Management",
    val companyLogo: String? = null,
    val toastMessage: String? = null,
    val isErrorToast: Boolean = false,
    val home: HomeResponse? = null,
    val attendance: AttendanceResponse? = null,
    val leave: LeaveResponse? = null,
    val tickets: TicketsResponse? = null,
    val ticketScope: String = "my",
    val ticketStatusFilter: String = "All",
    val workTasks: List<WorkTask> = emptyList(),
    val notifications: List<NotificationItem> = emptyList(),
    val unreadNotifications: Int = 0,
    val sessions: List<ActiveSessionItem> = emptyList(),
    val lastQrScanResult: QrScanResponse? = null,
    val lastQrError: String? = null
)

class HrViewModel(application: Application) : AndroidViewModel(application) {

    private val tokenStore = TokenStore(application.applicationContext)

    private val _uiState = MutableStateFlow(HrUiState())
    val uiState: StateFlow<HrUiState> = _uiState.asStateFlow()

    private val repository = HrRepository(
        tokenStore = tokenStore,
        onUnauthorized = {
            viewModelScope.launch {
                tokenStore.clearSession()
                _uiState.update {
                    it.copy(
                        isLoggedIn = false,
                        toastMessage = "Session expired or revoked. Please sign in again.",
                        isErrorToast = true
                    )
                }
            }
        }
    )

    init {
        viewModelScope.launch {
            val token = tokenStore.getToken()
            val url = tokenStore.getBaseUrl()
            _uiState.update { it.copy(isLoggedIn = !token.isNullOrBlank(), baseUrl = url) }
            repository.getCompanyBranding()
            if (!token.isNullOrBlank()) {
                refreshAll()
            }
        }
        viewModelScope.launch {
            tokenStore.languageFlow.collect { lang ->
                _uiState.update { it.copy(language = lang) }
            }
        }
        viewModelScope.launch {
            tokenStore.companyNameFlow.collect { name ->
                _uiState.update { it.copy(companyName = name) }
            }
        }
        viewModelScope.launch {
            tokenStore.companyLogoFlow.collect { logo ->
                _uiState.update { it.copy(companyLogo = logo) }
            }
        }
        viewModelScope.launch {
            tokenStore.themeModeFlow.collect { mode ->
                _uiState.update { it.copy(themeMode = mode) }
            }
        }
        viewModelScope.launch {
            tokenStore.baseUrlFlow.collect { url ->
                _uiState.update { it.copy(baseUrl = url) }
            }
        }
        viewModelScope.launch {
            HrNotificationBus.newNotificationEvents.collect {
                if (_uiState.value.isLoggedIn) {
                    refreshAll()
                }
            }
        }
        viewModelScope.launch {
            while (isActive) {
                delay(5_000L)
                if (_uiState.value.isLoggedIn && !_uiState.value.isLoading) {
                    refreshAll()
                } else if (!_uiState.value.isLoggedIn) {
                    try {
                        repository.getCompanyBranding()
                    } catch (_: Exception) {}
                }
            }
        }
    }

    fun clearToast() {
        _uiState.update { it.copy(toastMessage = null, isErrorToast = false) }
    }

    fun setLanguage(lang: String) {
        viewModelScope.launch {
            tokenStore.saveLanguage(lang)
        }
    }

    fun setThemeMode(mode: String) {
        viewModelScope.launch {
            tokenStore.saveThemeMode(mode)
        }
    }

    fun saveBaseUrl(url: String) {
        viewModelScope.launch {
            var trimmed = url.trim()
            if (trimmed.isEmpty()) {
                _uiState.update {
                    it.copy(toastMessage = "Server URL cannot be empty", isErrorToast = true)
                }
                return@launch
            }
            if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
                trimmed = "http://$trimmed"
            }
            tokenStore.saveBaseUrl(trimmed)
            _uiState.update {
                it.copy(toastMessage = "Server URL saved: $trimmed", isErrorToast = false)
            }
        }
    }

    fun login(email: String, password: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            val result = repository.login(email, password)
            result.fold(
                onSuccess = { res ->
                    if (res.ok) {
                        res.settings?.let { s ->
                            tokenStore.saveCompanyBranding(s.companyName, s.companyLogo)
                        }
                        _uiState.update {
                            it.copy(
                                isLoggedIn = true,
                                isLoading = false,
                                companyName = res.settings?.companyName ?: it.companyName,
                                companyLogo = res.settings?.companyLogo ?: it.companyLogo,
                                toastMessage = "Welcome, ${res.user?.name ?: ""}"
                            )
                        }
                        refreshAll()
                    } else {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                toastMessage = res.error ?: "Login failed",
                                isErrorToast = true
                            )
                        }
                    }
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            toastMessage = err.message ?: "Login error",
                            isErrorToast = true
                        )
                    }
                }
            )
        }
    }

    fun logout() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            repository.logout()
            _uiState.update {
                HrUiState(
                    isLoggedIn = false,
                    language = it.language,
                    baseUrl = it.baseUrl,
                    toastMessage = "Signed out"
                )
            }
        }
    }

    fun refreshAll() {
        viewModelScope.launch {
            try {
                coroutineScope {
                    val homeJob = async { repository.getHome() }
                    val attJob = async { repository.getAttendance() }
                    val leaveJob = async { repository.getLeave() }
                    val ticketJob = async {
                        val statusParam = if (_uiState.value.ticketStatusFilter == "All") null else _uiState.value.ticketStatusFilter
                        repository.getTickets(_uiState.value.ticketScope, statusParam)
                    }
                    val workJob = async { repository.getWorkTasks() }
                    val notifJob = async { repository.getNotifications() }
                    val sessJob = async { repository.getSessions() }

                    val homeRes = homeJob.await().getOrNull()
                    val attRes = attJob.await().getOrNull()
                    val leaveRes = leaveJob.await().getOrNull()
                    val ticketRes = ticketJob.await().getOrNull()
                    val workRes = workJob.await().getOrNull()
                    val notifRes = notifJob.await().getOrNull()
                    val sessRes = sessJob.await().getOrNull()

                    homeRes?.company?.let { comp ->
                        tokenStore.saveCompanyBranding(comp.name, comp.logo)
                    }

                    _uiState.update { current ->
                        current.copy(
                            home = homeRes ?: current.home,
                            companyName = homeRes?.company?.name ?: current.companyName,
                            companyLogo = homeRes?.company?.logo ?: current.companyLogo,
                            attendance = attRes ?: current.attendance,
                            leave = leaveRes ?: current.leave,
                            tickets = ticketRes ?: current.tickets,
                            workTasks = workRes?.tasks ?: current.workTasks,
                            notifications = notifRes?.notifications ?: current.notifications,
                            unreadNotifications = notifRes?.unreadCount
                                ?: homeRes?.summary?.unreadNotifications
                                ?: current.unreadNotifications,
                            sessions = sessRes?.sessions ?: current.sessions
                        )
                    }
                }
            } catch (_: Exception) {
                // Keep existing state safely on transient reload error
            }
        }
    }

    fun loadHome() {
        viewModelScope.launch {
            repository.getHome().onSuccess { data ->
                _uiState.update {
                    it.copy(
                        home = data,
                        unreadNotifications = data.summary?.unreadNotifications ?: it.unreadNotifications
                    )
                }
            }
        }
    }

    fun loadAttendance() {
        viewModelScope.launch {
            repository.getAttendance().onSuccess { data ->
                _uiState.update { it.copy(attendance = data) }
            }
        }
    }

    fun submitQrScan(
        qrToken: String,
        latitude: Double?,
        longitude: Double?,
        isMockLocation: Boolean
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, lastQrError = null) }
            repository.submitQrScan(qrToken, latitude, longitude, isMockLocation).fold(
                onSuccess = { res ->
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            lastQrScanResult = res,
                            lastQrError = null,
                            toastMessage = "${res.record?.action}: ${res.record?.attendanceStatus} (${res.record?.note})",
                            isErrorToast = false
                        )
                    }
                    loadHome()
                    loadAttendance()
                },
                onFailure = { err ->
                    val msg = err.message ?: "QR scan failed"
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            lastQrScanResult = null,
                            lastQrError = msg,
                            toastMessage = msg,
                            isErrorToast = true
                        )
                    }
                }
            )
        }
    }

    fun submitLateRequest(date: String, expectedTime: String, reason: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            repository.submitLateRequest(date, expectedTime, reason).fold(
                onSuccess = {
                    _uiState.update {
                        it.copy(isLoading = false, toastMessage = "Late request submitted")
                    }
                    loadAttendance()
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(isLoading = false, toastMessage = err.message, isErrorToast = true)
                    }
                }
            )
        }
    }

    fun loadLeave() {
        viewModelScope.launch {
            repository.getLeave().onSuccess { data ->
                _uiState.update { it.copy(leave = data) }
            }
        }
    }

    fun submitLeave(type: String, dateRange: String, days: Int, reason: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            repository.submitLeave(type, dateRange, days, reason).fold(
                onSuccess = {
                    _uiState.update {
                        it.copy(isLoading = false, toastMessage = "Leave request submitted")
                    }
                    loadLeave()
                    loadHome()
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(isLoading = false, toastMessage = err.message, isErrorToast = true)
                    }
                }
            )
        }
    }

    fun loadTickets(
        scope: String = _uiState.value.ticketScope,
        status: String = _uiState.value.ticketStatusFilter
    ) {
        _uiState.update { it.copy(ticketScope = scope, ticketStatusFilter = status) }
        viewModelScope.launch {
            val statusParam = if (status == "All") null else status
            repository.getTickets(scope, statusParam).onSuccess { data ->
                _uiState.update { it.copy(tickets = data) }
            }
        }
    }

    fun createTicket(
        title: String,
        supportType: String,
        issueType: String,
        priority: String,
        description: String
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            repository.createTicket(title, supportType, issueType, priority, description).fold(
                onSuccess = { res ->
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            toastMessage = "Created ticket ${res.ticket?.id ?: ""}"
                        )
                    }
                    loadTickets()
                    loadHome()
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(isLoading = false, toastMessage = err.message, isErrorToast = true)
                    }
                }
            )
        }
    }

    fun replyTicket(
        ticketId: String,
        message: String,
        imageUrl: String? = null,
        voiceUrl: String? = null
    ) {
        viewModelScope.launch {
            repository.replyTicket(ticketId, message, imageUrl, voiceUrl).fold(
                onSuccess = {
                    _uiState.update { it.copy(toastMessage = "Reply sent") }
                    loadTickets()
                },
                onFailure = { err ->
                    _uiState.update { it.copy(toastMessage = err.message, isErrorToast = true) }
                }
            )
        }
    }

    fun updateTicketReply(ticketId: String, replyId: String, message: String) {
        viewModelScope.launch {
            repository.updateTicketReply(ticketId, replyId, message).fold(
                onSuccess = {
                    _uiState.update { it.copy(toastMessage = "Message updated") }
                    loadTickets()
                },
                onFailure = { err ->
                    _uiState.update { it.copy(toastMessage = err.message, isErrorToast = true) }
                }
            )
        }
    }

    fun deleteTicketReply(ticketId: String, replyId: String) {
        viewModelScope.launch {
            repository.deleteTicketReply(ticketId, replyId).fold(
                onSuccess = {
                    _uiState.update { it.copy(toastMessage = "Message deleted") }
                    loadTickets()
                },
                onFailure = { err ->
                    _uiState.update { it.copy(toastMessage = err.message, isErrorToast = true) }
                }
            )
        }
    }

    fun loadWorkTasks() {
        viewModelScope.launch {
            repository.getWorkTasks().onSuccess { data ->
                _uiState.update { it.copy(workTasks = data.tasks) }
            }
        }
    }

    fun updateWorkTask(taskId: String, status: String, progress: Int, note: String) {
        viewModelScope.launch {
            repository.updateWorkTask(taskId, status, progress, note).fold(
                onSuccess = {
                    _uiState.update { it.copy(toastMessage = "Task updated") }
                    loadWorkTasks()
                    loadHome()
                },
                onFailure = { err ->
                    _uiState.update { it.copy(toastMessage = err.message, isErrorToast = true) }
                }
            )
        }
    }

    fun loadNotifications() {
        viewModelScope.launch {
            repository.getNotifications().onSuccess { data ->
                _uiState.update {
                    it.copy(
                        notifications = data.notifications,
                        unreadNotifications = data.unreadCount
                    )
                }
            }
        }
    }

    fun markNotificationRead(id: String) {
        viewModelScope.launch {
            repository.markNotificationRead(id).onSuccess { data ->
                _uiState.update {
                    it.copy(
                        notifications = data.notifications,
                        unreadNotifications = data.unreadCount
                    )
                }
            }
        }
    }

    fun markAllNotificationsRead() {
        viewModelScope.launch {
            repository.markAllNotificationsRead().onSuccess { data ->
                _uiState.update {
                    it.copy(
                        notifications = data.notifications,
                        unreadNotifications = data.unreadCount,
                        toastMessage = "All notifications marked as read"
                    )
                }
            }
        }
    }

    fun loadSessions() {
        viewModelScope.launch {
            repository.getSessions().onSuccess { data ->
                _uiState.update { it.copy(sessions = data.sessions) }
            }
        }
    }

    fun revokeSession(sessionId: String?) {
        viewModelScope.launch {
            repository.revokeSession(sessionId).fold(
                onSuccess = { data ->
                    _uiState.update {
                        it.copy(
                            sessions = data.sessions,
                            toastMessage = "Session revoked"
                        )
                    }
                },
                onFailure = { err ->
                    _uiState.update { it.copy(toastMessage = err.message, isErrorToast = true) }
                }
            )
        }
    }
}
