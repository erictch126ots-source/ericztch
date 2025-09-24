// 笔记数据类型定义
export interface Note {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  tags?: string[]
}

// 待办事项数据类型
export interface Todo {
  id: string
  content: string
  isCompleted: boolean
  priority: TodoPriority
  dueDate?: string
  createdAt: string
  updatedAt: string
  sourceNoteId?: string // 可选：记录来源笔记ID
  tags?: string[]
}

// 待办事项优先级
export enum TodoPriority {
  LOW = 0,
  MEDIUM = 1,
  HIGH = 2
}

// 待办事项排序方式
export enum TodoSortBy {
  CREATED_AT = 'createdAt',
  DUE_DATE = 'dueDate',
  PRIORITY = 'priority',
  CONTENT = 'content'
}

// 创建笔记的请求数据
export interface CreateNoteRequest {
  title: string
  content: string
  tags?: string[]
}

// 更新笔记的请求数据
export interface UpdateNoteRequest {
  title?: string
  content?: string
  tags?: string[]
}

// 创建待办事项的请求数据
export interface CreateTodoRequest {
  content: string
  priority?: TodoPriority
  dueDate?: string
}

// 更新待办事项的请求数据
export interface UpdateTodoRequest {
  content?: string
  isCompleted?: boolean
  priority?: TodoPriority
  dueDate?: string
}

// API 响应类型
export interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

// 笔记列表响应
export interface NotesListResponse {
  notes: Note[]
  total: number
}

// AI 任务类型
export interface AITask {
  id: string
  name: string
  description: string
  icon?: string
}

// AI 交互请求
export interface AIInteractRequest {
  task: string
  content: string
  context?: string
}

// AI 任务分解响应
export interface AITaskDecomposeResponse {
  subtasks: string[]
}

// 统计信息
export interface TodoStats {
  total: number
  completed: number
  pending: number
  overdue: number
}

// ==================== AI对话相关类型 ====================

// 对话/话题
export interface Conversation {
  id: string
  title: string
  modelName: string
  createdAt: string
  updatedAt: string
  messageCount?: number
}

// 消息
export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

// AI模型
export interface AIModel {
  id: string
  name: string
  displayName: string
  description: string
  maxTokens?: number
  temperature?: number
}

// 创建对话请求
export interface CreateConversationRequest {
  title?: string
  modelName: string
}

// 发送消息请求
export interface SendMessageRequest {
  content: string
  messages: Message[]
}

// 对话统计
export interface ConversationStats {
  total: number
  today: number
  thisWeek: number
  totalMessages: number
}

// AI 交互响应
export interface AIInteractResponse {
  result: string
  task: string
  original_content: string
}