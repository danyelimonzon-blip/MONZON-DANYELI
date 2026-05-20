package com.example.taskflow.ui

import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.example.taskflow.R
import com.example.taskflow.data.datastore.DataStoreManager
import kotlinx.coroutines.launch

/**
 * Pantalla de inicio de sesión de TaskFlow.
 * Simula validaciones de autenticación JWT y guarda el token en DataStore Preferences.
 */
class LoginActivity : AppCompatActivity() {

    private lateinit var dataStoreManager: DataStoreManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_login)

        dataStoreManager = DataStoreManager(this)

        val etEmail = findViewById<EditText>(R.id.etEmail)
        val etPassword = findViewById<EditText>(R.id.etPassword)
        val btnLogin = findViewById<Button>(R.id.btnLogin)

        btnLogin.setOnClickListener {
            val email = etEmail.text.toString().trim()
            val password = etPassword.text.toString().trim()

            if (email.isNotEmpty() && password.isNotEmpty()) {
                // Validación simplificada: cualquier usuario o credenciales harcodeadas de demo
                if (email == "admin@taskflow.com" && password == "admin123") {
                    
                    // JWT token estructurado e imitando firmas reales para robustez educativa
                    val fakeJwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
                                  "eyJzdWIiOiJhZG1pbkB0YXNrZmxvdy5jb20iLCJuYW1lIjoiVXN1YXJpbyBBZG1pbiIsImlhdCI6MTUxNjIzOTAyMn0." +
                                  "7gVl_Z6z5Aep73DkUvN3-6m2W3LgHh9A0d7ZJszXgIs"

                    lifecycleScope.launch {
                        dataStoreManager.guardarToken(fakeJwt)
                        Toast.makeText(this@LoginActivity, "Sesión Iniciada Correctamente", Toast.LENGTH_SHORT).show()
                        
                        // Redirige al inicio y finaliza la LoginActivity para que no pueda volver con botón Back
                        val intent = Intent(this@LoginActivity, MainActivity::class.java)
                        startActivity(intent)
                        finish()
                    }
                } else {
                    Toast.makeText(
                        this, 
                        "Credenciales incorrectas.\nTip: use admin@taskflow.com y contraseña admin123", 
                        Toast.LENGTH_LONG
                    ).show()
                }
            } else {
                Toast.makeText(this, "Por favor, llene todos los campos", Toast.LENGTH_SHORT).show()
            }
        }
    }
}
