package com.example.taskflow.ui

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
}
