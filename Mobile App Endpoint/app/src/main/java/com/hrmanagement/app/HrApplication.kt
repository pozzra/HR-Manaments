package com.hrmanagement.app

import android.app.Application
import android.os.Build
import android.provider.Settings
import com.hrmanagement.app.data.api.ApiClient
import com.hrmanagement.app.data.local.TokenStore
import com.hrmanagement.app.util.NotificationHelper
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

object HrNotificationBus {
    val newNotificationEvents = MutableSharedFlow<Unit>(extraBufferCapacity = 4)
}

class HrApplication : Application() {

    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onCreate() {
        super.onCreate()
        try {
            val vName = packageManager.getPackageInfo(packageName, 0).versionName ?: "1.0.0"
            ApiClient.setAppVersion(vName)
        } catch (_: Exception) {}
        try {
            val androidId = Settings.Secure.getString(contentResolver, Settings.Secure.ANDROID_ID) ?: ""
            val model = "${Build.MANUFACTURER} ${Build.MODEL}".trim()
            ApiClient.setDeviceMeta(androidId, model)
        } catch (_: Exception) {}
        NotificationHelper.ensureChannel(this)
        startNotificationPolling()
    }

    private fun startNotificationPolling() {
        val tokenStore = TokenStore(applicationContext)
        appScope.launch {
            while (isActive) {
                try {
                    val token = tokenStore.getToken()
                    if (!token.isNullOrBlank()) {
                        ApiClient.setToken(token)
                        val api = ApiClient.getService(tokenStore, TokenStore.API_BASE_URL) {}
                        val res = api.getNotifications()
                        val body = res.body()
                        if (res.isSuccessful && body != null && body.ok) {
                            val unread = body.notifications.filter { it.unread }
                            val alreadyNotified = tokenStore.getNotifiedIds()

                            val fresh = unread.filter { it.id !in alreadyNotified }
                            android.util.Log.d(
                                "HR_NOTIF",
                                "total=${body.notifications.size} unread=${unread.size} fresh=${fresh.size}"
                            )
                            if (fresh.isNotEmpty()) {
                                // Show at most 3 latest banners at once to avoid flooding
                                fresh.take(3).forEach { item ->
                                    NotificationHelper.showNotification(applicationContext, item)
                                }
                                tokenStore.addNotifiedIds(fresh.map { it.id })
                                HrNotificationBus.newNotificationEvents.tryEmit(Unit)
                            }
                        }
                    }
                } catch (_: Exception) {
                    // Ignore transient network errors while polling
                }
                delay(6_000L)
            }
        }
    }
}
