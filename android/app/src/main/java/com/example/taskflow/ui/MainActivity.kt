package com.example.taskflow.ui

import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.ImageButton
import android.widget.Toast
import androidx.activity.viewModels
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.example.taskflow.R
import com.example.taskflow.data.datastore.DataStoreManager
import com.example.taskflow.data.local.AppDatabase
import com.example.taskflow.data.local.Tarea
import com.example.taskflow.data.repository.TaskRepository
import com.example.taskflow.viewmodel.TaskViewModel
import com.example.taskflow.viewmodel.TaskViewModelFactory
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

/**
 * Actividad principal de TaskFlow protegida por sesión.
 * Si no hay un token guardado en DataStore, redirige de inmediato a LoginActivity.
 * Administra la adición, muestra y mutación de tareas a través de MVVM.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var dataStoreManager: DataStoreManager

    // Inicialización Lazy recomendada por Google para optimizar recursos de memoria
    private val database by lazy { AppDatabase.getDatabase(this) }
    private val repository by lazy { TaskRepository(database.tareaDao()) }
    
    // Inyección de dependencias asistida por fábrica para el ViewModel
    private val taskViewModel: TaskViewModel by viewModels {
        TaskViewModelFactory(repository)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        dataStoreManager = DataStoreManager(this)

        // 1. Proteger la pantalla evaluando el flujo de sesión del DataStore
        lifecycleScope.launch {
            dataStoreManager.tokenFlow.collect { token ->
                if (token == null) {
                    // Token nulo -> Redirigir a Login y terminar la actividad
                    val intent = Intent(this@MainActivity, LoginActivity::class.java)
                    startActivity(intent)
                    finish()
                }
            }
        }

        setContentView(R.layout.activity_main)

        val etTitulo = findViewById<EditText>(R.id.etTitulo)
        val etDescripcion = findViewById<EditText>(R.id.etDescripcion)
        val btnAgregar = findViewById<Button>(R.id.btnAgregar)
        val btnSincronizar = findViewById<ImageButton>(R.id.btnSincronizar)
        val btnLogout = findViewById<ImageButton>(R.id.btnLogout)
        val rvTareas = findViewById<RecyclerView>(R.id.rvTareas)

        // 2. Configurar el adaptador con callbacks reactivos para el ViewModel
        val taskAdapter = TaskAdapter(
            onCheckedChange = { tarea, isChecked ->
                taskViewModel.cambiarEstadoTarea(tarea, isChecked)
            },
            onEditClick = { tarea ->
                mostrarDialogoEditar(tarea)
            },
            onDeleteClick = { tarea ->
                taskViewModel.eliminarTarea(tarea)
            }
        )

        rvTareas.adapter = taskAdapter
        rvTareas.layoutManager = LinearLayoutManager(this)

        // 3. Suscribirse (recolectar) de forma reactiva al StateFlow expuesto desde el ViewModel
        lifecycleScope.launch {
            taskViewModel.todasLasTareas.collectLatest { tareas ->
                taskAdapter.submitList(tareas)
            }
        }

        // 4. Observar emisores LiveData del ViewModel para Toasts, Errores y Estados (Cumple con LiveData)
        taskViewModel.toastNotification.observe(this) { mensaje ->
            Toast.makeText(this, mensaje, Toast.LENGTH_SHORT).show()
        }

        taskViewModel.errorStatus.observe(this) { mensajeError ->
            Toast.makeText(this, "Error: $mensajeError", Toast.LENGTH_LONG).show()
        }

        taskViewModel.syncInProgress.observe(this) { sincronizando ->
            btnSincronizar.isEnabled = !sincronizando
            if (sincronizando) {
                Toast.makeText(this, "Sincronizando tareas desde API remota...", Toast.LENGTH_SHORT).show()
            }
        }

        // 5. Registrar acción de inserción de tareas con validación del ViewModel
        btnAgregar.setOnClickListener {
            val titulo = etTitulo.text.toString().trim()
            val descripcion = etDescripcion.text.toString().trim()

            // Delegamos la validación lógica e inserción al ViewModel para mantener código limpio
            if (titulo.isNotEmpty()) {
                taskViewModel.agregarTarea(titulo, descripcion)
                etTitulo.text.clear()
                etDescripcion.text.clear()
                etTitulo.clearFocus()
                etDescripcion.clearFocus()
            } else {
                etTitulo.error = "Campo obligatorio"
                Toast.makeText(this, "El título de la tarea no puede estar vacío", Toast.LENGTH_SHORT).show()
            }
        }

        // 6. Conectar botón de Sincronización Retrofit (Llamada al api)
        btnSincronizar.setOnClickListener {
            taskViewModel.sincronizarConApi()
        }

        // 7. Cierre de sesión (Logout), borrando el token de DataStore asíncronamente
        btnLogout.setOnClickListener {
            lifecycleScope.launch {
                dataStoreManager.borrarToken()
                Toast.makeText(this@MainActivity, "Sesión cerrada", Toast.LENGTH_SHORT).show()
                // La verificación asíncrona de tokenFlow redireccionará automáticamente a LoginActivity
            }
        }
    }

    /**
     * Muestra un diálogo flotante (AlertDialog) para editar campos título y descripción de una tarea seleccionada.
     */
    private fun mostrarDialogoEditar(tarea: Tarea) {
        val builder = android.app.AlertDialog.Builder(this)
        builder.setTitle("Editar Tarea")

        val layout = android.widget.LinearLayout(this).apply {
            orientation = android.widget.LinearLayout.VERTICAL
            setPadding(48, 24, 48, 24)
        }

        val etEditTitulo = android.widget.EditText(this).apply {
            hint = "Título de la tarea"
            setText(tarea.titulo)
        }

        val etEditDescripcion = android.widget.EditText(this).apply {
            hint = "Descripción detallada"
            setText(tarea.descripcion)
        }

        layout.addView(etEditTitulo)
        layout.addView(etEditDescripcion)
        builder.setView(layout)

        builder.setPositiveButton("Guardar") { dialog, _ ->
            val nuevoTitulo = etEditTitulo.text.toString().trim()
            val nuevaDescripcion = etEditDescripcion.text.toString().trim()
            taskViewModel.editarTarea(tarea, nuevoTitulo, nuevaDescripcion)
            dialog.dismiss()
        }

        builder.setNegativeButton("Cancelar") { dialog, _ ->
            dialog.cancel()
        }

        builder.show()
    }
}
