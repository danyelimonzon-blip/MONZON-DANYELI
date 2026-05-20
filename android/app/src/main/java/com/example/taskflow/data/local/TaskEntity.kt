package com.example.taskflow.data.local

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
)
