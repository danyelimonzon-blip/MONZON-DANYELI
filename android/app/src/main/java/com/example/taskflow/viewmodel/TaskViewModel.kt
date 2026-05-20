package com.example.taskflow.viewmodel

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
                _errorStatus.value = "Error al guardar tarea: ${e.message}"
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
                _errorStatus.value = "Error al actualizar tarea: ${e.message}"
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
                _toastNotification.value = "API sincronizada: ${tareasRecibidas.size} tareas importadas desde JSONPlaceholder"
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
}
