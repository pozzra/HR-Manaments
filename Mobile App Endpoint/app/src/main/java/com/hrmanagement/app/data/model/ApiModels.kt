package com.hrmanagement.app.data.model

data class GenericResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val message: String? = null
)

data class LoginRequest(
    val email: String,
    val password: String,
    val deviceId: String = "",
    val deviceModel: String,
    val os: String,
    val appVersion: String = ""
)

data class LoginResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val token: String? = null,
    val sessionId: String? = null,
    val user: MobileUser? = null,
    val role: SystemRole? = null,
    val settings: MobileSettings? = null
)

data class MobileUser(
    val id: String = "",
    val name: String = "",
    val email: String = "",
    val avatarUrl: String? = null,
    val phone: String? = null,
    val joinDate: String? = null,
    val role: String = "",
    val roleId: String? = null,
    val department: String = "",
    val status: String = "Active",
    val initials: String = "HR",
    val lastMobileLogin: String = "",
    val todayAttendance: String = "Present",
    val calendarDays: Map<String, String>? = null,
    val leaveQuotas: LeaveQuotas? = null
)

data class LeaveQuotas(
    val annualTotal: Int = 18,
    val annualUsed: Int = 0,
    val specialTotal: Int = 7,
    val specialUsed: Int = 0,
    val unpaidTotal: Int = 6,
    val unpaidUsed: Int = 0,
    val sickDays: Int = 0
)

data class SystemRole(
    val id: String = "",
    val name: String = "",
    val permissions: List<String> = emptyList(),
    val defaultDayOffWeekdays: List<Int> = listOf(0)
)

data class MobileSettings(
    val companyName: String = "HR Management",
    val companyLogo: String? = null,
    val supportEmail: String = "",
    val defaultLanguage: String = "EN",
    val requireGeofenceClockIn: Boolean = true,
    val pushNotificationsEnabled: Boolean = true
)

data class MobileAppUpdateInfo(
    val latestVersion: String = "1.0.0",
    val minVersion: String = "1.0.0",
    val forceUpdate: Boolean = false,
    val updateUrl: String = "",
    val releaseNotes: String = ""
)

data class CompanyInfo(
    val name: String = "HR Management",
    val logo: String? = null,
    val supportEmail: String = "",
    val maintenanceMode: Boolean = false,
    val maintenanceMessage: String = ""
)

data class CompanyBrandingResponse(
    val ok: Boolean = false,
    val companyName: String = "HR Management",
    val companyLogo: String? = null,
    val supportEmail: String = "",
    val maintenanceMode: Boolean = false,
    val maintenanceMessage: String = "",
    val deviceBanned: Boolean = false,
    val banReason: String = "",
    val mobileApp: MobileAppUpdateInfo? = null
)

data class GeofenceConfig(
    val officeName: String = "Head Office",
    val latitude: Double = 11.5564,
    val longitude: Double = 104.9282,
    val radiusKm: Double = 0.2,
    val requireGeofenceClockIn: Boolean = true
)

data class HomeSummary(
    val todayAttendance: String = "Present",
    val unreadNotifications: Int = 0,
    val openTicketsCount: Int = 0,
    val pendingLeaveCount: Int = 0,
    val activeWorkTasksCount: Int = 0
)

data class QRScanRecord(
    val id: String = "",
    val qrId: String = "",
    val qrToken: String = "",
    val userId: String = "",
    val userName: String = "",
    val action: String = "Check-In",
    val deviceDate: String = "",
    val deviceTime: String = "",
    val deviceInfo: String = "",
    val attendanceStatus: String = "Present",
    val note: String = ""
)

data class HomeResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val user: MobileUser? = null,
    val role: SystemRole? = null,
    val deviceBanned: Boolean = false,
    val banReason: String = "",
    val company: CompanyInfo? = null,
    val mobileApp: MobileAppUpdateInfo? = null,
    val geofence: GeofenceConfig? = null,
    val summary: HomeSummary? = null,
    val recentQrLogs: List<QRScanRecord> = emptyList()
)

data class HolidayItem(
    val id: String = "",
    val date: String = "",
    val name: String = "",
    val type: String = ""
)

data class LateRequest(
    val id: String = "",
    val userId: String = "",
    val employeeName: String = "",
    val date: String = "",
    val expectedTime: String = "",
    val reason: String = "",
    val status: String = "Pending",
    val adminNote: String? = null
)

data class AttendanceResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val todayAttendance: String = "Present",
    val calendarDays: Map<String, String> = emptyMap(),
    val defaultDayOffWeekdays: List<Int> = listOf(0),
    val holidays: List<HolidayItem> = emptyList(),
    val geofence: GeofenceConfig? = null,
    val qrLogs: List<QRScanRecord> = emptyList(),
    val lateRequests: List<LateRequest> = emptyList()
)

