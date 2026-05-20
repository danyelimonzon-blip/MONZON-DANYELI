package com.example.taskflow.data.local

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
}
