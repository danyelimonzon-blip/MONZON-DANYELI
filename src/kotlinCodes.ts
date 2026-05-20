export interface CodeFile {
  name: string;
  path: string;
  language: 'kotlin' | 'xml' | 'groovy' | 'markdown';
  description: string;
  keyConcepts: string[];
  content: string;
}

export const KOTLIN_CODES: Record<string, CodeFile> = {
  taskEntity: {
    name: "TaskEntity.kt",
    path: "com/example/taskflow/data/local/TaskEntity.kt",
    language: "kotlin",
    description: "Define el modelo de datos de la tarea persistido. Representa la tabla 'tareas' en la base de datos de Room.",
    keyConcepts: ["@Entity", "@PrimaryKey", "Atributos inmutables", "Kotlin Data Class"],
    content: `package com.example.taskflow.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

/**
 * Entidad que representa la tabla 'tareas' en el motor Room de Android.
 * Almacena información sobre las tareas con su id autogenerado, título, descripción y estado.
 */
@Entity(tableName = "tareas")
data class Tarea(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val titulo: String,
    val descripcion: String,
    val completada: Boolean = false
)`
  },
  taskDao: {
    name: "TaskDao.kt",
    path: "com/example/taskflow/data/local/TaskDao.kt",
    language: "kotlin",
    description: "Interface DAO (Data Access Object) que define las operaciones de base de datos usando Kotlin Flow.",
    keyConcepts: ["@Dao", "@Query", "Asincronía asíncrona suspend", "Flujos reactivos Flow"],
    content: `package com.example.taskflow.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

/**
 * Data Access Object (DAO) para interactuar con la tabla 'tareas' de la base de datos Room.
 * Utiliza Kotlin Flow para emitir flujos reactivos de datos cuando hay actualizaciones.
 */
@Dao
interface TareaDao {

    // Retorna un flujo (Flow) de la lista de tareas. Room actualiza automáticamente este Flow
    // cada vez que hay cambios en la tabla 'tareas'.
    @Query("SELECT * FROM tareas ORDER BY id DESC")
    fun obtenerTodas(): Flow<List<Tarea>>

    // Inserta una tarea nueva o actualiza una existente (si se provee el mismo id)
    // El modificador 'suspend' asegura que se corra asíncronamente en una Corrutina.
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertar(tarea: Tarea)

    // Elimina una tarea de la base de datos de manera asíncrona.
    @Delete
    suspend fun eliminar(tarea: Tarea)
}`
  },
  appDatabase: {
    name: "AppDatabase.kt",
    path: "com/example/taskflow/data/local/AppDatabase.kt",
    language: "kotlin",
    description: "Singleton de Room que inicializa la base de datos SQLite encapsulada de forma segura para multi-hilos.",
    keyConcepts: ["RoomDatabase", "@Volatile", "getDatabase Singleton", "synchronized()"],
    content: `package com.example.taskflow.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

/**
 * Base de datos principal de Room de la aplicación TaskFlow.
 * Declara las entidades y posee el DAO respectivo para acceso a datos.
 */
@Database(entities = [Tarea::class], version = 1, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {

    abstract fun tareaDao(): TareaDao

    companion object {
        // Volatile asegura que los cambios en la variable sean visibles para todos los hilos al instante
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getDatabase(context: Context): AppDatabase {
            // Si la instancia ya existe, la retorna; si no, la crea de manera thread-safe (sincronizada)
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "taskflow_database"
                )
                .fallbackToDestructiveMigration() // Facilita migraciones durante desarrollo
                .build()
                INSTANCE = instance
                instance
            }
        }
    }
}`
  },
  todoService: {
    name: "TodoService.kt",
    path: "com/example/taskflow/data/remote/TodoService.kt",
    language: "kotlin",
    description: "Interface de consulta para la API pública remota con anotaciones HTTP de Retrofit.",
    keyConcepts: ["Retrofit HTTP @GET", "Data Transfer Object (DTO)", "Query Parameters", "suspend functions"],
    content: `package com.example.taskflow.data.remote

import retrofit2.http.GET
import retrofit2.http.Query

/**
 * DTO (Data Transfer Object) para representar una tarea obtenida mediante Retrofit de la API Pública.
 */
data class TodoDto(
    val id: Int,
    val title: String,
    val completed: Boolean
)

/**
 * Definición del servicio HTTP mediante anotaciones de Retrofit.
 * Permite descargar un listado de tareas desde un servidor externo de forma asíncrona.
 */
interface TodoService {
    @GET("todos")
    suspend fun obtenerTareasDeApi(
        @Query("_limit") limit: Int = 5
    ): List<TodoDto>
}`
  },
  retrofitClient: {
    name: "RetrofitClient.kt",
    path: "com/example/taskflow/data/remote/RetrofitClient.kt",
    language: "kotlin",
    description: "Singleton que configura la conexión HTTP y parseador Gson para Retrofit.",
    keyConcepts: ["Retrofit Builder", "GsonConverterFactory", "Lazy Initialization Client"],
    content: `package com.example.taskflow.data.remote

import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory

/**
 * Cliente Singleton para inicializar y proveer el servicio de Retrofit de forma perezosa (Lazy).
 * Optimiza la reutilización de conexiones de red.
 */
object RetrofitClient {
    private const val BASE_URL = "https://jsonplaceholder.typicode.com/"

    val servicio: TodoService by lazy {
        Retrofit.Builder()
            .baseUrl(BASE_URL)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(TodoService::class.java)
    }
}`
  },
  taskRepository: {
    name: "TaskRepository.kt",
    path: "com/example/taskflow/data/repository/TaskRepository.kt",
    language: "kotlin",
    description: "Implementa el Repositorio de datos que centraliza las consultas y aisla las fuentes de datos físicas (Room local y Retrofit API).",
    keyConcepts: ["Separación de responsabilidades", "Única fuente de verdad (Single Source of Truth)", "Exposición de Flows", "Api Integration"],
    content: `package com.example.taskflow.data.repository

import com.example.taskflow.data.local.Tarea
import com.example.taskflow.data.local.TareaDao
import com.example.taskflow.data.remote.RetrofitClient
import kotlinx.coroutines.flow.Flow

/**
 * Repositorio de la arquitectura MVVM.
 * Sirve como única fuente de verdad y abstrae el origen de los datos (acoplando Room local y llamadas de Retrofit).
 */
class TaskRepository(private val tareaDao: TareaDao) {

    // Exponemos el flujo de tareas directamente al ViewModel
    val obtenerTodas: Flow<List<Tarea>> = tareaDao.obtenerTodas()

    // Inserta o actualiza una tarea en la DB en un hilo de fondo (suspendido)
    suspend fun insertar(tarea: Tarea) {
        tareaDao.insertar(tarea)
    }

    // Elimina una tarea de la DB en un hilo de fondo (suspendido)
    suspend fun eliminar(tarea: Tarea) {
        tareaDao.eliminar(tarea)
    }

    /**
     * Descarga datos reales desde una API pública externa (JSONPlaceholder) mediante Retrofit
     * y los consolida en el almacenamiento de base de datos local de Room.
     */
    suspend fun sincronizarDeServidor(): List<Tarea> {
        val todosDeApi = RetrofitClient.servicio.obtenerTareasDeApi(5)
        val tareasInsertadas = ArrayList<Tarea>()
        for (dto in todosDeApi) {
            val nuevaTarea = Tarea(
                titulo = "[API] \${dto.title}",
                descripcion = "Importada desde jsonplaceholder.typicode.com (Item ID: \${dto.id})",
                completada = dto.completed
            )
            tareaDao.insertar(nuevaTarea)
            tareasInsertadas.add(nuevaTarea)
        }
        return tareasInsertadas
    }
}`
  },
  taskViewModel: {
    name: "TaskViewModel.kt",
    path: "com/example/taskflow/viewmodel/TaskViewModel.kt",
    language: "kotlin",
    description: "Capa ViewModel. Conserva el estado de la UI, gestiona la asincronía de base de datos e internet, y expone LiveData para mensajes de Toast y validación.",
    keyConcepts: ["StateFlow", "StateFlow reactive updates", "LiveData single-events", "viewModelScope.launch", "Validación campos vacíos"],
    content: `package com.example.taskflow.viewmodel

import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.taskflow.data.local.Tarea
import com.example.taskflow.data.repository.TaskRepository
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

/**
 * ViewModel encargado de la lógica de negocio y preparación de datos para la UI.
 * Expone StateFlow para listado de datos reactivos y LiveData para eventos de una sola dirección (mensajes de Toast/Errores).
 */
class TaskViewModel(private val repository: TaskRepository) : ViewModel() {

    // Convierte el Flow frío del repositorio en un StateFlow caliente (hot) para optimizar
    // recursos en cambios de configuración (como rotar pantalla).
    val todasLasTareas: StateFlow<List<Tarea>> = repository.obtenerTodas
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000), // Mantiene la DB activa 5 segundos extra por si se rota la pantalla
            initialValue = emptyList()
        )

    // LiveData que reporta errores o validaciones a la Actividad (Requisito: LiveData)
    private val _errorStatus = MutableLiveData<String>()
    val errorStatus: LiveData<String> get() = _errorStatus

    // LiveData que reporta notificaciones tipo Toast a la Actividad (Requisito: LiveData)
    private val _toastNotification = MutableLiveData<String>()
    val toastNotification: LiveData<String> get() = _toastNotification

    // LiveData que rastrea si hay una sincronización en curso mediante Retrofit (Requisito: LiveData)
    private val _syncInProgress = MutableLiveData<Boolean>()
    val syncInProgress: LiveData<Boolean> get() = _syncInProgress

    /**
     * Agrega una nueva tarea asincrónicamente con validación previa de campo vacío.
     */
    fun agregarTarea(titulo: String, descripcion: String) {
        if (titulo.isBlank()) {
            _errorStatus.value = "Por favor ingresa un título para la tarea"
            return
        }
        viewModelScope.launch {
            try {
                val nuevaTarea = Tarea(titulo = titulo, descripcion = descripcion, completada = false)
                repository.insertar(nuevaTarea)
                _toastNotification.value = "¡Tarea creada con éxito!"
            } catch (e: Exception) {
                _errorStatus.value = "Error al guardar tarea: \${e.message}"
            }
        }
    }

    /**
     * Edita una tarea existente en la base de datos de Room con validación de datos.
     */
    fun editarTarea(tarea: Tarea, nuevoTitulo: String, nuevaDescripcion: String) {
        if (nuevoTitulo.isBlank()) {
            _errorStatus.value = "El título de la tarea editada no puede estar vacío"
            return
        }
        viewModelScope.launch {
            try {
                val tareaActualizada = tarea.copy(titulo = nuevoTitulo, descripcion = nuevaDescripcion)
                repository.insertar(tareaActualizada)
                _toastNotification.value = "¡Tarea modificada exitosamente!"
            } catch (e: Exception) {
                _errorStatus.value = "Error al actualizar tarea: \${e.message}"
            }
        }
    }

    /**
     * Alterna el estado de completado de una tarea específica con seguridad asíncrona.
     */
    fun cambiarEstadoTarea(tarea: Tarea, completada: Boolean) {
        viewModelScope.launch {
            val tareaActualizada = tarea.copy(completada = completada)
            repository.insertar(tareaActualizada)
            if (completada) {
                _toastNotification.value = "Tarea marcada como completada"
            } else {
                _toastNotification.value = "Tarea marcada como pendiente"
            }
        }
    }

    /**
     * Envía la orden asíncrona de eliminar una tarea específica de la base de datos de Room.
     */
    fun eliminarTarea(tarea: Tarea) {
        viewModelScope.launch {
            repository.eliminar(tarea)
            _toastNotification.value = "Tarea eliminada de la base de datos"
        }
    }

    /**
     * Sincroniza tareas del servidor mediante la red con Retrofit
     */
    fun sincronizarConApi() {
        _syncInProgress.value = true
        viewModelScope.launch {
            try {
                val tareasRecibidas = repository.sincronizarDeServidor()
                _toastNotification.value = "API sincronizada: \${tareasRecibidas.size} tareas importadas desde JSONPlaceholder"
            } catch (e: Exception) {
                _errorStatus.value = "Fallo en llamada Retrofit: Compruebe su conexión a Internet"
            } finally {
                _syncInProgress.value = false
            }
        }
    }
}

/**
 * Factory necesaria para instanciar el ViewModel inyectando la dependencia externa (TaskRepository).
 */
class TaskViewModelFactory(private val repository: TaskRepository) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(TaskViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return TaskViewModel(repository) as T
        }
        throw IllegalArgumentException("ViewModel clase desconocida en TaskFlow")
    }
}`
  },
  dataStoreManager: {
    name: "DataStoreManager.kt",
    path: "com/example/taskflow/data/datastore/DataStoreManager.kt",
    language: "kotlin",
    description: "Manejo persistente y asíncrono de preferencias simples (como el JWT) con Jetpack DataStore.",
    keyConcepts: ["preferencesDataStore", "stringPreferencesKey", "DataStore edit", "Flow mapping"],
    content: `package com.example.taskflow.data.datastore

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
}`
  },
  loginActivity: {
    name: "LoginActivity.kt",
    path: "com/example/taskflow/ui/LoginActivity.kt",
    language: "kotlin",
    description: "Controlador de la vista de Login. Valida credenciales e interactúa asincrónicamente con el DataStore en el ciclo de vida del usuario.",
    keyConcepts: ["lifecycleScope.launch", "Intent redirección", "findViewById()", "Toast.makeText()"],
    content: `package com.example.taskflow.ui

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
                // Validación simplificada: credenciales hardcodeadas de demo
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
                        "Credenciales incorrectas.\\nTip: use admin@taskflow.com y contraseña admin123", 
                        Toast.LENGTH_LONG
                    ).show()
                }
            } else {
                Toast.makeText(this, "Por favor, llene todos los campos", Toast.LENGTH_SHORT).show()
            }
        }
    }
}`
  },
  mainActivity: {
    name: "MainActivity.kt",
    path: "com/example/taskflow/ui/MainActivity.kt",
    language: "kotlin",
    description: "Controlador de la vista principal. Vincula observables LiveData y colectores Flow a la UI, y lanza el AlertDialog para editar tareas.",
    keyConcepts: ["by lazy inicialización", "collectLatest para flujos", "observe LiveData", "Dialog builder Editor", "API Sync binding"],
    content: `package com.example.taskflow.ui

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
                // La verifcación asíncrona de tokenFlow redireccionará automáticamente a LoginActivity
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
}`
  },
  taskAdapter: {
    name: "TaskAdapter.kt",
    path: "com/example/taskflow/ui/TaskAdapter.kt",
    language: "kotlin",
    description: "Implementación del ListAdapter del RecyclerView usando DiffUtil para repintados de listas súper eficientes.",
    keyConcepts: ["ListAdapter", "DiffUtil.ItemCallback", "ViewHolder", "onBindViewHolder", "Tachado de texto Paint.STRIKE_THRU_TEXT_FLAG"],
    content: `package com.example.taskflow.ui

import android.graphics.Paint
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.CheckBox
import android.widget.ImageButton
import android.widget.TextView
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.example.taskflow.R
import com.example.taskflow.data.local.Tarea

/**
 * Adaptador de RecyclerView optimizado usando ListAdapter y DiffUtil.
 * Permite renderizados fluidos calculando la diferencia exacta entre listas.
 */
class TaskAdapter(
    private val onCheckedChange: (Tarea, Boolean) -> Unit,
    private val onEditClick: (Tarea) -> Unit,
    private val onDeleteClick: (Tarea) -> Unit
) : ListAdapter<Tarea, TaskAdapter.TaskViewHolder>(TareaDiffCallback()) {

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): TaskViewHolder {
        val view = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_task, parent, false)
        return TaskViewHolder(view)
    }

    override fun onBindViewHolder(holder: TaskViewHolder, position: Int) {
        val tarea = getItem(position)
        holder.bind(tarea, onCheckedChange, onEditClick, onDeleteClick)
    }

    /**
     * ViewHolder clase interna para vincular y renderizar componentes visuales de cada tarea.
     */
    class TaskViewHolder(itemView: View) : RecyclerView.ViewHolder(itemView) {
        private val cbCompletada = itemView.findViewById<CheckBox>(R.id.cbCompletada)
        private val tvTitulo = itemView.findViewById<TextView>(R.id.tvTitulo)
        private val tvDescripcion = itemView.findViewById<TextView>(R.id.tvDescripcion)
        private val btnEditar = itemView.findViewById<ImageButton>(R.id.btnEditar)
        private val btnEliminar = itemView.findViewById<ImageButton>(R.id.btnEliminar)

        fun bind(
            tarea: Tarea,
            onCheckedChange: (Tarea, Boolean) -> Unit,
            onEditClick: (Tarea) -> Unit,
            onDeleteClick: (Tarea) -> Unit
        ) {
            tvTitulo.text = tarea.titulo
            tvDescripcion.text = tarea.descripcion

            // Resetear listener antes de asignar estado de Checkbox para evitar bucles infinitos durante reciclaje de vistas
            cbCompletada.setOnCheckedChangeListener(null)
            cbCompletada.isChecked = tarea.completada

            // Estilos visuales condicionales según el estado de la tarea (Tachado y color atenuado si está completada)
            if (tarea.completada) {
                tvTitulo.paintFlags = tvTitulo.paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
                tvTitulo.setTextColor(ContextCompat.getColor(itemView.context, android.R.color.darker_gray))
                tvDescripcion.setTextColor(ContextCompat.getColor(itemView.context, android.R.color.darker_gray))
            } else {
                tvTitulo.paintFlags = tvTitulo.paintFlags and Paint.STRIKE_THRU_TEXT_FLAG.inv()
                tvTitulo.setTextColor(ContextCompat.getColor(itemView.context, android.R.color.black))
                tvDescripcion.setTextColor(ContextCompat.getColor(itemView.context, android.R.color.holo_dark_gray))
            }

            // Registrar nuevo listener con el callback
            cbCompletada.setOnCheckedChangeListener { _, isChecked ->
                onCheckedChange(tarea, isChecked)
            }

            btnEditar.setOnClickListener {
                onEditClick(tarea)
            }

            btnEliminar.setOnClickListener {
                onDeleteClick(tarea)
            }
        }
    }

    /**
     * TareaDiffCallback calcula inteligentemente la adición, eliminación y actualización de ítems individuales.
     */
    class TareaDiffCallback : DiffUtil.ItemCallback<Tarea>() {
        override fun areItemsTheSame(oldItem: Tarea, newItem: Tarea): Boolean {
            return oldItem.id == newItem.id
        }

        override fun areContentsTheSame(oldItem: Tarea, newItem: Tarea): Boolean {
            return oldItem == newItem
        }
    }
}`
  },
  activityLoginXml: {
    name: "activity_login.xml",
    path: "res/layout/activity_login.xml",
    language: "xml",
    description: "Diseño XML de la vista de Login con inputs limpios TextInputLayout, campo de email, password y logotipo principal.",
    keyConcepts: ["LinearLayout", "EditText inputs", "Material colors", "gravity=center layout"],
    content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:gravity="center"
    android:padding="24dp"
    android:background="#FAFAFA">

    <!-- Logotipo / Título de sesión -->
    <TextView
        android:id="@+id/tvLogoTitle"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="TaskFlow"
        android:textSize="32sp"
        android:textStyle="bold"
        android:textColor="#3F51B5"
        android:layout_marginBottom="8dp" />

    <TextView
        android:id="@+id/tvSubtitle"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="Gestión de tareas asíncrona con MVVM"
        android:textSize="14sp"
        android:textColor="#757575"
        android:layout_marginBottom="32dp" />

    <!-- Campo Email -->
    <EditText
        android:id="@+id/etEmail"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:hint="Correo Electrónico"
        android:inputType="textEmailAddress"
        android:background="@android:drawable/editbox_background_normal"
        android:padding="16dp"
        android:layout_marginBottom="16dp"
        android:textColorHint="#9E9E9E"/>

    <!-- Campo Contraseña -->
    <EditText
        android:id="@+id/etPassword"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:hint="Contraseña"
        android:inputType="textPassword"
        android:background="@android:drawable/editbox_background_normal"
        android:padding="16dp"
        android:layout_marginBottom="24dp"
        android:textColorHint="#9E9E9E"/>

    <!-- Botón de Login -->
    <Button
        android:id="@+id/btnLogin"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:text="Iniciar Sesión"
        android:textColor="#FFFFFF"
        android:backgroundTint="#3F51B5"
        android:padding="14sp"
        android:textStyle="bold"
        android:layout_marginBottom="16dp"/>

    <!-- Tip o Recordatorio -->
    <TextView
        android:id="@+id/tvTip"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="Tip: admin@taskflow.com / admin123"
        android:textSize="11sp"
        android:textStyle="italic"
        android:textColor="#BDBDBD" />

</LinearLayout>`
  },
  activityMainXml: {
    name: "activity_main.xml",
    path: "res/layout/activity_main.xml",
    language: "xml",
    description: "Diseño XML de la MainActivity del teléfono. Agrupa la cabecera con botón de sincronización, formulario de adición y el RecyclerView.",
    keyConcepts: ["LinearLayout vertical", "RelativeLayout Toolbar header", "ImageButton Sync binding", "RecyclerView list_weight"],
    content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:background="#EFEEEE">

    <!-- Cabecera de la aplicación -->
    <RelativeLayout
        android:layout_width="match_parent"
        android:layout_height="72dp"
        android:background="#3F51B5"
        android:paddingHorizontal="16dp">

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_centerVertical="true"
            android:text="TaskFlow: Mis Tareas"
            android:textColor="#FFFFFF"
            android:textSize="20sp"
            android:textStyle="bold" />

        <ImageButton
            android:id="@+id/btnSincronizar"
            android:layout_width="48dp"
            android:layout_height="48dp"
            android:layout_toStartOf="@id/btnLogout"
            android:layout_centerVertical="true"
            android:background="?android:attr/selectableItemBackgroundBorderless"
            android:src="@android:drawable/stat_notify_sync"
            android:contentDescription="Sincronizar Tareas de API"
            android:tint="#FFFFFF"
            android:layout_marginEnd="8dp" />

        <ImageButton
            android:id="@+id/btnLogout"
            android:layout_width="48dp"
            android:layout_height="48dp"
            android:layout_alignParentEnd="true"
            android:layout_centerVertical="true"
            android:background="?android:attr/selectableItemBackgroundBorderless"
            android:src="@android:drawable/ic_lock_power_off"
            android:contentDescription="Cerrar sesión"
            android:tint="#FFFFFF" />
    </RelativeLayout>

    <!-- Panel de creación de Tarea -->
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical"
        android:padding="16dp"
        android:background="#FFFFFF"
        android:elevation="4dp"
        android:layout_marginBottom="12dp">

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="NUEVA TAREA"
            android:textSize="12sp"
            android:textStyle="bold"
            android:textColor="#3F51B5"
            android:layout_marginBottom="8dp"/>

        <EditText
            android:id="@+id/etTitulo"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:hint="Título de la tarea"
            android:inputType="textCapSentences"
            android:background="@android:drawable/editbox_background_normal"
            android:padding="12dp"
            android:layout_marginBottom="10dp"
            android:textColorHint="#9E9E9E"
            android:textSize="15sp"/>

        <EditText
            android:id="@+id/etDescripcion"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:hint="Descripción detallada de la tarea"
            android:inputType="textMultiLine"
            android:minLines="2"
            android:background="@android:drawable/editbox_background_normal"
            android:padding="12dp"
            android:layout_marginBottom="16dp"
            android:textColorHint="#9E9E9E"
            android:textSize="14sp"/>

        <Button
            android:id="@+id/btnAgregar"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:text="+ AGREGAR TAREA"
            android:backgroundTint="#4CAF50"
            android:textColor="#FFFFFF"
            android:textStyle="bold"
            android:padding="12dp"/>
    </LinearLayout>

    <!-- Listado de tareas (RecyclerView) -->
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="PENDIENTES Y COMPLETADAS"
        android:textSize="11sp"
        android:textStyle="bold"
        android:textColor="#757575"
        android:layout_marginLeft="16dp"
        android:layout_marginBottom="6dp"/>

    <androidx.recyclerview.widget.RecyclerView
        android:id="@+id/rvTareas"
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:layout_weight="1"
        android:paddingHorizontal="12dp"
        android:scrollbars="vertical"/>

</LinearLayout>`
  },
  itemTaskXml: {
    name: "item_task.xml",
    path: "res/layout/item_task.xml",
    language: "xml",
    description: "Diseño XML de una fila individual del RecyclerView. Incluye Checkbox, títulos apilados, botón de edición manual y botón de borrado.",
    keyConcepts: ["LinearLayout horizontal", "CheckBox container", "ImageButton edit/delete", "dialog_holo_light_frame"],
    content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:orientation="horizontal"
    android:padding="14sp"
    android:layout_marginVertical="6dp"
    android:background="@android:drawable/dialog_holo_light_frame"
    android:elevation="2dp"
    android:gravity="center_vertical">

    <!-- Indicador de completado (Checkbox) -->
    <CheckBox
        android:id="@+id/cbCompletada"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginRight="12dp"
        android:buttonTint="#3F51B5"/>

    <!-- Título y descripción apilados -->
    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:orientation="vertical"
        android:layout_weight="1">

        <TextView
            android:id="@+id/tvTitulo"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="Título de la tarea"
            android:textSize="16sp"
            android:textStyle="bold"
            android:textColor="#212121" />

        <TextView
            android:id="@+id/tvDescripcion"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="Descripción detallada de la tarea a realizar"
            android:textSize="13sp"
            android:textColor="#727272"
            android:layout_marginTop="2dp" />
    </LinearLayout>

    <!-- Botón editar -->
    <ImageButton
        android:id="@+id/btnEditar"
        android:layout_width="40dp"
        android:layout_height="40dp"
        android:background="?android:attr/selectableItemBackgroundBorderless"
        android:src="@android:drawable/ic_menu_edit"
        android:contentDescription="Editar tarea"
        android:tint="#3F51B5"
        android:layout_marginRight="4dp" />

    <!-- Botón eliminar -->
    <ImageButton
        android:id="@+id/btnEliminar"
        android:layout_width="40dp"
        android:layout_height="40dp"
        android:background="?android:attr/selectableItemBackgroundBorderless"
        android:src="@android:drawable/ic_menu_delete"
        android:contentDescription="Eliminar tarea"
        android:tint="#F44336" />

</LinearLayout>`
  },
  buildGradle: {
    name: "build.gradle.kts (App)",
    path: "app/build.gradle.kts",
    language: "groovy",
    description: "Script de construcción Gradle que define dependencias de Room, Lifecycles, DataStore, Retrofit y su converter Gson.",
    keyConcepts: ["minSdk = 29 (Android 10+)", "Room Runtime + Compiler", "Retrofit + Gson Converter dependencies"],
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("kotlin-kapt") // Procesador de anotaciones para Room
}

android {
    namespace = "com.example.taskflow"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.example.taskflow"
        minSdk = 29 // Compatible con Android 10+
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // AndroidX Core y UI Básica
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("com.google.android.material:material:1.11.0")
    implementation("androidx.constraintlayout:constraintlayout:2.1.4")

    // Kotlin Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.7.3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3")

    // Lifecycle (ViewModel, LiveData, lifecycleScope)
    val lifecycleVersion = "2.7.0"
    implementation("androidx.lifecycle:lifecycle-viewmodel-ktx:$lifecycleVersion")
    implementation("androidx.lifecycle:lifecycle-livedata-ktx:$lifecycleVersion")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:$lifecycleVersion")
    implementation("androidx.activity:activity-ktx:1.8.2")

    // Room Database
    val roomVersion = "2.6.1"
    implementation("androidx.room:room-runtime:$roomVersion")
    implementation("androidx.room:room-ktx:$roomVersion") // Soporte para Coroutines y Flow
    kapt("androidx.room:room-compiler:$roomVersion") // Compilador de anotaciones

    // Retrofit para Integración Web API
    val retrofitVersion = "2.9.0"
    implementation("com.squareup.retrofit2:retrofit:$retrofitVersion")
    implementation("com.squareup.retrofit2:converter-gson:$retrofitVersion")

    // DataStore Preferences (Para JWT falso y sesión)
    implementation("androidx.datastore:datastore-preferences:1.0.0")

    // Unit Testing
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.1.5")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.1")
}`
  },
  settingsGradle: {
    name: "settings.gradle.kts",
    path: "settings.gradle.kts",
    language: "groovy",
    description: "Configuración global de repositorios y registro del módulo ':app'.",
    keyConcepts: ["google() maven", "include(':app')", "FAIL_ON_PROJECT_REPOS"],
    content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "TaskFlow"
include(":app")`
  },
  androidManifest: {
    name: "AndroidManifest.xml",
    path: "app/src/main/AndroidManifest.xml",
    language: "xml",
    description: "Manifiesto de Android que registra las actividades, y añade los permisos de INTERNET necesarios para Retrofit.",
    keyConcepts: ["<uses-permission android:name=\"android.permission.INTERNET\" />", "<application>", "<activity>"],
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.example.taskflow">

    <!-- Permiso de Internet requerido para llamadas API de Retrofit -->
    <uses-permission android:name="android.permission.INTERNET" />

    <application
        android:allowBackup="true"
        android:icon="@android:mipmap/sym_def_app_icon"
        android:label="TaskFlow"
        android:roundIcon="@android:mipmap/sym_def_app_icon"
        android:supportsRtl="true"
        android:theme="@style/Theme.AppCompat.Light.NoActionBar">

        <!-- MainActivity protegida -->
        <activity
            android:name=".ui.MainActivity"
            android:exported="true" />

        <!-- LoginActivity (Apertura por defecto al iniciar la app) -->
        <activity
            android:name=".ui.LoginActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

    </application>

</manifest>`
  },
  instructionsMd: {
    name: "INSTRUCTIONS.md",
    path: "INSTRUCTIONS.md",
    language: "markdown",
    description: "Manual detallado en español para compilar y ejecutar todo el proyecto físico en Android Studio.",
    keyConcepts: ["JDK 17", "Gradle Sync", "Room KAPT compiler", "AVD Emuladores"],
    content: `# Guía de Compilación y Ejecución de TaskFlow en Android Studio

Esta carpeta contiene el código fuente completo de **TaskFlow**, una aplicación de Android estructurada en **Kotlin** siguiendo las mejores prácticas recomendadas por Google.

## 🛠️ Requisitos Previos

Antes de cargar el proyecto, asegúrate de tener instalado:
1. **Android Studio** (Versión *Hedgehog* 2023.1.1 o superior).
2. **JDK 17** (Android Studio ya incluye su propio JDK compatible).
3. Conexión a Internet (para descargar las dependencias y validar dependencias Kapt de Room).

## 🚀 Pasos para Importar y Correr el Proyecto

### 1. Copiar el Código
Puedes copiar la carpeta \`android\` de este proyecto a tu directorio local en tu computadora.

### 2. Importar en Android Studio
1. Abre Android Studio.
2. En la pantalla de bienvenida, haz clic en **Open**.
3. Navega y selecciona la carpeta \`android\` que contiene este proyecto.
4. Confirma y haz clic en **OK**.
5. Espera a que termine el **Gradle Sync** (esto descargará las librerías necesarias del repositorio central).

### 3. Crear un Emulador o Conectar un Teléfono
*   **Virtual (AVD):** Ve a *Tools > Device Manager* e inicia un dispositivo virtual (API 29 o superior, Android 10+).
*   **Físico:** Conecta tu teléfono Android vía USB con el modo de **Depuración por USB** activo.

### 4. Ejecutar
Presiona el botón verde con forma de triángulo (**Run 'app'**) o presiona \`Shift + F10\` para compilar la app.`
  }
};
