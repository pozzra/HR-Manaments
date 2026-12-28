package com.hrmanagement.app.data.api

import com.hrmanagement.app.data.local.TokenStore
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

object ApiClient {

    @Volatile
    private var cachedToken: String? = null

    @Volatile
    private var cachedAppVersion: String = ""

    @Volatile
    private var cachedDeviceId: String = ""

    @Volatile
    private var cachedDeviceModel: String = ""

    @Volatile
    private var cachedBaseUrl: String? = null

    @Volatile
    private var cachedService: HrApiService? = null

    @Volatile
    private var unauthorizedHandler: (() -> Unit)? = null

    fun setToken(token: String?) {
        cachedToken = token
    }

    fun setAppVersion(version: String) {
        cachedAppVersion = version
    }

    fun getAppVersion(): String = cachedAppVersion

    fun setDeviceMeta(deviceId: String, deviceModel: String) {
        cachedDeviceId = deviceId
        cachedDeviceModel = deviceModel
    }

    fun getDeviceId(): String = cachedDeviceId

    @Synchronized
    fun getService(
        tokenStore: TokenStore,
        baseUrl: String,
        onUnauthorized: (() -> Unit)? = null
    ): HrApiService {
        if (onUnauthorized != null) {
            unauthorizedHandler = onUnauthorized
        }
        val safeUrl = try {
            var u = baseUrl.trim()
            if (!u.startsWith("http://") && !u.startsWith("https://")) {
                u = "http://$u"
            }
            if (!u.endsWith("/")) u = "$u/"
            java.net.URL(u)
            u
        } catch (_: Exception) {
            TokenStore.API_BASE_URL
        }
        val existing = cachedService
        if (existing != null && cachedBaseUrl == safeUrl) {
            return existing
        }

        val authInterceptor = Interceptor { chain ->
            val token = cachedToken
            val appVer = cachedAppVersion
            val devId = cachedDeviceId
            val devModel = cachedDeviceModel
            val reqBuilder = chain.request().newBuilder()
            if (!token.isNullOrBlank()) {
                reqBuilder.addHeader("Authorization", "Bearer $token")
            }
            if (appVer.isNotBlank()) {
                reqBuilder.addHeader("X-App-Version", appVer)
            }
            if (devId.isNotBlank()) {
                reqBuilder.addHeader("X-Device-Id", devId)
            }
            if (devModel.isNotBlank()) {
                reqBuilder.addHeader("X-Device-Model", devModel)
            }
            val response = chain.proceed(reqBuilder.build())
            if (response.code == 401 && !chain.request().url.encodedPath.contains("auth/login")) {
                unauthorizedHandler?.invoke()
            }
            response
        }

        val client = OkHttpClient.Builder()
            .addInterceptor(authInterceptor)
            .connectTimeout(12, TimeUnit.SECONDS)
            .readTimeout(12, TimeUnit.SECONDS)
            .build()

        val service = Retrofit.Builder()
            .baseUrl(safeUrl)
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(HrApiService::class.java)

        cachedBaseUrl = safeUrl
        cachedService = service
        return service
    }
}
