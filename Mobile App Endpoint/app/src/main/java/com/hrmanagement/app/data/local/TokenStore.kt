package com.hrmanagement.app.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "hr_mobile_prefs")

class TokenStore(private val context: Context) {

    companion object {
        private val KEY_TOKEN = stringPreferencesKey("auth_token")
        private val KEY_SESSION_ID = stringPreferencesKey("session_id")
        private val KEY_BASE_URL = stringPreferencesKey("base_url")
        private val KEY_LANGUAGE = stringPreferencesKey("language")
        private val KEY_NOTIFIED_IDS = stringSetPreferencesKey("notified_ids")
        private val KEY_COMPANY_NAME = stringPreferencesKey("company_name")
        private val KEY_COMPANY_LOGO = stringPreferencesKey("company_logo")
        private val KEY_THEME_MODE = stringPreferencesKey("theme_mode")
        const val DEFAULT_BASE_URL = "https://hr-manaments.vercel.app/"
    }

    val tokenFlow: Flow<String?> = context.dataStore.data.map { it[KEY_TOKEN] }
    val baseUrlFlow: Flow<String> = context.dataStore.data.map {
        val saved = it[KEY_BASE_URL]
        if (saved.isNullOrBlank() || saved.contains("10.0.2.2") || saved.contains("192.168.1.85")) {
            DEFAULT_BASE_URL
        } else {
            saved
        }
    }
    val languageFlow: Flow<String> = context.dataStore.data.map {
        it[KEY_LANGUAGE] ?: "EN"
    }
    val companyNameFlow: Flow<String> = context.dataStore.data.map {
        it[KEY_COMPANY_NAME] ?: "HR Management"
    }
    val companyLogoFlow: Flow<String?> = context.dataStore.data.map {
        it[KEY_COMPANY_LOGO]
    }
    val themeModeFlow: Flow<String> = context.dataStore.data.map {
        it[KEY_THEME_MODE] ?: "system"
    }

    suspend fun getToken(): String? = tokenFlow.first()

    suspend fun getBaseUrl(): String = baseUrlFlow.first()

    suspend fun saveSession(token: String, sessionId: String) {
        context.dataStore.edit { prefs ->
            prefs[KEY_TOKEN] = token
            prefs[KEY_SESSION_ID] = sessionId
        }
    }

    suspend fun saveBaseUrl(url: String) {
        var trimmed = url.trim()
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            trimmed = "http://$trimmed"
        }
        val normalized = if (trimmed.endsWith("/")) trimmed else "$trimmed/"
        context.dataStore.edit { prefs ->
            prefs[KEY_BASE_URL] = normalized
        }
    }

    suspend fun saveLanguage(lang: String) {
        context.dataStore.edit { prefs ->
            prefs[KEY_LANGUAGE] = lang
        }
    }

    suspend fun saveThemeMode(mode: String) {
        context.dataStore.edit { prefs ->
            prefs[KEY_THEME_MODE] = mode
        }
    }

    suspend fun getNotifiedIds(): Set<String> {
        return context.dataStore.data.map { it[KEY_NOTIFIED_IDS] ?: emptySet() }.first()
    }

    suspend fun addNotifiedIds(ids: Collection<String>) {
        if (ids.isEmpty()) return
        context.dataStore.edit { prefs ->
            val current = prefs[KEY_NOTIFIED_IDS] ?: emptySet()
            prefs[KEY_NOTIFIED_IDS] = (current + ids).toList().takeLast(200).toSet()
        }
    }

    suspend fun saveCompanyBranding(name: String, logo: String?) {
        context.dataStore.edit { prefs ->
            prefs[KEY_COMPANY_NAME] = name
            if (!logo.isNullOrBlank()) {
                prefs[KEY_COMPANY_LOGO] = logo
            } else {
                prefs.remove(KEY_COMPANY_LOGO)
            }
        }
    }

    suspend fun clearSession() {
        context.dataStore.edit { prefs ->
            prefs.remove(KEY_TOKEN)
            prefs.remove(KEY_SESSION_ID)
        }
    }
}
