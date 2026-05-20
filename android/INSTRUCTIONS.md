# Guía de Compilación y Ejecución de TaskFlow en Android Studio

Esta carpera contiene el código fuente completo de **TaskFlow**, una aplicación de Android estructurada en **Kotlin** siguiendo las mejores prácticas recomendadas por Google.

---

## 🛠️ Requisitos Previos

Antes de cargar el proyecto, asegúrate de tener instalado:
1. **Android Studio** (Versión *Hedgehog* 2023.1.1 o superior recomendada).
2. **JDK 17** (Android Studio ya incluye su propio JDK compatible).
3. Conexión a Internet (para descargar las dependencias Gradle de Room, DataStore y Lifecycle).

---

## 🚀 Pasos para Importar y Correr el Proyecto

### 1. Descargar o Copiar el Código
Puedes copiar la carpeta `android` de este proyecto a tu directorio local de proyectos o descargar la estructura completa.

### 2. Importar el Proyecto en Android Studio
1. Abre Android Studio.
2. En la pantalla de bienvenida, haz clic en **Open** (o ve a *File > Open* si ya tienes un proyecto abierto).
3. Navega hasta la carpeta `android` que creaste en tu disco local.
4. Selecciona esa carpeta y haz clic en **OK**.
5. Espera a que Android Studio descargue las librerías necesarias e inicialice el proyecto mediante **Gradle Sync** (esto puede tomar un par de minutos la primera vez).

### 3. Crear una Base de datos Room
Room utiliza procesamiento de anotaciones con **KAPT**. Al presionar **Sync**, se generará automáticamente el código para `AppDatabase_Impl` y `TareaDao_Impl`.

### 4. Configurar un Emulador o Conectar un Teléfono Físico
*   **Emulador virtual (AVD):** Ve a *Tools > Device Manager* e inicia un dispositivo virtual con Android 7.0 (API 24) o superior.
*   **Dispositivo Físico:** Conecta tu teléfono Android mediante un cable USB, con el modo de **Depuración por USB** (USB Debugging) activado en las *Opciones de Desarrollador*.

### 5. Compilar y Ejecutar
Haz clic en el botón verde con forma de triángulo (**Run 'app'**) en la barra de herramientas superior, o presiona `Shift + F10`.

---

## 🎯 Credenciales de Acceso para el Login Simulado
Dado que la aplicación simula un flujo seguro de inicio de sesión persistente con **DataStore**:
*   **Usuario (Email):** `admin@taskflow.com`
*   **Contraseña:** `admin123`

---

## 📦 Estructura de la Arquitectura Implementada (MVVM)

El proyecto está modularizado de la siguiente manera dentro de `app/src/main/java/com/example/taskflow/`:

*   **`data/local/`** -> La capa de base de datos local con Room.
    *   `TaskEntity.kt`: Entidad de tabla con Room (`Tarea`).
    *   `TaskDao.kt`: Métodos asíncronos (`TareaDao`) con firmas `suspend` y `Flow`.
    *   `AppDatabase.kt`: Singleton thread-safe para conexión.
*   **`data/repository/`** -> Aislamiento de datos.
    *   `TaskRepository.kt`: Abstracción del DAO para proveer portabilidad al ViewModel.
*   **`data/datastore/`** -> Persistencia ligera.
    *   `DataStoreManager.kt`: Almacena el login por JWT usando Preferences asíncronos.
*   **`viewmodel/`** -> Lógica de negocio.
    *   `TaskViewModel.kt`: Administra corrutinas (`viewModelScope`) y expone `StateFlow` observables.
*   **`ui/`** -> Vistas de la aplicación.
    *   `LoginActivity.kt`: Pantalla de login, guarda JWT y redirige.
    *   `MainActivity.kt`: Panel de tareas, verifica sesión inicial y maneja eventos.
    *   `TaskAdapter.kt`: Adaptador del RecyclerView con cálculo diferencial `DiffUtil`.
*   **`res/layout/`** -> Interfaces de usuario XML con Material Design.