data class QrScanRequest(
    val qrToken: String,
    val latitude: Double?,
    val longitude: Double?,
    val isMockLocation: Boolean,
    val deviceInfo: String,
    val deviceDate: String,
    val deviceTime: String
)

data class QrScanResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val record: QRScanRecord? = null,
    val todayAttendance: String? = null,
    val distanceKm: Double? = null
)

data class LateRequestBody(
    val date: String,
    val expectedTime: String,
    val reason: String
)

data class LateRequestResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val request: LateRequest? = null
)

data class LeaveBalanceItem(
    val total: Int = 0,
    val used: Int = 0,
    val remaining: Int = 0
)

data class SickBalanceItem(
    val daysUsed: Int = 0
)

data class LeaveBalances(
    val annual: LeaveBalanceItem = LeaveBalanceItem(18, 0, 18),
    val special: LeaveBalanceItem = LeaveBalanceItem(7, 0, 7),
    val unpaid: LeaveBalanceItem = LeaveBalanceItem(6, 0, 6),
    val sick: SickBalanceItem = SickBalanceItem(0)
)

data class LeaveRequest(
    val id: String = "",
    val userId: String = "",
    val employeeName: String = "",
    val type: String = "Annual",
    val dateRange: String = "",
    val days: Int = 1,
    val reason: String = "",
    val status: String = "Pending",
    val adminComment: String? = null
)

data class LeaveResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val balances: LeaveBalances? = null,
    val requests: List<LeaveRequest> = emptyList()
)

data class LeaveRequestBody(
    val type: String,
    val dateRange: String,
    val days: Int,
    val reason: String
)

data class TicketReply(
    val id: String = "",
    val author: String = "",
    val role: String = "Employee",
    val message: String = "",
    val imageUrl: String? = null,
    val voiceUrl: String? = null,
    val time: String = ""
)

data class HelpDeskTicket(
    val id: String = "",
    val title: String = "",
    val supportType: String = "IT Support",
    val issueType: String = "Computer / hardware",
    val priority: String = "Medium",
    val status: String = "Open",
    val requesterId: String = "",
    val requesterName: String = "",
    val assignedTo: String = "Unassigned",
    val createdAt: String = "",
    val replies: List<TicketReply> = emptyList()
)

data class TicketCounts(
    val myOpen: Int = 0,
    val teamOpen: Int = 0
)

data class TicketsResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val tickets: List<HelpDeskTicket> = emptyList(),
    val counts: TicketCounts? = null
)

data class CreateTicketBody(
    val title: String,
    val supportType: String,
    val issueType: String,
    val priority: String,
    val description: String
)

data class SingleTicketResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val ticket: HelpDeskTicket? = null
)

data class ReplyBody(
    val message: String,
    val imageUrl: String? = null,
    val voiceUrl: String? = null
)

data class UpdateReplyBody(
    val replyId: String,
    val message: String
)

data class WorkTask(
    val id: String = "",
    val title: String = "",
    val description: String = "",
    val assignedToId: String = "",
    val assignedToName: String = "",
    val assignedBy: String = "",
    val priority: String = "Medium",
    val dueDate: String = "",
    val status: String = "Pending",
    val progress: Int = 0,
    val progressNote: String? = null,
    val updatedAt: String = ""
)

data class WorkTasksResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val tasks: List<WorkTask> = emptyList()
)

data class UpdateWorkTaskBody(
    val taskId: String,
    val status: String,
    val progress: Int,
    val progressNote: String
)

data class SingleWorkTaskResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val task: WorkTask? = null
)

data class NotificationItem(
    val id: String = "",
    val title: String = "",
    val message: String = "",
    val target: String = "",
    val type: String = "Announcement",
    val time: String = "",
    val unread: Boolean = true,
    val linkTo: String? = null
)

data class NotificationsResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val notifications: List<NotificationItem> = emptyList(),
    val unreadCount: Int = 0
)

data class MarkNotificationBody(
    val notificationId: String? = null,
    val markAllRead: Boolean? = null
)

data class ActiveSessionItem(
    val id: String = "",
    val userId: String = "",
    val employeeName: String = "",
    val deviceModel: String = "",
    val os: String = "",
    val ipAddress: String = "",
    val location: String? = null,
    val loginTime: String = "",
    val isCurrent: Boolean = false
)

data class SessionsResponse(
    val ok: Boolean = false,
    val error: String? = null,
    val sessions: List<ActiveSessionItem> = emptyList()
)
