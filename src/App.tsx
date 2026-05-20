import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Smartphone, Lock, Database, Code, FileText, CheckSquare, Trash2, LogOut, Plus,
  Search, Copy, Check, Folder, FolderOpen, FileCode, ArrowRight, BookOpen, Cpu,
  Layers, Wifi, Battery, Terminal, AlertCircle, Info, ChevronRight, Github,
  Pencil, RefreshCw
} from 'lucide-react';
import { KOTLIN_CODES, CodeFile } from './kotlinCodes';

interface Task {
  id: number;
  titulo: string;
  descripcion: string;
  completada: boolean;
}

interface ActionStep {
  step: number;
  title: string;
  source: string;
  description: string;
  codeSnippet: string;
}

export default function App() {
  // State variables for general app layout
  const [activeTab, setActiveTab] = useState<'simulator' | 'code' | 'flow' | 'guide'>('simulator');
  const [selectedFileKey, setSelectedFileKey] = useState<string>('taskViewModel');
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  // Simulated Android device states
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('taskflow_jwt') !== null;
  });
  const [emailInput, setEmailInput] = useState('admin@taskflow.com');
  const [passwordInput, setPasswordInput] = useState('admin123');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Simulated Room Database state
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('taskflow_tasks');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return [
      {
        id: 1,
        titulo: "Crear Base de Datos Room",
        descripcion: "Instanciar AppDatabase con el singleton thread-safe y registrar la entidad Tarea.",
        completada: true
      },
      {
        id: 2,
        titulo: "Crear Arquitectura MVVM",
        descripcion: "Desarrollar el Repositorio y conectar el TaskViewModel con StateFlow para emitir flujos de datos.",
        completada: false
      },
      {
        id: 3,
        titulo: "Simular autenticación JWT",
        descripcion: "Guardar un token cifrado en DataStore de manera persistente.",
        completada: false
      }
    ];
  });

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');

  // Sincronización Web y Edición Real con Toasts
  const [isLoadingApi, setIsLoadingApi] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTitleInput, setEditTitleInput] = useState('');
  const [editDescInput, setEditDescInput] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const startEditing = (task: Task) => {
    setEditingTask(task);
    setEditTitleInput(task.titulo);
    setEditDescInput(task.descripcion);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitleInput.trim()) {
      showToast("Error: El título no puede estar vacío");
      return;
    }
    setTasks(prev => prev.map(t => t.id === editingTask!.id ? { ...t, titulo: editTitleInput.trim(), descripcion: editDescInput.trim() } : t));
    setEditingTask(null);
    showToast("¡Tarea modificada exitosamente!");

    triggerTraceFlow([
      {
        step: 1,
        title: "Confirmar Cambios en Diálogo",
        source: "MainActivity.kt (Líneas 148-154)",
        description: "El usuario presiona 'Guardar' en el diálogo flotante. MainActivity recolecta las entradas modificadas e invoca 'editarTarea()' en el ViewModel.",
        codeSnippet: `builder.setPositiveButton("Guardar") { dialog, _ ->
    val nuevoTitulo = etEditTitulo.text.toString().trim()
    val nuevaDescripcion = etEditDescripcion.text.toString().trim()
    taskViewModel.editarTarea(tarea, nuevoTitulo, nuevaDescripcion)
}`
      },
      {
        step: 2,
        title: "Validación de campos en ViewModel",
        source: "TaskViewModel.kt (Líneas 55-63)",
        description: "El ViewModel valida que el título editado no se envíe vacío. De estar correcto, lanza una corrutina para actualizar la entidad clonada.",
        codeSnippet: `fun editarTarea(tarea: Tarea, nuevoTitulo: String, nuevaDescripcion: String) {
    if (nuevoTitulo.isBlank()) {
        _errorStatus.value = "El título de la tarea editada no puede estar vacío"
        return
    }
    viewModelScope.launch {
        val tareaActualizada = tarea.copy(titulo = nuevoTitulo, descripcion = nuevaDescripcion)
        repository.insertar(tareaActualizada)
    }
}`
      },
      {
        step: 3,
        title: "Actualizar base de datos de Room",
        source: "TaskDao.kt (Línea 26)",
        description: "Room re-evalúa el ID mediante estrategia REPLACE en SQLite. Actualiza la tupla modificando título y descripción, notificando inmediatamente al Flow activo.",
        codeSnippet: `@Insert(onConflict = OnConflictStrategy.REPLACE)
suspend fun insertar(tarea: Tarea)`
      }
    ]);
  };

  const syncFromApi = async () => {
    setIsLoadingApi(true);
    showToast("Conectando con API remota...");
    try {
      const res = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5');
      if (res.ok) {
        const data = await res.json();
        const apiTasks = data.map((item: any) => ({
          id: Date.now() + item.id,
          titulo: `[API] ${item.title.charAt(0).toUpperCase() + item.title.slice(1)}`,
          descripcion: `Importada desde jsonplaceholder.typicode.com (ID: ${item.id})`,
          completada: item.completed
        }));
        setTasks(prev => [...apiTasks, ...prev]);
        showToast("✓ Sincronización exitosa: 5 tareas cargadas");

        triggerTraceFlow([
          {
            step: 1,
            title: "MainActivity solicita sincronización",
            source: "MainActivity.kt (Líneas 104-106)",
            description: "El usuario presiona el botón Sincronizar en el toolbar. MainActivity invoca asíncronamente el método 'sincronizarConApi()' del ViewModel.",
            codeSnippet: `btnSincronizar.setOnClickListener {
    taskViewModel.sincronizarConApi()
}`
          },
          {
            step: 2,
            title: "Consumidor API en ViewModel",
            source: "TaskViewModel.kt (Líneas 114-128)",
            description: "El ViewModel activa el estado de carga (Loading LiveData) e inicia una corrutina para hacer la llamada asíncrona al repositorio.",
            codeSnippet: `fun sincronizarConApi() {
    _syncInProgress.value = true
    viewModelScope.launch {
        try {
            val tareasRecibidas = repository.sincronizarDeServidor()
            _toastNotification.value = "API sincronizada: \${tareasRecibidas.size} tareas..."
        } catch(e: Exception) { ... }
    }
}`
          },
          {
            step: 3,
            title: "Llamada HTTP con Retrofit",
            source: "TaskRepository.kt (Líneas 24-40)",
            description: "El repositorio realiza la petición HTTP con el backend de Retrofit utilizando 'RetrofitClient.servicio.obtenerTareasDeApi(5)'.",
            codeSnippet: `suspend fun sincronizarDeServidor(): List<Tarea> {
    val todosDeApi = RetrofitClient.servicio.obtenerTareasDeApi(5)
    ...
}`
          },
          {
            step: 4,
            title: "Retrofit compila y mapea JSON",
            source: "TodoService.kt (Líneas 15-23)",
            description: "La interfaz descrita por Retrofit compila la solicitud HTTP GET. Al recibir la respuesta JSON, la mapea automáticamente a una lista de objetos 'TodoDto'.",
            codeSnippet: `@GET("todos")
suspend fun obtenerTareasDeApi(
    @Query("_limit") limit: Int = 5
): List<TodoDto>`
          },
          {
            step: 5,
            title: "Consolidar en SQLite de Room",
            source: "TaskRepository.kt (Líneas 30-38)",
            description: "La lista de objetos 'TodoDto' devuelto es convertida a entidades 'Tarea' persistidas e insertadas una por una en Room DB mediante 'tareaDao.insertar(tarea)'.",
            codeSnippet: `for (dto in todosDeApi) {
    val nuevaTarea = Tarea(
        titulo = "[API] \${dto.title}",
        descripcion = "Importada desde...",
        completada = dto.completed
    )
    tareaDao.insertar(nuevaTarea)
}`
          }
        ]);
      } else {
        showToast("Error al conectar de API");
      }
    } catch (e) {
      showToast("Error de conexión remota");
    } finally {
      setIsLoadingApi(false);
    }
  };

  // MVVM Reactive Trace Logs State
  const [traceSteps, setTraceSteps] = useState<ActionStep[]>([]);
  const [activeTraceStep, setActiveTraceStep] = useState<number>(-1);
  const traceTimerRef = useRef<any>(null);

  // Sync tasks state to localstorage
  useEffect(() => {
    localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
  }, [tasks]);

  // Handle Copy file
  const handleCopyCode = (content: string) => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Trigger login simulation
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!emailInput.trim() || !passwordInput.trim()) {
      setLoginError("Por favor complete todos los campos.");
      return;
    }

    setIsLoggingIn(true);
    
    // Simulate web delay
    setTimeout(() => {
      if (emailInput.trim() === "admin@taskflow.com" && passwordInput.trim() === "admin123") {
        const fakeToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhZG1pbkB0YXNrZmxvdy5jb20iLCJuYW1lIjoiVXN1YXJpbyBBZG1pbiIsImlhdCI6MTUxNjIzOTAyMn0.7gVl_Z6z5Aep73DkUvN3-6m2W3LgHh9A0d7ZJszXgIs";
        localStorage.setItem('taskflow_jwt', fakeToken);
        setIsAuthenticated(true);
        setLoginError(null);
        
        // Trigger trace for DataStore JWT Authentication Saving
        triggerTraceFlow([
          {
            step: 1,
            title: "Evento del Click de Ingreso",
            source: "LoginActivity.kt (Líneas 33-36)",
            description: "El usuario presiona 'Iniciar Sesión'. LoginActivity lee las entradas de texto del email y password y ejecuta una validación rápida.",
            codeSnippet: `btnLogin.setOnClickListener {
    val email = etEmail.text.toString().trim()
    val password = etPassword.text.toString().trim()
    if (email == "admin@taskflow.com" && password == "admin123") { ... }
}`
          },
          {
            step: 2,
            title: "Persistir Token en DataStore",
            source: "DataStoreManager.kt (Línea 34)",
            description: "Se invoca a `dataStoreManager.guardarToken(token)` en una corrutina utilizando `lifecycleScope.launch` para no bloquear el hilo de interfaz.",
            codeSnippet: `lifecycleScope.launch {
    dataStoreManager.guardarToken(fakeJwt)
    // Redirección asíncrona hacia MainActivity
}`
          },
          {
            step: 3,
            title: "Actualizar Estado Preferencias",
            source: "DataStoreManager.kt (Línea 23)",
            description: "La API Jetpack DataStore escribe asíncronamente el par clave-valor en el almacenamiento de preferencias en disco.",
            codeSnippet: `suspend fun guardarToken(token: String) {
    context.dataStore.edit { preferences ->
        preferences[JWT_TOKEN_KEY] = token
    }
}`
          },
          {
            step: 4,
            title: "Controlador Emite Sesión Activa",
            source: "MainActivity.kt (Líneas 38-46)",
            description: "MainActivity observa reactivamente el flujo `tokenFlow`. Al detectar que el valor mutó de null al JWT real, decide renderizar el listado en lugar de remitir a Login.",
            codeSnippet: `lifecycleScope.launch {
    dataStoreManager.tokenFlow.collect { token ->
        if (token == null) {
            val intent = Intent(this@MainActivity, LoginActivity::class.java)
            startActivity(intent)
            finish()
        }
    }
}`
          }
        ]);

      } else {
        setLoginError("Credenciales inválidas. Comprueba el tip de correo y contraseña.");
      }
      setIsLoggingIn(false);
    }, 800);
  };

  // Trigger logout simulation
  const handleLogout = () => {
    localStorage.removeItem('taskflow_jwt');
    setIsAuthenticated(false);
    setEmailInput('admin@taskflow.com');
    setPasswordInput('admin123');
    
    // Trigger logout trace
    triggerTraceFlow([
      {
        step: 1,
        title: "Cierre de Sesión Solicitada",
        source: "MainActivity.kt (Líneas 94-101)",
        description: "El usuario pulsa el ImageButton de apagado. MainActivity inicia una corrutina e invoca la remoción del token.",
        codeSnippet: `btnLogout.setOnClickListener {
    lifecycleScope.launch {
        dataStoreManager.borrarToken()
    }
}`
      },
      {
        step: 2,
        title: "Remoción en DataStore",
        source: "DataStoreManager.kt (Línea 43)",
        description: "DataStore Manager actualiza el almacenamiento borrando la clave JWT_TOKEN_KEY utilizando Preferences.",
        codeSnippet: `suspend fun borrarToken() {
    context.dataStore.edit { preferences ->
        preferences.remove(JWT_TOKEN_KEY)
    }
}`
      },
      {
        step: 3,
        title: "Redirección Automática",
        source: "MainActivity.kt (Línea 40)",
        description: "El flujo de recolección reactivo `tokenFlow.collect` recibe un elemento nulo, impidiendo que el usuario permanezca en MainActivity y lanzando LoginActivity de inmediato.",
        codeSnippet: `tokenFlow.collect { token ->
    if (token == null) {
        val intent = Intent(this@MainActivity, LoginActivity::class.java)
        startActivity(intent)
        finish()
    }
}`
      }
    ]);
  };

  // Set up sequential tracing animation
  const triggerTraceFlow = (steps: ActionStep[]) => {
    setTraceSteps(steps);
    setActiveTraceStep(0);
    
    if (traceTimerRef.current) clearInterval(traceTimerRef.current);
    
    let currentStep = 0;
    traceTimerRef.current = setInterval(() => {
      currentStep++;
      if (currentStep < steps.length) {
        setActiveTraceStep(currentStep);
      } else {
        clearInterval(traceTimerRef.current);
      }
    }, 1800); // 1.8 seconds per step to allow comfortable reading
  };

  // Simulated Room DB operations with MVVM Trace
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validación de campos vacíos (Requisito estricto con Toast)
    if (!newTaskTitle.trim()) {
      showToast("Error: El título de la tarea no puede estar vacío");
      return;
    }

    const newTask: Task = {
      id: Date.now(),
      titulo: newTaskTitle.trim(),
      descripcion: newTaskDesc.trim(),
      completada: false
    };

    setTasks(prev => [newTask, ...prev]);
    setNewTaskTitle('');
    setNewTaskDesc('');
    showToast("¡Tarea creada con éxito!");

    // Trigger MVVM Adding task trace
    triggerTraceFlow([
      {
        step: 1,
        title: "MainActivity captura click",
        source: "MainActivity.kt (Líneas 69-85)",
        description: "MainActivity valida que el título y la descripción no estén vacíos, y traspasa el trabajo invocando el método del TaskViewModel.",
        codeSnippet: `btnAgregar.setOnClickListener {
    val titulo = etTitulo.text.toString().trim()
    val descripcion = etDescripcion.text.toString().trim()
    if (titulo.isNotEmpty() && descripcion.isNotEmpty()) {
        taskViewModel.agregarTarea(titulo, descripcion)
    }
}`
      },
      {
        step: 2,
        title: "Lanzamiento Corrutina en ViewModel",
        source: "TaskViewModel.kt (Líneas 29-34)",
        description: "TaskViewModel inicia un hilo asíncrono con `viewModelScope.launch` y delega la inserción física a la capa del Repositorio.",
        codeSnippet: `fun agregarTarea(titulo: String, descripcion: String) {
    viewModelScope.launch {
        val nuevaTarea = Tarea(titulo = titulo, descripcion = descripcion, completada = false)
        repository.insertar(nuevaTarea)
    }
}`
      },
      {
        step: 3,
        title: "Aislamiento de capa en Repositorio",
        source: "TaskRepository.kt (Líneas 18-20)",
        description: "La capa intermedia TaskRepository ejecuta la inserción llamando al Data Access Object correspondiente (TareaDao).",
        codeSnippet: `class TaskRepository(private val tareaDao: TareaDao) {
    suspend fun insertar(tarea: Tarea) {
        tareaDao.insertar(tarea)
    }
}`
      },
      {
        step: 4,
        title: "Escritura SQLite en Room DAO",
        source: "TaskDao.kt (Línea 26)",
        description: "Room traduce la instrucción suspendida a código SQLite nativo nativo y realiza la inserción en la tabla 'tareas' con estrategia REPLACE en caso de colisión.",
        codeSnippet: `@Dao
interface TareaDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertar(tarea: Tarea)
}`
      },
      {
        step: 5,
        title: "Emisión Reactiva en Flow",
        source: "TaskDao.kt (Línea 19) -> MainActivity.kt",
        description: "Room detecta un cambio en SQLite. Al instante, el Flow devuelto por @Query('SELECT * FROM tareas...') emite la lista recién actualizada. El StateFlow en el ViewModel actualiza la MainActivity, la cual se lo suministra al ListAdapter mediante DiffUtil.",
        codeSnippet: `// 1. En DAO: fun obtenerTodas(): Flow<List<Tarea>>
// 2. En MainActivity:
lifecycleScope.launch {
    taskViewModel.todasLasTareas.collectLatest { tareas ->
        taskAdapter.submitList(tareas) // DiffUtil calcula las diferencias y repinta la UI
    }
}`
      }
    ]);
  };

  // Toggle task completed state
  const handleToggleTask = (taskId: number, checked: boolean) => {
    const originalTask = tasks.find(t => t.id === taskId);
    if (!originalTask) return;

    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, completada: checked } : t));
    showToast(checked ? "Tarea marcada como completada" : "Tarea marcada como pendiente");

    // Trace toggle flow
    triggerTraceFlow([
      {
        step: 1,
        title: "Interceptor de Evento en Adapter",
        source: "TaskAdapter.kt (Línea 58-61)",
        description: "El Checkbox del RecyclerView intercepta la marca, invoca con seguridad el callback 'onCheckedChange' inyectado en el binding del ViewHolder.",
        codeSnippet: `cbCompletada.setOnCheckedChangeListener { _, isChecked ->
    onCheckedChange(tarea, isChecked)
}`
      },
      {
        step: 2,
        title: "MainActivity despacha al ViewModel",
        source: "MainActivity.kt (Líneas 53-56)",
        description: "La Vista centraliza el evento de click e instruye al ViewModel a cambiar el estado del ítem asíncronamente.",
        codeSnippet: `val taskAdapter = TaskAdapter(
    onCheckedChange = { tarea, isChecked ->
        taskViewModel.cambiarEstadoTarea(tarea, isChecked)
    }, ...
)`
      },
      {
        step: 3,
        title: "Copia Inmutable en el ViewModel",
        source: "TaskViewModel.kt (Líneas 39-44)",
        description: "Para mantener buenas prácticas, el ViewModel clona la entidad marcando el flag 'completada' en la copia, enviando la nueva inmutabilidad al repositorio.",
        codeSnippet: `fun cambiarEstadoTarea(tarea: Tarea, completada: Boolean) {
    viewModelScope.launch {
        val tareaActualizada = tarea.copy(completada = completada)
        repository.insertar(tareaActualizada)
    }
}`
      },
      {
        step: 4,
        title: "Persistir en Room SQLite",
        source: "TaskDao.kt (Línea 26)",
        description: "Dado que el ID ya existe, la estrategia de conflicto REPLACE sobrescribe la fila SQLite existente. La base de datos asíncrona emite el cambio inmediatamente por el canal Flow.",
        codeSnippet: `@Insert(onConflict = OnConflictStrategy.REPLACE)
suspend fun insertar(tarea: Tarea)`
      }
    ]);
  };

  // Delete task operation
  const handleDeleteTask = (taskId: number) => {
    const originalTask = tasks.find(t => t.id === taskId);
    if (!originalTask) return;

    setTasks(prev => prev.filter(t => t.id !== taskId));
    showToast("Tarea eliminada de la base de datos");

    // Trace delete flow
    triggerTraceFlow([
      {
        step: 1,
        title: "Click de Eliminación en ViewHolder",
        source: "TaskAdapter.kt (Líneas 63-65)",
        description: "El ImageButton de papelera ejecuta el listener, llamando a la función de orden superior onDeleteClick suministrada a la fila.",
        codeSnippet: `btnEliminar.setOnClickListener {
    onDeleteClick(tarea)
}`
      },
      {
        step: 2,
        title: "Lanzar corrutina de eliminación",
        source: "TaskViewModel.kt (Líneas 49-53)",
        description: "El ViewModel lanza un Job asíncrono para remover físicamente la tupla de SQLite.",
        codeSnippet: `fun eliminarTarea(tarea: Tarea) {
    viewModelScope.launch {
        repository.eliminar(tarea)
    }
}`
      },
      {
        step: 3,
        title: "DAO elimina de SQLite",
        source: "TaskDao.kt (Líneas 29-30)",
        description: "Se remueve la fila mediante un comando DELETE SQLite en el procesador de datos local de Room.",
        codeSnippet: `@Delete
suspend fun eliminar(tarea: Tarea)`
      }
    ]);
  };

  // Calculate statistics for tasks
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completada).length;
    const pending = total - completed;
    const ratio = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, ratio };
  }, [tasks]);

  // Code Explorer File Structure Structure
  const codeStructure = [
    {
      label: "app (Módulo de la Aplicación)",
      isFolder: true,
      children: [
        {
          label: "src/main/java (Paquete de Código)",
          isFolder: true,
          children: [
            {
              label: "data/local (Almacenamiento Room)",
              isFolder: true,
              children: [
                { label: "TaskEntity.kt", key: "taskEntity", icon: FileCode },
                { label: "TaskDao.kt", key: "taskDao", icon: FileCode },
                { label: "AppDatabase.kt", key: "appDatabase", icon: FileCode },
              ]
            },
            {
              label: "data/remote (Sincronización Web)",
              isFolder: true,
              children: [
                { label: "TodoService.kt", key: "todoService", icon: FileCode },
                { label: "RetrofitClient.kt", key: "retrofitClient", icon: FileCode },
              ]
            },
            {
              label: "data/repository (Patrón Repositorio)",
              isFolder: true,
              children: [
                { label: "TaskRepository.kt", key: "taskRepository", icon: FileCode },
              ]
            },
            {
              label: "data/datastore (Estado JWT)",
              isFolder: true,
              children: [
                { label: "DataStoreManager.kt", key: "dataStoreManager", icon: FileCode },
              ]
            },
            {
              label: "viewmodel (Lógica de Negocio)",
              isFolder: true,
              children: [
                { label: "TaskViewModel.kt", key: "taskViewModel", icon: FileCode },
              ]
            },
            {
              label: "ui (Capas de Presentación)",
              isFolder: true,
              children: [
                { label: "LoginActivity.kt", key: "loginActivity", icon: FileCode },
                { label: "MainActivity.kt", key: "mainActivity", icon: FileCode },
                { label: "TaskAdapter.kt", key: "taskAdapter", icon: FileCode },
              ]
            }
          ]
        },
        {
          label: "src/main/res/layout (Vistas XML)",
          isFolder: true,
          children: [
            { label: "activity_login.xml", key: "activityLoginXml", icon: FileText },
            { label: "activity_main.xml", key: "activityMainXml", icon: FileText },
            { label: "item_task.xml", key: "itemTaskXml", icon: FileText },
          ]
        },
        { label: "AndroidManifest.xml", key: "androidManifest", icon: FileText },
        { label: "build.gradle.kts (App)", key: "buildGradle", icon: Info },
      ]
    },
    { label: "settings.gradle.kts", key: "settingsGradle", icon: Info },
    { label: "INSTRUCTIONS.md", key: "instructionsMd", icon: BookOpen }
  ];

  // Helper hook cleanup
  useEffect(() => {
    return () => {
      if (traceTimerRef.current) clearInterval(traceTimerRef.current);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Header bar */}
      <header className="border-b border-slate-800 bg-slate-950 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600/20 text-indigo-400 rounded-xl border border-indigo-500/30">
            <Cpu className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">TaskFlow Kotlin Simulator</h1>
              <span className="text-[10px] bg-indigo-500/10 text-indigo-400 font-mono py-0.5 px-2 rounded-full border border-indigo-500/20 font-bold">
                ANDROID ARCHITECTURE V2
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Simulador interactivo del patrón MVVM, base de datos local SQLite (Room) y persistencia JWT (DataStore).
            </p>
          </div>
        </div>

        {/* Global tabs for workspace */}
        <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 shrink-0 self-start md:self-auto">
          <button
            onClick={() => setActiveTab('simulator')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'simulator'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/15'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Simulador Android</span>
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'code'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/15'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>Explorador de Código</span>
          </button>
          <button
            onClick={() => setActiveTab('flow')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'flow'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/15'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Trazado Reactivo</span>
            {traceSteps.length > 0 && (
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-ping" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'guide'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/15'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Guía de Estudio</span>
          </button>
        </div>
      </header>

      {/* Main workplace */}
      <div className="flex-1 w-full max-w-[1700px] mx-auto p-6 flex flex-col min-h-0 bg-slate-900">
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
          
          {/* Left / Center Screen layout */}
          <div className="lg:col-span-12 xl:col-span-5 flex flex-col items-center justify-center bg-slate-950/40 border border-slate-800 p-6 rounded-3xl min-h-[500px]">
            <div className="w-full max-w-[360px] relative">
              
              {/* Outer phone shell */}
              <div className="w-[340px] h-[680px] mx-auto bg-slate-950 border-4 border-slate-700/65 rounded-[44px] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8)] relative p-[10px] overflow-hidden flex flex-col select-none ring-12 ring-slate-800">
                
                {/* Hardware notch / Speaker / Camera */}
                <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-5 bg-slate-950 rounded-full z-50 flex items-center justify-center">
                  <div className="w-10 h-0.5 bg-slate-800 rounded-full" />
                  <div className="w-2.5 h-2.5 bg-slate-900 rounded-full ml-3 border border-slate-800/50" />
                </div>

                {/* Status Bar inside the screen */}
                <div className="h-6 w-full px-6 flex items-center justify-between text-[11px] font-semibold text-slate-300 z-40 bg-slate-950 rounded-t-3xl shrink-0 mt-1 select-none">
                  {/* Time */}
                  <span className="font-mono">15:42</span>
                  {/* Status indicators */}
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <span className="text-[9px] bg-slate-800 py-0.5 px-1 rounded uppercase font-bold tracking-wider leading-none text-slate-400">LTE</span>
                    <Wifi className="w-3 h-3" />
                    <Battery className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Android Display Interface frame */}
                <div className="flex-1 bg-slate-50 rounded-[28px] overflow-hidden flex flex-col relative text-slate-900 shadow-inner z-10">
                  <AnimatePresence mode="wait">
                    {!isAuthenticated ? (
                      /* SIMULATED LOGIN SCREEN */
                      <motion.div
                        key="login"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.25 }}
                        className="flex-1 flex flex-col px-6 justify-center bg-slate-50"
                      >
                        {/* Upper Brand visual */}
                        <div className="text-center mb-8">
                          <div className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-md mb-3">
                            <Layers className="w-8 h-8" />
                          </div>
                          <h2 className="text-2xl font-black text-slate-800 tracking-tight">TaskFlow</h2>
                          <p className="text-xs text-slate-500 mt-1 font-semibold">Capa de Seguridad DataStore</p>
                        </div>

                        {/* Login Form */}
                        <form onSubmit={handleLogin} className="space-y-4">
                          <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                              Correo electrónico
                            </label>
                            <input
                              type="email"
                              value={emailInput}
                              onChange={(e) => setEmailInput(e.target.value)}
                              className="w-full bg-white border border-slate-300/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                              placeholder="ejemplo@taskflow.com"
                            />
                          </div>

                          <div>
                            <div className="flex justify-between items-center mb-1">
                              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                Contraseña
                              </label>
                            </div>
                            <input
                              type="password"
                              value={passwordInput}
                              onChange={(e) => setPasswordInput(e.target.value)}
                              className="w-full bg-white border border-slate-300/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                              placeholder="••••••••"
                            />
                          </div>

                          {loginError && (
                            <div className="flex items-start gap-1.5 p-2.5 bg-red-50 border border-red-200 text-red-700 text-[11px] rounded-lg leading-relaxed select-text">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-500" />
                              <span>{loginError}</span>
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={isLoggingIn}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white rounded-xl py-3 text-xs font-bold shadow-md shadow-indigo-600/10 transition-all flex items-center justify-center gap-1.5 select-none"
                          >
                            {isLoggingIn ? (
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>Ingresar con Token</span>
                              </>
                            )}
                          </button>
                        </form>

                        {/* Demo login tips */}
                        <div className="mt-8 border-t border-slate-200/80 pt-4 text-center select-text">
                          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Credenciales Demo</p>
                          <div className="mt-1 bg-slate-100 p-2.5 rounded-xl border border-slate-200 inline-block">
                            <code className="text-xs text-slate-700 font-mono font-bold block">admin@taskflow.com</code>
                            <code className="text-xs text-indigo-600 font-mono font-semibold block mt-0.5">admin123</code>
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      /* SIMULATED MAIN SCREEN CONTROLS */
                      <motion.div
                        key="main"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.25 }}
                        className="flex-1 flex flex-col bg-slate-100 text-slate-800"
                      >
                        {/* Custom Mobile Header */}
                        <div className="bg-indigo-600 text-white px-4 py-3.5 flex items-center justify-between shadow-md shrink-0">
                          <div>
                            <h3 className="text-sm font-black tracking-tight flex items-center gap-1.5">
                              <Layers className="w-4 h-4" />
                              TaskFlow
                            </h3>
                            <p className="text-[10px] text-indigo-200 font-medium leading-none mt-0.5">Room DB v1.1</p>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            {/* Sync button with Rotation animation during active web fetches */}
                            <button
                              onClick={syncFromApi}
                              disabled={isLoadingApi}
                              title="Sincronizar tareas de API remota"
                              className="p-1.5 hover:bg-white/10 active:bg-white/20 rounded-lg text-white/90 hover:text-white transition-colors disabled:opacity-40"
                            >
                              <RefreshCw className={`w-4 h-4 ${isLoadingApi ? 'animate-spin' : ''}`} />
                            </button>
                            {/* Logout button */}
                            <button
                              onClick={handleLogout}
                              title="Cerrar sesión"
                              className="p-1.5 hover:bg-white/10 active:bg-white/20 rounded-lg text-white/90 hover:text-white transition-colors"
                            >
                              <LogOut className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Create task inline box */}
                        <div className="bg-white p-4 border-b border-slate-200 shrink-0">
                          <form onSubmit={handleAddTask} className="space-y-2.5">
                            <div className="flex items-center gap-1.5 text-[10px] font-black tracking-wide text-indigo-600 select-none">
                              <Database className="w-3.5 h-3.5" />
                              <span>INSERCIÓN ACCIÓN (ROOM DB)</span>
                            </div>

                            <input
                              type="text"
                              required
                              value={newTaskTitle}
                              onChange={(e) => setNewTaskTitle(e.target.value)}
                              placeholder="Ej. Crear ViewModel"
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
                            />

                            <input
                              type="text"
                              value={newTaskDesc}
                              onChange={(e) => setNewTaskDesc(e.target.value)}
                              placeholder="Descripción opcional..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
                            />

                            <button
                              type="submit"
                              className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-99 text-white font-bold py-2 rounded-lg text-xs shadow-sm transition-all flex items-center justify-center gap-1"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Agregar Tarea</span>
                            </button>
                          </form>
                        </div>

                        {/* Task counter indicator */}
                        <div className="px-4 py-2 bg-slate-200/60 border-b border-slate-200/80 flex justify-between items-center text-[10px] text-slate-500 font-bold tracking-wider select-none shrink-0">
                          <span>PENDIENTES Y COMPLETADAS</span>
                          <span className="bg-indigo-100 text-indigo-700 py-0.5 px-2 rounded-full border border-indigo-200 font-mono">
                            {stats.completed}/{stats.total}
                          </span>
                        </div>

                        {/* Simulated RecyclerView list items container */}
                        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 relative">
                          {tasks.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                              <Database className="w-8 h-8 text-slate-300 mb-1" />
                              <p className="text-xs font-bold">Base de datos de Room vacía</p>
                              <p className="text-[10px] mt-0.5">Agrega una tarea arriba para guardarla.</p>
                            </div>
                          ) : (
                            tasks.map((task) => (
                              <div
                                key={task.id}
                                className={`bg-white p-3 rounded-xl border flex items-start gap-2.5 shadow-sm transition-all duration-300 ${
                                  task.completada 
                                    ? 'border-emerald-200/80 bg-emerald-50/10' 
                                    : 'border-slate-200'
                                }`}
                              >
                                {/* Checkbox complete toggler */}
                                <input
                                  type="checkbox"
                                  checked={task.completada}
                                  onChange={(e) => handleToggleTask(task.id, e.target.checked)}
                                  className="w-4.5 h-4.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600 mt-0.5"
                                />

                                {/* Texts layout */}
                                <div className="flex-1 min-w-0">
                                  <h4 className={`text-xs font-bold text-slate-800 leading-tight ${task.completada ? 'line-through text-slate-400 font-normal' : ''}`}>
                                    {task.titulo}
                                  </h4>
                                  {task.descripcion && (
                                    <p className={`text-[11px] text-slate-500 leading-normal mt-0.5 ${task.completada ? 'text-slate-400 font-normal' : ''}`}>
                                      {task.descripcion}
                                    </p>
                                  )}
                                </div>

                                {/* Edit button */}
                                <button
                                  onClick={() => startEditing(task)}
                                  className="p-1 hover:bg-slate-100 active:bg-slate-200 rounded text-indigo-600 transition-colors"
                                  title="Editar tarea"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                {/* Delete button */}
                                <button
                                  onClick={() => handleDeleteTask(task.id)}
                                  className="p-1 hover:bg-slate-100 active:bg-slate-200 rounded text-red-500 transition-colors"
                                  title="Eliminar tarea"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Database signature indicator */}
                        <div className="p-2.5 border-t border-slate-200 bg-white flex align-center justify-center text-[10px] font-mono text-slate-400 select-none uppercase font-bold tracking-wider shrink-0 gap-1 select-text">
                          <Terminal className="w-3.5 h-3.5 text-indigo-500 inline-block self-center" />
                          <span>DB: SQLite LOCAL / API: RETROFIT CLOUD</span>
                        </div>

                        {/* Interactive Edit Modal dialog overlay on top of virtual screen */}
                        <AnimatePresence>
                          {editingTask && (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="absolute inset-0 bg-slate-950/65 z-50 flex items-center justify-center p-4 rounded-[28px]"
                            >
                              <motion.div
                                initial={{ scale: 0.95, y: 15 }}
                                animate={{ scale: 1, y: 0 }}
                                exit={{ scale: 0.95, y: 15 }}
                                className="bg-white rounded-2xl p-5 w-full max-w-[270px] shadow-2xl"
                              >
                                <div className="pb-3 border-b border-slate-100">
                                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                                    <Pencil className="w-3.5 h-3.5 text-indigo-600" />
                                    Editar Tarea
                                  </h4>
                                  <p className="text-[10px] text-slate-400 mt-0.5 font-semibold">Modificar en Room SQLite</p>
                                </div>
                                
                                <form onSubmit={handleSaveEdit} className="py-3 space-y-3">
                                  <div>
                                    <label className="block text-[9px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">Título</label>
                                    <input
                                      type="text"
                                      required
                                      value={editTitleInput}
                                      onChange={(e) => setEditTitleInput(e.target.value)}
                                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[9px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">Descripción</label>
                                    <textarea
                                      rows={2}
                                      value={editDescInput}
                                      onChange={(e) => setEditDescInput(e.target.value)}
                                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm resize-none"
                                    />
                                  </div>

                                  <div className="pt-2 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setEditingTask(null)}
                                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-1.5 rounded-lg text-[11px] transition-colors"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="submit"
                                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1.5 rounded-lg text-[11px] shadow-sm transition-colors"
                                    >
                                      Guardar
                                    </button>
                                  </div>
                                </form>
                              </motion.div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Interactive dynamic Toast Alert overlay */}
                        <AnimatePresence>
                          {toastMessage && (
                            <motion.div
                              initial={{ opacity: 0, y: 15 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 15 }}
                              className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-slate-800/95 text-white font-medium text-[9px] py-1.5 px-3.5 rounded-full shadow-lg z-50 text-center pointer-events-none border border-slate-700/50 max-w-[85%]"
                            >
                              {toastMessage}
                            </motion.div>
                          )}
                        </AnimatePresence>

                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Soft home virtual bar */}
                <div className="h-6 w-full flex items-center justify-center bg-slate-950 z-40 shrink-0">
                  <div className="w-28 h-1.5 bg-slate-800 rounded-full" />
                </div>
              </div>
            </div>
          </div>

          {/* Right workspace panels (Tabs content) */}
          <div className="lg:col-span-12 xl:col-span-7 flex flex-col min-h-[500px]">
            
            {/* TAB 1: CODE EXPLORER */}
            {activeTab === 'code' && (
              <div className="flex-1 bg-slate-950 border border-slate-800 rounded-3xl flex flex-col min-h-0 overflow-hidden">
                {/* Panel titles */}
                <div className="border-b border-slate-800 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <Code className="w-5 h-5 text-indigo-400" />
                    <div>
                      <h3 className="text-sm font-bold text-white">Explorador de Archivos Kotlin / XML</h3>
                      <p className="text-xs text-slate-400 leading-none mt-0.5">Navega por la código fuente implementado físicamente.</p>
                    </div>
                  </div>

                  {/* Quick search */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar archivo o clase..."
                      className="bg-slate-900 text-xs border border-slate-800 rounded-xl pl-9 pr-4 py-2 w-full max-w-[200px] text-slate-300 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex-1 flex flex-col sm:flex-row min-h-0">
                  {/* Left file tree menu */}
                  <div className="w-full sm:w-64 border-b sm:border-b-0 sm:border-r border-slate-800 p-4 overflow-y-auto shrink-0 bg-slate-950/40 font-mono text-[11px]">
                    <div className="text-slate-400 uppercase tracking-widest text-[9px] font-black mb-3.5">Estructura del Proyecto</div>
                    
                    {/* Render tree */}
                    <ul className="space-y-1.5">
                      {codeStructure.map((node, idx1) => (
                        <li key={idx1}>
                          {node.isFolder ? (
                            <div>
                              <span className="flex items-center gap-2 py-1 text-slate-300 font-bold select-none">
                                <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                <span>{node.label}</span>
                              </span>
                              
                              {/* Layer 2 */}
                              {node.children && (
                                <ul className="pl-4 border-l border-slate-800/80 ml-1.5 space-y-1.5 mt-1.5">
                                  {node.children.map((subNode, idx2) => (
                                    <li key={idx2}>
                                      {subNode.isFolder ? (
                                        <div>
                                          <span className="flex items-center gap-2 py-0.5 text-slate-400 font-bold select-none">
                                            <Folder className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                            <span>{subNode.label}</span>
                                          </span>
                                          
                                          {/* Layer 3 */}
                                          {subNode.children && (
                                            <ul className="pl-4 border-l border-slate-800/80 ml-1.5 space-y-1.5 mt-1.5">
                                              {subNode.children.map((subSubNode: any, idx3) => (
                                                <li key={idx3}>
                                                  {subSubNode.isFolder ? (
                                                    <div>
                                                      <span className="flex items-center gap-2 py-0.5 text-slate-500 font-bold select-none">
                                                        <Folder className="w-3 h-3 text-amber-400/80 shrink-0" />
                                                        <span>{subSubNode.label}</span>
                                                      </span>
                                                      
                                                      {/* Layer 4 */}
                                                      {subSubNode.children && (
                                                        <ul className="pl-4 ml-1 mt-1 space-y-1">
                                                          {subSubNode.children.map((file: any) => {
                                                            const matchSearch = file.label.toLowerCase().includes(searchQuery.toLowerCase());
                                                            if (searchQuery && !matchSearch) return null;
                                                            return (
                                                              <li key={file.key}>
                                                                <button
                                                                  onClick={() => setSelectedFileKey(file.key)}
                                                                  className={`flex items-center gap-1.5 py-1 px-2.5 rounded-lg w-full text-left font-mono text-[11px] transition-all ${
                                                                    selectedFileKey === file.key
                                                                      ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20'
                                                                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                                                                  }`}
                                                                >
                                                                  <FileCode className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                                                                  <span className="truncate">{file.label}</span>
                                                                </button>
                                                              </li>
                                                            );
                                                          })}
                                                        </ul>
                                                      )}
                                                    </div>
                                                  ) : (
                                                    // File in Layer 3
                                                    (() => {
                                                      const matchSearch = subSubNode.label.toLowerCase().includes(searchQuery.toLowerCase());
                                                      if (searchQuery && !matchSearch) return null;
                                                      return (
                                                        <button
                                                          onClick={() => setSelectedFileKey(subSubNode.key)}
                                                          className={`flex items-center gap-1.5 py-1 px-2.5 rounded-lg w-full text-left transition-all ${
                                                            selectedFileKey === subSubNode.key
                                                              ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20'
                                                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                                                          }`}
                                                        >
                                                          {subSubNode.icon === FileText ? (
                                                            <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                                          ) : (
                                                            <FileCode className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                                          )}
                                                          <span className="truncate">{subSubNode.label}</span>
                                                        </button>
                                                      );
                                                    })()
                                                  )}
                                                </li>
                                              ))}
                                            </ul>
                                          )}
                                        </div>
                                      ) : (
                                        // File in Layer 2
                                        (() => {
                                          const matchSearch = subNode.label.toLowerCase().includes(searchQuery.toLowerCase());
                                          if (searchQuery && !matchSearch) return null;
                                          return (
                                            <button
                                              onClick={() => setSelectedFileKey(subNode.key)}
                                              className={`flex items-center gap-1.5 py-1 px-2.5 rounded-lg w-full text-left transition-all ${
                                                selectedFileKey === subNode.key
                                                  ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20'
                                                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                                              }`}
                                            >
                                              <FileCode className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                              <span className="truncate">{subNode.label}</span>
                                            </button>
                                          );
                                        })()
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ) : (
                            // File in Layer 1
                            (() => {
                              const matchSearch = node.label.toLowerCase().includes(searchQuery.toLowerCase());
                              if (searchQuery && !matchSearch) return null;
                              return (
                                <button
                                  onClick={() => setSelectedFileKey(node.key)}
                                  className={`flex items-center gap-2 py-1 px-2 rounded-lg w-full text-left font-bold transition-all ${
                                    selectedFileKey === node.key
                                      ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20'
                                      : 'text-slate-300 hover:text-white hover:bg-slate-900/50'
                                  }`}
                                >
                                  {node.icon === BookOpen ? (
                                    <BookOpen className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                  ) : (
                                    <FileCode className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                                  )}
                                  <span className="truncate">{node.label}</span>
                                </button>
                              );
                            })()
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Code editor content viewer */}
                  <div className="flex-1 flex flex-col min-h-0 bg-slate-900/10">
                    {(() => {
                      const file: CodeFile = KOTLIN_CODES[selectedFileKey] || KOTLIN_CODES.taskViewModel;
                      return (
                        <div className="flex-1 flex flex-col min-h-0">
                          {/* File header info */}
                          <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
                            <div className="min-w-0">
                              <span className="text-[10px] bg-slate-800 text-indigo-400 font-mono py-0.5 px-2 rounded border border-slate-700 font-bold">
                                {file.path}
                              </span>
                              <h4 className="text-sm font-bold text-white mt-1.5 flex items-center gap-2">
                                <span>{file.name}</span>
                                <span className={`text-[9px] py-0.5 px-1.5 rounded-full select-none font-bold uppercase leading-none ${
                                  file.language === 'kotlin' ? 'bg-amber-500/10 text-amber-500/90 border border-amber-500/20' : 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                                }`}>
                                  {file.language}
                                </span>
                              </h4>
                            </div>
                            
                            <button
                              onClick={() => handleCopyCode(file.content)}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all select-none border border-slate-700/60"
                            >
                              {copied ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-green-400" />
                                  <span className="text-green-400 font-bold">¡Copiado!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copiar código</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Technical summary block */}
                          <div className="bg-indigo-600/[0.03] border-b border-slate-800 p-4 flex flex-col md:flex-row md:items-start gap-4 shrink-0 px-6">
                            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/15 h-8.5 w-8.5 shrink-0 flex items-center justify-center">
                              <Info className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-xs text-slate-300 leading-relaxed font-semibold">
                                {file.description}
                              </p>
                              {/* Badge triggers */}
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {file.keyConcepts.map((concept, cIdx) => (
                                  <span key={cIdx} className="text-[10px] bg-indigo-950 text-indigo-300 font-bold border border-indigo-500/10 rounded px-2 py-0.5">
                                    {concept}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Code pre box wrapper */}
                          <div className="flex-1 overflow-auto bg-slate-950 p-6 font-mono text-xs text-blue-100 select-text leading-relaxed">
                            <pre className="outline-none">
                              <code>{file.content}</code>
                            </pre>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: REACTIVE TRACE FLOW */}
            {activeTab === 'flow' && (
              <div className="flex-1 bg-slate-950 border border-slate-800 rounded-3xl flex flex-col min-h-0 overflow-hidden">
                <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-5 h-5 text-indigo-400" />
                    <div>
                      <h3 className="text-sm font-bold text-white">Seguimiento de Flujos en Tiempo Real (MVVM)</h3>
                      <p className="text-xs text-slate-400 mt-0.5">Mira los saltos de código que hace la app Kotlin por detrás cuando interactúas con el emulador.</p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {traceSteps.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-12 text-slate-400">
                      <Terminal className="w-12 h-12 text-slate-800 mb-2.5" />
                      <p className="text-sm font-bold">Sin registros de ejecución recientes</p>
                      <p className="text-xs max-w-sm mt-1 leading-relaxed">
                        Interactúa con el teléfono móvil para lanzar una acción (inicia sesión, agrega una tarea, complétala, bórrala o haz logout) para ver el flujo.
                      </p>
                      
                      {/* Short demo triggers */}
                      <div className="flex gap-2.5 mt-6">
                        <button
                          onClick={() => {
                            if (!isAuthenticated) {
                              setIsAuthenticated(true);
                            }
                            setTasks(prev => [
                              { id: 101, titulo: "Tarea de Ejemplo", descripcion: "Descubre la asincronía de SQLite", completada: false },
                              ...prev
                            ]);
                            // Dummy simulate
                          }}
                          className="bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/25 text-xs px-4 py-2 rounded-xl transition-all font-semibold"
                        >
                          Generar acción demo
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                      
                      {/* Left steps index */}
                      <div className="md:col-span-5 space-y-4">
                        <div className="text-slate-400 uppercase tracking-widest text-[9px] font-black pb-1.5 border-b border-slate-800">
                          Pasos del algoritmo interactivo
                        </div>
                        
                        {traceSteps.map((step, idx) => {
                          const isActive = activeTraceStep === idx;
                          const isDone = activeTraceStep > idx;
                          
                          return (
                            <div
                              key={step.step}
                              onClick={() => {
                                if (traceTimerRef.current) clearInterval(traceTimerRef.current);
                                setActiveTraceStep(idx);
                              }}
                              className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative ${
                                isActive 
                                  ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-lg'
                                  : isDone
                                    ? 'bg-slate-900/60 border-slate-800/80 text-slate-300'
                                    : 'bg-slate-900/20 border-slate-800/40 text-slate-500 hover:border-slate-800 hover:bg-slate-900/30'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black leading-none ${
                                  isActive 
                                    ? 'bg-indigo-500 text-white animate-bounce'
                                    : isDone
                                      ? 'bg-green-500/20 text-green-400 border border-green-500/30 font-semibold'
                                      : 'bg-slate-800 text-slate-500'
                                }`}>
                                  {step.step}
                                </span>
                                <div className="min-w-0">
                                  <h4 className="text-xs font-black truncate">{step.title}</h4>
                                  <p className="text-[10px] font-mono opacity-80 mt-0.5 truncate">{step.source}</p>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* Speed alert banner */}
                        <div className="p-3 bg-indigo-500/5 rounded-xl border border-indigo-500/10 flex gap-2">
                          <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                          <p className="text-[10px] text-slate-400 leading-normal">
                            Los pasos cambian automáticamente de forma secuencial. Puedes hacer clic en cualquiera para detener la animación y analizar el bloque de código con detenimiento.
                          </p>
                        </div>
                      </div>

                      {/* Right Code and detailed explanation */}
                      <div className="md:col-span-7 bg-slate-900/50 border border-slate-800 p-5 rounded-3xl space-y-4">
                        <div className="text-slate-400 uppercase tracking-widest text-[9px] font-black pb-1.5 border-b border-slate-800 flex justify-between items-center">
                          <span>Detalle del Bloque en Ejecución</span>
                          <span className="font-mono text-[10px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/15">
                            {traceSteps[activeTraceStep]?.source || ''}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-sm font-extrabold text-white">
                            {traceSteps[activeTraceStep]?.title}
                          </h4>
                          <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                            {traceSteps[activeTraceStep]?.description}
                          </p>
                        </div>

                        {/* Code wrapper */}
                        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 font-mono text-xs text-blue-100 select-text overflow-x-auto leading-relaxed max-h-[300px]">
                          <pre>
                            <code>{traceSteps[activeTraceStep]?.codeSnippet}</code>
                          </pre>
                        </div>
                      </div>

                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: STUDY AND INSTALLATION GUIDE */}
            {activeTab === 'guide' && (
              <div className="flex-1 bg-slate-950 border border-slate-800 rounded-3xl flex flex-col min-h-0 overflow-hidden select-text">
                <div className="border-b border-slate-800 px-6 py-4 flex items-center gap-2.5 shrink-0">
                  <BookOpen className="w-5 h-5 text-indigo-400" />
                  <div>
                    <h3 className="text-sm font-bold text-white">Guía Académica y Setup en Android Studio</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Aprende cómo funciona internamente la reactividad de Room, ViewModel, Flows y DataStore en Kotlin.</p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  
                  {/* Cards explainers */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-900/40 rounded-2xl border border-slate-800 space-y-2">
                      <div className="flex items-center gap-1.5 text-indigo-400 text-xs font-bold uppercase tracking-wider">
                        <Database className="w-4 h-4" />
                        <span>Room Database</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Room no es una base de datos nueva; es una capa de abstracción sobre SQLite nativo. Room analiza las firmas CSS de tus anotaciones al compilar para crear tablas seguras, previniendo errores de typado u operaciones que colapsen el hilo UI principal.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-900/40 rounded-2xl border border-slate-800 space-y-2">
                      <div className="flex items-center gap-1.5 text-indigo-400 text-xs font-bold uppercase tracking-wider">
                        <Cpu className="w-4 h-4" />
                        <span>ViewModel y Corutinas</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        El ViewModel mantiene con vida los datos a pesar de destrucciones o recreaciones de la pantalla (como la rotación del teléfono). Utiliza `viewModelScope` para cancelar automáticamente jobs asíncronos cuando el usuario abandona la vista, evitando fugas de memoria.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-900/40 rounded-2xl border border-slate-800 space-y-2">
                      <div className="flex items-center gap-1.5 text-indigo-400 text-xs font-bold uppercase tracking-wider">
                        <Layers className="w-4 h-4" />
                        <span>StateFlow Calientes</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        A diferencia de los flows tradicionales que vuelven a ejecutar operaciones caras de base de datos desde cero por cada subscriptor, `StateFlow` mantiene el último estado caliente transmitido, compartiendo la misma información de forma instantánea.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-900/40 rounded-2xl border border-slate-800 space-y-2">
                      <div className="flex items-center gap-1.5 text-indigo-400 text-xs font-bold uppercase tracking-wider">
                        <Lock className="w-4 h-4" />
                        <span>Jetpack DataStore</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        DataStore reemplaza al obsoleto SharedPreferences. Funciona de manera 100% asíncrona sobre corrutinas de Kotlin bajo un canal de flujo reactivo seguro para transacciones, evitando congestiones en el disco telefónico.
                      </p>
                    </div>
                  </div>

                  {/* Android Studio Step-by-Step Layout */}
                  <div className="bg-indigo-600/[0.02] border border-slate-800 rounded-3xl p-6 space-y-4">
                    <h4 className="text-sm font-extrabold text-white flex items-center gap-1.5 pb-2 border-b border-slate-800">
                      <Cpu className="w-4.5 h-4.5 text-indigo-400" />
                      <span>Cómo Ejecutar en Android Studio</span>
                    </h4>

                    {/* Step items */}
                    <div className="space-y-4 text-xs">
                      <div className="flex items-start gap-3">
                        <span className="w-5 h-5 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">1</span>
                        <div>
                          <p className="font-extrabold text-slate-200">Importa la Carpeta Física del Proyecto</p>
                          <p className="text-slate-400 mt-1 leading-relaxed">
                            Todos los archivos de Kotlin, layouts XML y scripts de construcción mostrados en esta app han sido creados físicamente en el directorio <code className="text-xs text-amber-400 bg-slate-900 px-1 py-0.5 rounded font-mono">/android/*</code> de este workspace. Puedes descargarlos directamente. En la ventana inicial de Android Studio ve a **File &gt; Open** y selecciona dicho directorio.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <span className="w-5 h-5 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">2</span>
                        <div>
                          <p className="font-extrabold text-slate-200">Configuración Automática y Gradling Sync</p>
                          <p className="text-slate-400 mt-1 leading-relaxed">
                            Gradle detectará de inmediato los plugins definidos en <code className="text-xs bg-slate-900 px-1 font-mono rounded">settings.gradle.kts</code> e iniciará el proceso de descarga de librerías oficiales de Google AndroidX, Room database, DataStore y compilará la infraestructura mediante Kapt.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <span className="w-5 h-5 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">3</span>
                        <div>
                          <p className="font-extrabold text-slate-200">Ejecutar en tu dispositivo</p>
                          <p className="text-slate-400 mt-1 leading-relaxed">
                            Conecta tu celular real habilitando el modo **Depuración USB** en *Ajustes de Desarrollador* de Android o monta un emulador virtual (AVD Device Manager). Presiona el botón verde de triángulo **Run 'app'** y listo.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* DEFAULT SIDE INTERACTIVE VISUALIZER SUMMARY BANNER */}
            {activeTab === 'simulator' && (
              <div className="flex-1 bg-slate-950 border border-slate-800 rounded-3xl flex flex-col min-h-0 overflow-hidden">
                <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5">
                    <Terminal className="w-5 h-5 text-indigo-400" />
                    <div>
                      <h3 className="text-sm font-bold text-white">Consola de Diagnóstico & MVVM Trace</h3>
                      <p className="text-xs text-slate-400 mt-0.5">Interacciones realizadas en el dispositivo Android.</p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 p-6 flex flex-col justify-between min-h-0">
                  {traceSteps.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500">
                      <Cpu className="w-10 h-10 text-slate-800 mb-2" />
                      <p className="text-xs font-bold text-slate-400">Consola inactiva</p>
                      <p className="text-[11px] max-w-sm mt-0.5 text-slate-500">
                        Inicia sesión con las credenciales demo en el teléfono virtual o agrega una tarea para encender la traza asíncrona de datos.
                      </p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col justify-between min-h-0">
                      {/* Active trace step box */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-mono font-bold tracking-wider uppercase">
                            DIAGNOSTICO MVVM PASO {traceSteps[activeTraceStep]?.step} DE {traceSteps.length}
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                            ACTIVO
                          </span>
                        </div>

                        <div>
                          <h4 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                            <ChevronRight className="w-4 h-4 text-indigo-500 shrink-0" />
                            {traceSteps[activeTraceStep]?.title}
                          </h4>
                          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed font-semibold pl-5 text-slate-400">
                            {traceSteps[activeTraceStep]?.description}
                          </p>
                        </div>

                        {/* Interactive flow tracker bubbles */}
                        <div className="flex items-center gap-2 pt-3 pl-5">
                          {traceSteps.map((_, idx) => (
                            <div
                              key={idx}
                              className={`h-2.5 rounded-full transition-all duration-300 ${
                                idx === activeTraceStep 
                                  ? 'w-8 bg-indigo-500' 
                                  : idx < activeTraceStep
                                    ? 'w-2.5 bg-green-500'
                                    : 'w-2.5 bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Code preview trigger */}
                      <div className="mt-6 border-t border-slate-800 pt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <Code className="w-4 h-4 text-sky-400" />
                          <span className="text-xs text-slate-400">
                            Usa la pestaña <strong className="text-slate-300 font-bold">"Trazado Reactivo"</strong> para inspeccionar los bloques de código fuente ligados en este paso.
                          </span>
                        </div>
                        <button
                          onClick={() => setActiveTab('flow')}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1.5 px-3.5 rounded-xl text-xs transition-all flex items-center gap-1 select-none"
                        >
                          <span>Ver Código del Flujo</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

        </div>
      </div>

      {/* Footer statistics branding */}
      <footer className="border-t border-slate-800 bg-slate-950 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 text-slate-400 text-xs">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-indigo-500" />
          <span>Diseñado conforme a las directrices de Jetpack, Material Design 3 y Clean Architecture.</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-mono text-slate-600 select-all">App ID: ec23cda9-2b2c-45a7-bce2-d0dd4c9d8653</span>
        </div>
      </footer>
    </div>
  );
}
