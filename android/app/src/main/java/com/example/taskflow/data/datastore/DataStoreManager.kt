package com.example.taskflow.data.datastore

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

// Extensión para instanciar el DataStore Singleton en el contexto de Android
val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "settings_preferences")

/**
 * Gestor de almacenamiento ligero Jetpack DataStore para persistencia tipo Clave-Valor.
 * Se encarga de almacenar el token de autenticación (JWT simulado).
 */
class DataStoreManager(private val context: Context) {

    companion object {
        // Clave string para almacenar la sesión
        val JWT_TOKEN_KEY = stringPreferencesKey("jwt_auth_token")
    }

    // Flujo (Flow) reactivo que emite el token guardado. Emitirá nulo si el usuario no tiene sesión.
    val tokenFlow: Flow<String?> = context.dataStore.data.map { preferences ->
        preferences[JWT_TOKEN_KEY]
    }

    /**
     * Almacena el token JWT asíncronamente en el disco.
     */
    suspend fun guardarToken(token: String) {
        context.dataStore.edit { preferences ->
            preferences[JWT_TOKEN_KEY] = token
        }
    }

    /**
     * Remueve el token de autenticación, simulando así un cierre de sesión seguro.
     */
    suspend fun borrarToken() {
        context.dataStore.edit { preferences ->
            preferences.remove(JWT_TOKEN_KEY)
        }
    }
}
