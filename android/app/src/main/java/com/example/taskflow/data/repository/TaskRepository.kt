package com.example.taskflow.data.repository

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
     * y los consolida en el almacenamiento persistente local de Room Database.
     */
    suspend fun sincronizarDeServidor(): List<Tarea> {
        val todosDeApi = RetrofitClient.servicio.obtenerTareasDeApi(5)
        val tareasInsertadas = ArrayList<Tarea>()
        for (dto in todosDeApi) {
            val nuevaTarea = Tarea(
                titulo = "[API] ${dto.title}",
                descripcion = "Importada desde jsonplaceholder.typicode.com (Item ID: ${dto.id})",
                completada = dto.completed
            )
            tareaDao.insertar(nuevaTarea)
            tareasInsertadas.add(nuevaTarea)
        }
        return tareasInsertadas
    }
}
