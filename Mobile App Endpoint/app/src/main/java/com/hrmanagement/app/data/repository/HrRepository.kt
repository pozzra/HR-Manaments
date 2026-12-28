package com.hrmanagement.app.data.repository

import android.os.Build
import com.google.gson.Gson
import com.hrmanagement.app.data.api.ApiClient
import com.hrmanagement.app.data.api.HrApiService
import com.hrmanagement.app.data.local.TokenStore
import com.hrmanagement.app.data.model.*
import retrofit2.Response
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeFormatter

class HrRepository(
    private val tokenStore: TokenStore,
    private val onUnauthorized: () -> Unit
) {
    private val gson = Gson()

    private suspend fun api(): HrApiService {
        val token = tokenStore.getToken()
        ApiClient.setToken(token)
        return ApiClient.getService(tokenStore, TokenStore.API_BASE_URL, onUnauthorized)
    }

    private fun <T> parseError(response: Response<T>): String {
        return try {
            val raw = response.errorBody()?.string()
            val parsed = gson.fromJson(raw, GenericResponse::class.java)
            parsed?.error ?: "HTTP ${response.code()}"
        } catch (_: Exception) {
            "HTTP ${response.code()}"
        }
    }

    private suspend fun <T> safeCall(block: suspend (HrApiService) -> Response<T>): Result<T> {
        return try {
            val res = block(api())
            val body = res.body()
            if (res.isSuccessful && body != null) {
                Result.success(body)
            } else {
                Result.failure(Exception(parseError(res)))
            }
        } catch (e: Exception) {
            Result.failure(Exception(e.message ?: "Network error"))
        }
    }

    suspend fun getCompanyBranding(): Result<CompanyBrandingResponse> {
        val res = safeCall { it.getCompanyBranding() }
        res.onSuccess { data ->
            if (data.ok) {
                tokenStore.saveCompanyBranding(data.companyName, data.companyLogo)
            }
        }
        return res
    }

    suspend fun login(email: String, password: String): Result<LoginResponse> {
        val req = LoginRequest(
            email = email.trim(),
            password = password,
            deviceId = ApiClient.getDeviceId(),
            deviceModel = "${Build.MANUFACTURER} ${Build.MODEL}".trim(),
            os = "Android ${Build.VERSION.RELEASE}",
            appVersion = ApiClient.getAppVersion()
        )
        val result = safeCall { it.login(req) }
        result.onSuccess { data ->
            if (data.ok && !data.token.isNullOrBlank() && !data.sessionId.isNullOrBlank()) {
                ApiClient.setToken(data.token)
                tokenStore.saveSession(data.token, data.sessionId)
            }
        }
        return result
    }

    suspend fun logout(): Result<GenericResponse> {
        val res = safeCall { it.logout() }
        ApiClient.setToken(null)
        tokenStore.clearSession()
        return res
    }

    suspend fun getHome(): Result<HomeResponse> = safeCall { it.getHome() }

    suspend fun getAttendance(): Result<AttendanceResponse> = safeCall { it.getAttendance() }

    suspend fun submitQrScan(
        qrToken: String,
        latitude: Double?,
        longitude: Double?,
        isMockLocation: Boolean
    ): Result<QrScanResponse> {
        val localDate = LocalDate.now().toString()
        val localTime = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss"))
        val body = QrScanRequest(
            qrToken = qrToken,
            latitude = latitude,
            longitude = longitude,
            isMockLocation = isMockLocation,
            deviceInfo = "${Build.MANUFACTURER} ${Build.MODEL} (Android ${Build.VERSION.RELEASE})",
            deviceDate = localDate,
            deviceTime = localTime
        )
        return safeCall { it.submitQrScan(body) }
    }

    suspend fun submitLateRequest(
        date: String,
        expectedTime: String,
        reason: String
    ): Result<LateRequestResponse> = safeCall {
        it.submitLateRequest(LateRequestBody(date, expectedTime, reason))
    }

    suspend fun getLeave(): Result<LeaveResponse> = safeCall { it.getLeave() }

    suspend fun submitLeave(
        type: String,
        dateRange: String,
        days: Int,
        reason: String
    ): Result<GenericResponse> = safeCall {
        it.submitLeave(LeaveRequestBody(type, dateRange, days, reason))
    }

    suspend fun getTickets(scope: String, status: String?): Result<TicketsResponse> =
        safeCall { it.getTickets(scope, status) }

    suspend fun createTicket(
        title: String,
        supportType: String,
        issueType: String,
        priority: String,
        description: String
    ): Result<SingleTicketResponse> = safeCall {
        it.createTicket(CreateTicketBody(title, supportType, issueType, priority, description))
    }

    suspend fun replyTicket(
        ticketId: String,
        message: String,
        imageUrl: String? = null,
        voiceUrl: String? = null
    ): Result<SingleTicketResponse> =
        safeCall { it.replyTicket(ticketId, ReplyBody(message, imageUrl, voiceUrl)) }

    suspend fun updateTicketReply(
        ticketId: String,
        replyId: String,
        message: String
    ): Result<SingleTicketResponse> =
        safeCall { it.updateTicketReply(ticketId, UpdateReplyBody(replyId, message)) }

    suspend fun deleteTicketReply(
        ticketId: String,
        replyId: String
    ): Result<SingleTicketResponse> =
        safeCall { it.deleteTicketReply(ticketId, replyId) }

    suspend fun getWorkTasks(): Result<WorkTasksResponse> = safeCall { it.getWorkTasks() }

    suspend fun updateWorkTask(
        taskId: String,
        status: String,
        progress: Int,
        progressNote: String
    ): Result<SingleWorkTaskResponse> = safeCall {
        it.updateWorkTask(UpdateWorkTaskBody(taskId, status, progress, progressNote))
    }

    suspend fun getNotifications(): Result<NotificationsResponse> =
        safeCall { it.getNotifications() }

    suspend fun markNotificationRead(id: String): Result<NotificationsResponse> =
        safeCall { it.markNotifications(MarkNotificationBody(notificationId = id)) }

    suspend fun markAllNotificationsRead(): Result<NotificationsResponse> =
        safeCall { it.markNotifications(MarkNotificationBody(markAllRead = true)) }

    suspend fun getSessions(): Result<SessionsResponse> = safeCall { it.getSessions() }

    suspend fun revokeSession(sessionId: String?): Result<SessionsResponse> =
        safeCall { it.revokeSession(sessionId) }
}
