package com.hrmanagement.app.data.local

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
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
        private val KEY_LEGACY_BASE_URL = stringPreferencesKey("base_url")
        private val KEY_LANGUAGE = stringPreferencesKey("language")
        private val KEY_NOTIFIED_IDS = stringSetPreferencesKey("notified_ids")
        private val KEY_COMPANY_NAME = stringPreferencesKey("company_name")
        private val KEY_COMPANY_LOGO = stringPreferencesKey("company_logo")
        private val KEY_THEME_MODE = stringPreferencesKey("theme_mode")
        private val KEY_SCAN_SOUND_ENABLED = booleanPreferencesKey("scan_sound_enabled")
        const val API_BASE_URL = "https://hr-manaments.vercel.app/"
    }

    val tokenFlow: Flow<String?> = context.dataStore.data.map { it[KEY_TOKEN] }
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
    val scanSoundEnabledFlow: Flow<Boolean> = context.dataStore.data.map {
        it[KEY_SCAN_SOUND_ENABLED] ?: true
    }

    suspend fun getToken(): String? = tokenFlow.first()

    // The backend URL is fixed; drop any address saved by older builds.
    suspend fun clearLegacyBaseUrl() {
        context.dataStore.edit { prefs ->
            prefs.remove(KEY_LEGACY_BASE_URL)
        }
    }

    suspend fun saveSession(token: String, sessionId: String) {
        context.dataStore.edit { prefs ->
            prefs[KEY_TOKEN] = token
            prefs[KEY_SESSION_ID] = sessionId
            prefs.remove(KEY_LEGACY_BASE_URL)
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

    suspend fun saveScanSoundEnabled(enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[KEY_SCAN_SOUND_ENABLED] = enabled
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
