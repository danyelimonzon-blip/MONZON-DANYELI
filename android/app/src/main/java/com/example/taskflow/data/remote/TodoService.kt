package com.example.taskflow.data.remote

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
}
