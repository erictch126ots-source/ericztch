import axios from 'axios'
import type { 
  Note, 
  CreateNoteRequest, 
  UpdateNoteRequest, 
  NotesListResponse,
  AITask,
  AIInteractRequest,
  AIInteractResponse
} from '@/types/note'

// 创建axios实例
const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    // 可以在这里添加认证token等
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    // 统一错误处理
    const message = error.response?.data?.error || error.message || '请求失败'
    return Promise.reject(new Error(message))
  }
)

// 笔记相关API
export const notesApi = {
  // 获取笔记列表
  async getNotes(): Promise<NotesListResponse> {
    return await api.get('/notes')
  },

  // 获取单个笔记
  async getNote(id: number): Promise<Note> {
    return await api.get(`/notes/${id}`)
  },

  // 创建笔记
  async createNote(data: CreateNoteRequest): Promise<Note> {
    return await api.post('/notes', data)
  },

  // 更新笔记
  async updateNote(id: number, data: UpdateNoteRequest): Promise<Note> {
    return await api.put(`/notes/${id}`, data)
  },

  // 删除笔记
  async deleteNote(id: number): Promise<void> {
    return await api.delete(`/notes/${id}`)
  },

  // 搜索笔记
  async searchNotes(query: string): Promise<NotesListResponse> {
    return await api.get('/notes/search', { params: { q: query } })
  }
}

// AI相关API
export const aiApi = {
  // 获取AI任务列表
  async getTasks(): Promise<AITask[]> {
    return await api.get('/ai/tasks')
  },

  // AI交互
  async interact(data: AIInteractRequest): Promise<AIInteractResponse> {
    return await api.post('/ai/interact', data)
  }
}

// 系统相关API
export const systemApi = {
  // 健康检查
  async healthCheck(): Promise<{ status: string; message: string }> {
    return await api.get('/health')
  }
}

export default api