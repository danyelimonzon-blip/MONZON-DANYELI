package com.example.taskflow.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

/**
 * Base de datos principal de Room de la aplicación TaskFlow.
 * Declara las entidades y provee el DAO respectivo para acceso a datos.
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
}
