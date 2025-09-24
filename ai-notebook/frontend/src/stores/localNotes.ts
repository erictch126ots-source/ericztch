import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { 
  Note, Todo, TodoPriority, TodoSortBy, CreateTodoRequest, UpdateTodoRequest, TodoStats,
  Conversation, Message, AIModel, CreateConversationRequest, SendMessageRequest, ConversationStats
} from '../types/note'

// 本地存储键名
const NOTES_STORAGE_KEY = 'ai-notebook-notes'
const TODOS_STORAGE_KEY = 'ai-notebook-todos'
const CONVERSATIONS_STORAGE_KEY = 'ai-notebook-conversations'
const MESSAGES_STORAGE_KEY = 'ai-notebook-messages'
const SETTINGS_KEY = 'ai-notebook-settings'

// 默认设置
const defaultSettings = {
  aiApiKey: '',
  aiTemperature: 0.7,
  autoSave: true,
  saveInterval: 3000,
  fontSize: 14,
  theme: 'light',
  language: 'zh-CN'
}

export const useLocalNotesStore = defineStore('localNotes', () => {
  // 状态
  const notes = ref<Note[]>([])
  const todos = ref<Todo[]>([])
  const conversations = ref<Conversation[]>([])
  const messages = ref<Message[]>([])
  const currentNote = ref<Note | null>(null)
  const currentConversation = ref<Conversation | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const settings = ref(defaultSettings)

  // 计算属性
  const notesCount = computed(() => notes.value.length)
  const hasNotes = computed(() => notes.value.length > 0)
  const todosCount = computed(() => todos.value.length)
  const hasTodos = computed(() => todos.value.length > 0)
  const completedTodosCount = computed(() => todos.value.filter(t => t.isCompleted).length)
  const pendingTodosCount = computed(() => todos.value.filter(t => !t.isCompleted).length)
  const conversationsCount = computed(() => conversations.value.length)
  const hasConversations = computed(() => conversations.value.length > 0)
  const messagesCount = computed(() => messages.value.length)

  // 从localStorage加载数据
  const loadFromStorage = () => {
    try {
      // 加载笔记
      const storedNotes = localStorage.getItem(NOTES_STORAGE_KEY)
      if (storedNotes) {
        notes.value = JSON.parse(storedNotes)
      }

      // 加载待办事项
      const storedTodos = localStorage.getItem(TODOS_STORAGE_KEY)
      if (storedTodos) {
        todos.value = JSON.parse(storedTodos)
      }

      // 加载对话
      const storedConversations = localStorage.getItem(CONVERSATIONS_STORAGE_KEY)
      if (storedConversations) {
        conversations.value = JSON.parse(storedConversations)
      }

      // 加载消息
      const storedMessages = localStorage.getItem(MESSAGES_STORAGE_KEY)
      if (storedMessages) {
        messages.value = JSON.parse(storedMessages)
      }

      // 加载设置
      const storedSettings = localStorage.getItem(SETTINGS_KEY)
      if (storedSettings) {
        settings.value = { ...defaultSettings, ...JSON.parse(storedSettings) }
      }
    } catch (err) {
      console.error('加载本地数据失败:', err)
      error.value = '加载本地数据失败'
    }
  }

  // 保存到localStorage
  const saveToStorage = () => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes.value))
      localStorage.setItem(TODOS_STORAGE_KEY, JSON.stringify(todos.value))
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations.value))
      localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages.value))
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings.value))
    } catch (err) {
      console.error('保存数据失败:', err)
      error.value = '保存数据失败'
    }
  }

  // 获取所有笔记
  const fetchNotes = async () => {
    loading.value = true
    error.value = null
    try {
      loadFromStorage()
    } finally {
      loading.value = false
    }
  }

  // 获取单个笔记
  const fetchNote = async (id: string) => {
    loading.value = true
    error.value = null
    try {
      const note = notes.value.find(n => n.id === id)
      if (note) {
        currentNote.value = note
      } else {
        error.value = '笔记不存在'
      }
    } finally {
      loading.value = false
    }
  }

  // 创建笔记
  const createNote = async (noteData: Partial<Note>) => {
    loading.value = true
    error.value = null
    try {
      const newNote: Note = {
        id: Date.now().toString(),
        title: noteData.title || '新建心得',
        content: noteData.content || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        tags: noteData.tags || []
      }
      
      notes.value.unshift(newNote)
      currentNote.value = newNote
      saveToStorage()
      return newNote
    } finally {
      loading.value = false
    }
  }

  // 更新笔记
  const updateNote = async (id: string, updates: Partial<Note>) => {
    loading.value = true
    error.value = null
    try {
      const index = notes.value.findIndex(n => n.id === id)
      if (index !== -1) {
        notes.value[index] = {
          ...notes.value[index],
          ...updates,
          updatedAt: new Date().toISOString()
        }
        
        if (currentNote.value?.id === id) {
          currentNote.value = notes.value[index]
        }
        
        saveToStorage()
      } else {
        error.value = '笔记不存在'
      }
    } finally {
      loading.value = false
    }
  }

  // 删除笔记
  const deleteNote = async (id: string) => {
    loading.value = true
    error.value = null
    try {
      const index = notes.value.findIndex(n => n.id === id)
      if (index !== -1) {
        notes.value.splice(index, 1)
        
        if (currentNote.value?.id === id) {
          currentNote.value = null
        }
        
        saveToStorage()
      } else {
        error.value = '笔记不存在'
      }
    } finally {
      loading.value = false
    }
  }

  // 搜索笔记
  const searchNotes = (query: string) => {
    if (!query.trim()) {
      return notes.value
    }
    
    const lowerQuery = query.toLowerCase()
    return notes.value.filter(note => 
      note.title.toLowerCase().includes(lowerQuery) ||
      note.content.toLowerCase().includes(lowerQuery) ||
      note.tags?.some(tag => tag.toLowerCase().includes(lowerQuery))
    )
  }

  // ==================== 待办事项管理 ====================
  
  // 获取所有待办事项
  const getAllTodos = (): Todo[] => {
    return todos.value
  }

  // 根据来源笔记ID获取待办事项
  const getTodosBySourceNote = (noteId: string): Todo[] => {
    return todos.value.filter(todo => todo.sourceNoteId === noteId)
  }

  // 创建待办事项
  const createTodo = async (todoData: CreateTodoRequest & { sourceNoteId?: string }): Promise<Todo> => {
    const newTodo: Todo = {
      id: Date.now().toString(),
      content: todoData.content,
      isCompleted: false,
      priority: todoData.priority || TodoPriority.MEDIUM,
      dueDate: todoData.dueDate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      sourceNoteId: todoData.sourceNoteId,
      tags: todoData.tags || []
    }

    todos.value.unshift(newTodo)
    saveToStorage()
    return newTodo
  }

  // 更新待办事项
  const updateTodo = async (todoId: string, updates: UpdateTodoRequest): Promise<void> => {
    const todoIndex = todos.value.findIndex(t => t.id === todoId)
    if (todoIndex === -1) {
      throw new Error('待办事项不存在')
    }

    todos.value[todoIndex] = {
      ...todos.value[todoIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    }
    
    saveToStorage()
  }

  // 删除待办事项
  const deleteTodo = async (todoId: string): Promise<void> => {
    const todoIndex = todos.value.findIndex(t => t.id === todoId)
    if (todoIndex === -1) {
      throw new Error('待办事项不存在')
    }

    todos.value.splice(todoIndex, 1)
    saveToStorage()
  }

  // 切换待办事项完成状态
  const toggleTodo = async (todoId: string): Promise<void> => {
    const todo = todos.value.find(t => t.id === todoId)
    if (!todo) {
      throw new Error('待办事项不存在')
    }

    todo.isCompleted = !todo.isCompleted
    todo.updatedAt = new Date().toISOString()
    
    saveToStorage()
  }

  // 排序待办事项
  const sortTodos = (sortBy: TodoSortBy, ascending: boolean = true): Todo[] => {
    return [...todos.value].sort((a, b) => {
      let comparison = 0
      
      switch (sortBy) {
        case TodoSortBy.PRIORITY:
          comparison = b.priority - a.priority // 默认高优先级在前
          break
        case TodoSortBy.DUE_DATE:
          if (!a.dueDate && !b.dueDate) comparison = 0
          else if (!a.dueDate) comparison = 1
          else if (!b.dueDate) comparison = -1
          else comparison = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
          break
        case TodoSortBy.CREATED_AT:
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          break
        case TodoSortBy.CONTENT:
          comparison = a.content.localeCompare(b.content)
          break
      }
      
      return ascending ? comparison : -comparison
    })
  }

  // 获取待办事项统计
  const getTodoStats = (): TodoStats => {
    const now = new Date()
    
    const completed = todos.value.filter(t => t.isCompleted).length
    const pending = todos.value.filter(t => !t.isCompleted).length
    const overdue = todos.value.filter(t => 
      !t.isCompleted && 
      t.dueDate && 
      new Date(t.dueDate) < now
    ).length
    
    return {
      total: todos.value.length,
      completed,
      pending,
      overdue
    }
  }

  // 批量创建待办事项（用于AI分解）
  const createTodosFromAI = async (subtasks: string[], sourceNoteId?: string): Promise<Todo[]> => {
    const createdTodos: Todo[] = []
    
    for (const subtask of subtasks) {
      const todo = await createTodo({
        content: subtask,
        priority: TodoPriority.MEDIUM,
        sourceNoteId
      })
      createdTodos.push(todo)
    }
    
    return createdTodos
  }

  // ==================== 对话管理 ====================
  
  // 获取所有对话
  const getAllConversations = (): Conversation[] => {
    return conversations.value.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  }

  // 根据ID获取对话
  const getConversationById = (id: string): Conversation | undefined => {
    return conversations.value.find(c => c.id === id)
  }

  // 创建新对话
  const createConversation = async (data: CreateConversationRequest): Promise<Conversation> => {
    const newConversation: Conversation = {
      id: Date.now().toString(),
      title: data.title || '新对话',
      modelName: data.modelName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messageCount: 0
    }

    conversations.value.unshift(newConversation)
    currentConversation.value = newConversation
    saveToStorage()
    return newConversation
  }

  // 更新对话
  const updateConversation = async (id: string, updates: Partial<Conversation>): Promise<void> => {
    const index = conversations.value.findIndex(c => c.id === id)
    if (index === -1) {
      throw new Error('对话不存在')
    }

    conversations.value[index] = {
      ...conversations.value[index],
      ...updates,
      updatedAt: new Date().toISOString()
    }
    
    saveToStorage()
  }

  // 删除对话
  const deleteConversation = async (id: string): Promise<void> => {
    const index = conversations.value.findIndex(c => c.id === id)
    if (index === -1) {
      throw new Error('对话不存在')
    }

    // 删除对话相关的所有消息
    messages.value = messages.value.filter(m => m.conversationId !== id)
    
    // 删除对话
    conversations.value.splice(index, 1)
    
    // 如果删除的是当前对话，清空当前对话
    if (currentConversation.value?.id === id) {
      currentConversation.value = null
    }
    
    saveToStorage()
  }

  // 设置当前对话
  const setCurrentConversation = (conversation: Conversation | null): void => {
    currentConversation.value = conversation
  }

  // ==================== 消息管理 ====================
  
  // 获取对话的所有消息
  const getConversationMessages = (conversationId: string): Message[] => {
    return messages.value
      .filter(m => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  }

  // 添加消息
  const addMessage = async (conversationId: string, role: 'user' | 'assistant', content: string): Promise<Message> => {
    const newMessage: Message = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      conversationId,
      role,
      content,
      createdAt: new Date().toISOString()
    }

    messages.value.push(newMessage)
    
    // 更新对话的消息数量和更新时间
    const conversation = conversations.value.find(c => c.id === conversationId)
    if (conversation) {
      conversation.messageCount = getConversationMessages(conversationId).length + 1
      conversation.updatedAt = new Date().toISOString()
    }
    
    saveToStorage()
    return newMessage
  }

  // 获取对话统计
  const getConversationStats = (): ConversationStats => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    
    const todayConversations = conversations.value.filter(c => 
      new Date(c.createdAt) >= today
    ).length
    
    const thisWeekConversations = conversations.value.filter(c => 
      new Date(c.createdAt) >= weekAgo
    ).length
    
    return {
      total: conversations.value.length,
      today: todayConversations,
      thisWeek: thisWeekConversations,
      totalMessages: messages.value.length
    }
  }

  // 可用的AI模型列表
  const getAvailableModels = (): AIModel[] => {
    return [
      {
        id: 'deepseek-chat',
        name: 'deepseek-chat',
        displayName: 'DeepSeek Chat',
        description: '通用对话模型，适合日常交流和问答',
        maxTokens: 4096,
        temperature: 0.7
      },
      {
        id: 'deepseek-coder',
        name: 'deepseek-coder',
        displayName: 'DeepSeek Coder',
        description: '专业编程模型，擅长代码生成和技术问题',
        maxTokens: 4096,
        temperature: 0.3
      }
    ]
  }

  // 更新设置
  const updateSettings = (newSettings: Partial<typeof defaultSettings>) => {
    settings.value = { ...settings.value, ...newSettings }
    saveToStorage()
  }

  // 重置所有数据
  const resetAll = () => {
    notes.value = []
    todos.value = []
    conversations.value = []
    messages.value = []
    currentNote.value = null
    currentConversation.value = null
    settings.value = { ...defaultSettings }
    localStorage.removeItem(NOTES_STORAGE_KEY)
    localStorage.removeItem(TODOS_STORAGE_KEY)
    localStorage.removeItem(CONVERSATIONS_STORAGE_KEY)
    localStorage.removeItem(MESSAGES_STORAGE_KEY)
    localStorage.removeItem(SETTINGS_KEY)
  }

  // 导出数据
  const exportData = () => {
    return {
      notes: notes.value,
      todos: todos.value,
      conversations: conversations.value,
      messages: messages.value,
      settings: settings.value,
      exportTime: new Date().toISOString()
    }
  }

  // 导入数据
  const importData = (data: any) => {
    try {
      if (data.notes && Array.isArray(data.notes)) {
        notes.value = data.notes
      }
      if (data.todos && Array.isArray(data.todos)) {
        todos.value = data.todos
      }
      if (data.conversations && Array.isArray(data.conversations)) {
        conversations.value = data.conversations
      }
      if (data.messages && Array.isArray(data.messages)) {
        messages.value = data.messages
      }
      if (data.settings) {
        settings.value = { ...defaultSettings, ...data.settings }
      }
      saveToStorage()
    } catch (err) {
      console.error('导入数据失败:', err)
      error.value = '导入数据失败'
    }
  }

  // 初始化时加载数据
  loadFromStorage()

  return {
    // 状态
    notes,
    todos,
    conversations,
    messages,
    currentNote,
    currentConversation,
    loading,
    error,
    settings,
    
    // 计算属性
    notesCount,
    hasNotes,
    todosCount,
    hasTodos,
    completedTodosCount,
    pendingTodosCount,
    conversationsCount,
    hasConversations,
    messagesCount,
    
    // 笔记方法
    fetchNotes,
    fetchNote,
    createNote,
    updateNote,
    deleteNote,
    searchNotes,
    
    // 待办事项方法
    getAllTodos,
    getTodosBySourceNote,
    createTodo,
    updateTodo,
    deleteTodo,
    toggleTodo,
    sortTodos,
    getTodoStats,
    createTodosFromAI,
    
    // 对话方法
    getAllConversations,
    getConversationById,
    createConversation,
    updateConversation,
    deleteConversation,
    setCurrentConversation,
    
    // 消息方法
    getConversationMessages,
    addMessage,
    getConversationStats,
    getAvailableModels,
    
    // 设置和数据管理
    loadFromStorage,
    updateSettings,
    resetAll,
    exportData,
    importData
  }
})