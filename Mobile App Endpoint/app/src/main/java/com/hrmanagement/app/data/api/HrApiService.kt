package com.hrmanagement.app.data.api

import com.hrmanagement.app.data.model.*
import retrofit2.Response
import retrofit2.http.*

interface HrApiService {

    @GET("api/mobile/company")
    suspend fun getCompanyBranding(): Response<CompanyBrandingResponse>

    @POST("api/mobile/auth/login")
    suspend fun login(@Body body: LoginRequest): Response<LoginResponse>

    @POST("api/mobile/auth/logout")
    suspend fun logout(): Response<GenericResponse>

    @GET("api/mobile/home")
    suspend fun getHome(): Response<HomeResponse>

    @GET("api/mobile/attendance")
    suspend fun getAttendance(): Response<AttendanceResponse>

    @POST("api/mobile/attendance/qr-scan")
    suspend fun submitQrScan(@Body body: QrScanRequest): Response<QrScanResponse>

    @POST("api/mobile/attendance/late-request")
    suspend fun submitLateRequest(@Body body: LateRequestBody): Response<LateRequestResponse>

    @GET("api/mobile/leave")
    suspend fun getLeave(): Response<LeaveResponse>

    @POST("api/mobile/leave")
    suspend fun submitLeave(@Body body: LeaveRequestBody): Response<GenericResponse>

    @GET("api/mobile/tickets")
    suspend fun getTickets(
        @Query("scope") scope: String = "my",
        @Query("status") status: String? = null
    ): Response<TicketsResponse>

    @POST("api/mobile/tickets")
    suspend fun createTicket(@Body body: CreateTicketBody): Response<SingleTicketResponse>

    @POST("api/mobile/tickets/{id}/reply")
    suspend fun replyTicket(
        @Path("id") ticketId: String,
        @Body body: ReplyBody
    ): Response<SingleTicketResponse>

    @PATCH("api/mobile/tickets/{id}/reply")
    suspend fun updateTicketReply(
        @Path("id") ticketId: String,
        @Body body: UpdateReplyBody
    ): Response<SingleTicketResponse>

    @DELETE("api/mobile/tickets/{id}/reply")
    suspend fun deleteTicketReply(
        @Path("id") ticketId: String,
        @Query("replyId") replyId: String
    ): Response<SingleTicketResponse>

    @GET("api/mobile/work")
    suspend fun getWorkTasks(): Response<WorkTasksResponse>

    @PATCH("api/mobile/work")
    suspend fun updateWorkTask(@Body body: UpdateWorkTaskBody): Response<SingleWorkTaskResponse>

    @GET("api/mobile/notifications")
    suspend fun getNotifications(): Response<NotificationsResponse>

    @PATCH("api/mobile/notifications")
    suspend fun markNotifications(@Body body: MarkNotificationBody): Response<NotificationsResponse>

    @GET("api/mobile/sessions")
    suspend fun getSessions(): Response<SessionsResponse>

    @DELETE("api/mobile/sessions")
    suspend fun revokeSession(@Query("sessionId") sessionId: String? = null): Response<SessionsResponse>
}
