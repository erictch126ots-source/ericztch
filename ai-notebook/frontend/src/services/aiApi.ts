import axios from 'axios'

// AI API 配置
const AI_API_BASE_URL = 'https://api.deepseek.com/v1'

// AI API 客户端
class AIApiClient {
  private apiKey: string = ''
  private baseURL: string = AI_API_BASE_URL
  private axiosInstance

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: AI_API_BASE_URL,
      timeout: 25000, // 优化为25秒，平衡速度和成功率
      headers: {
        'Content-Type': 'application/json'
      }
    })

    // 请求拦截器 - 添加API Key
    this.axiosInstance.interceptors.request.use(
      (config) => {
        if (this.apiKey) {
          config.headers.Authorization = `Bearer ${this.apiKey}`
        }
        return config
      },
      (error) => {
        return Promise.reject(error)
      }
    )

    // 响应拦截器 - 错误处理
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('AI API 错误:', error)
        
        // 网络连接错误
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
          throw new Error('网络请求超时，请检查网络连接后重试')
        }
        
        // 网络不可达
        if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
          throw new Error('无法连接到AI服务，请检查网络设置')
        }
        
        // HTTP状态码错误
        if (error.response) {
          const status = error.response.status
          const message = error.response.data?.error?.message || error.response.data?.message
          
          switch (status) {
            case 401:
              throw new Error('API密钥无效或已过期，请检查设置')
            case 403:
              throw new Error('API访问被拒绝，请检查权限设置')
            case 429:
              throw new Error('请求过于频繁，请稍后再试')
            case 500:
              throw new Error('AI服务内部错误，请稍后重试')
            case 502:
            case 503:
            case 504:
              throw new Error('AI服务暂时不可用，请稍后重试')
            default:
              throw new Error(message || `服务错误 (${status})，请稍后重试`)
          }
        }
        
        // 其他网络错误
        throw new Error('网络连接异常，请检查网络设置后重试')
      }
    )
  }

  // 设置 API Key
  setApiKey(apiKey: string) {
    this.apiKey = apiKey
  }

  // 获取当前 API Key
  getApiKey(): string {
    return this.apiKey
  }

  // 测试 API 连接
  async testConnection(): Promise<boolean> {
    try {
      await this.axiosInstance.post('/chat/completions', {
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: 'test' }],
        max_tokens: 1
      })
      return true
    } catch (error) {
      return false
    }
  }

  // 文本润色
  async polishText(text: string, temperature: number = 0.7): Promise<string> {
    const response = await this.axiosInstance.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是一个专业的文本润色助手。请对用户提供的文本进行润色，使其更加流畅、准确、优雅。保持原意不变，只改善表达方式。直接返回润色后的文本，不要添加任何解释。'
        },
        {
          role: 'user',
          content: text
        }
      ],
      temperature,
      max_tokens: 2000
    })

    return response.data.choices[0].message.content.trim()
  }

  // 文本扩写
  async expandText(text: string, temperature: number = 0.8): Promise<string> {
    const response = await this.axiosInstance.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是一个专业的写作助手。请对用户提供的文本进行扩写，增加细节、例子或相关内容，使其更加丰富和完整。保持原有的风格和主题。直接返回扩写后的文本。'
        },
        {
          role: 'user',
          content: text
        }
      ],
      temperature,
      max_tokens: 3000
    })

    return response.data.choices[0].message.content.trim()
  }

  // 文本总结
  async summarizeText(text: string, temperature: number = 0.5): Promise<string> {
    const response = await this.axiosInstance.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是一个专业的文本总结助手。请对用户提供的文本进行简洁准确的总结，提取关键信息和要点。直接返回总结内容，不要添加任何解释。'
        },
        {
          role: 'user',
          content: text
        }
      ],
      temperature,
      max_tokens: 1000
    })

    return response.data.choices[0].message.content.trim()
  }

  // 文本翻译
  async translateText(text: string, targetLanguage: string, temperature: number = 0.3): Promise<string> {
    const response = await this.axiosInstance.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: `你是一个专业的翻译助手。请将用户提供的文本翻译成${targetLanguage}。保持原意准确，表达自然流畅。直接返回翻译结果，不要添加任何解释。`
        },
        {
          role: 'user',
          content: text
        }
      ],
      temperature,
      max_tokens: 2000
    })

    return response.data.choices[0].message.content.trim()
  }

  // 智能问答
  async askQuestion(question: string, context: string = '', temperature: number = 0.7): Promise<string> {
    const messages = [
      {
        role: 'system',
        content: '你是一个智能助手，能够基于提供的上下文回答用户的问题。如果有上下文信息，请优先基于上下文回答；如果没有相关信息，请基于你的知识给出有帮助的回答。'
      }
    ]

    if (context.trim()) {
      messages.push({
        role: 'user',
        content: `上下文信息：\n${context}\n\n问题：${question}`
      })
    } else {
      messages.push({
        role: 'user',
        content: question
      })
    }

    const response = await this.axiosInstance.post('/chat/completions', {
        model: 'deepseek-chat',
      messages,
      temperature,
      max_tokens: 2000
    })

    return response.data.choices[0].message.content.trim()
  }

  // 灵感生成
  async generateIdeas(topic: string, temperature: number = 0.9): Promise<string> {
    const response = await this.axiosInstance.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是一个创意助手，能够基于给定主题生成有趣、有用的想法和灵感。请提供多个不同角度的创意点子，每个点子简洁明了。'
        },
        {
          role: 'user',
          content: `请为以下主题生成一些创意想法和灵感：${topic}`
        }
      ],
      temperature,
      max_tokens: 1500
    })

    return response.data.choices[0].message.content.trim()
  }

  // 写作建议
  async getWritingSuggestions(text: string, temperature: number = 0.7): Promise<string> {
    const response = await this.axiosInstance.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是一个专业的写作指导助手。请分析用户提供的文本，给出具体的写作建议，包括结构、表达、逻辑等方面的改进意见。'
        },
        {
          role: 'user',
          content: `请为以下文本提供写作建议：\n\n${text}`
        }
      ],
      temperature,
      max_tokens: 2000
    })

    return response.data.choices[0].message.content.trim()
  }

  // 任务分解
  async decomposeTask(task: string, temperature: number = 0.7): Promise<string[]> {
    const response = await this.axiosInstance.post('/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是一位专业的项目经理。请将用户提供的宏观任务分解成3-5个具体的、可执行的子任务。请仅返回子任务列表，每行一个，不要包含编号、序号或其他格式，直接返回任务内容。'
        },
        {
          role: 'user',
          content: `请将以下任务分解成具体的子任务：\n\n${task}`
        }
      ],
      temperature,
      max_tokens: 1000
    })

    const result = response.data.choices[0].message.content.trim()
    
    // 解析AI返回的结果，提取子任务
    const subtasks = result
      .split('\n')
      .map(line => line.trim())
      .filter(line => {
        // 过滤空行和可能的编号
        if (!line) return false
        // 移除可能的编号前缀（如 "1. "、"- "、"• " 等）
        const cleaned = line.replace(/^[\d\-•*]+[.)\s]*/, '').trim()
        return cleaned.length > 0
      })
      .map(line => {
        // 清理编号前缀
        return line.replace(/^[\d\-•*]+[.)\s]*/, '').trim()
      })
      .slice(0, 5) // 最多5个子任务
    
    return subtasks
  }

  // 网络搜索功能
  async searchWeb(query: string): Promise<string> {
    try {
      // 使用免费的搜索API（DuckDuckGo Instant Answer API）
      const searchUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`
      
      // 设置搜索超时为5秒，避免影响对话体验
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000)
      
      const response = await fetch(searchUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        },
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      
      if (!response.ok) {
        throw new Error(`搜索请求失败: ${response.status}`)
      }
      
      const data = await response.json()
      
      // 提取搜索结果
      let searchResults = ''
      
      if (data.Abstract) {
        searchResults += `摘要: ${data.Abstract}\n\n`
      }
      
      if (data.RelatedTopics && data.RelatedTopics.length > 0) {
        searchResults += '相关信息:\n'
        data.RelatedTopics.slice(0, 3).forEach((topic: any, index: number) => {
          if (topic.Text) {
            searchResults += `${index + 1}. ${topic.Text}\n`
          }
        })
      }
      
      if (data.Answer) {
        searchResults += `\n直接答案: ${data.Answer}`
      }
      
      return searchResults || '未找到相关搜索结果'
      
    } catch (error: any) {
      console.error('网络搜索失败:', error)
      
      if (error.name === 'AbortError') {
        console.warn('搜索请求超时，跳过搜索功能')
        return '搜索超时，使用AI基础知识回答'
      }
      
      if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
        console.warn('网络连接问题，跳过搜索功能')
        return '网络连接问题，使用AI基础知识回答'
      }
      
      return '网络搜索暂时不可用，请稍后重试'
    }
  }

  // 智能对话（集成搜索功能）
  async chatWithSearch(messages: Array<{role: string, content: string}>, model: string = 'deepseek-chat', temperature: number = 0.7): Promise<string> {
    const lastMessage = messages[messages.length - 1]?.content || ''
    
    // 检测是否需要搜索最新信息
    const needsSearch = this.shouldSearch(lastMessage)
    
    let searchContext = ''
    if (needsSearch) {
      try {
        console.log('检测到需要搜索最新信息，正在搜索...')
        const searchQuery = this.extractSearchQuery(lastMessage)
        searchContext = await this.searchWeb(searchQuery)
        console.log('搜索完成，结果长度:', searchContext.length)
      } catch (error) {
        console.warn('搜索功能暂时不可用，使用普通对话模式:', error)
        // 搜索失败时继续使用普通对话
      }
    }
    
    // 如果有搜索结果，添加到消息上下文中
    if (searchContext && searchContext !== '网络搜索暂时不可用，请稍后重试') {
      const enhancedMessages = [...messages]
      enhancedMessages[enhancedMessages.length - 1] = {
        role: 'user',
        content: `${lastMessage}\n\n[最新搜索信息]\n${searchContext}\n\n请基于以上最新信息回答问题。`
      }
      return this.chat(enhancedMessages, model, temperature)
    }
    
    // 搜索失败或无搜索需求时，使用普通对话
    return this.chat(messages, model, temperature)
  }

  // 判断是否需要搜索
  private shouldSearch(message: string): boolean {
    const searchKeywords = [
      '最新', '近期', '今天', '昨天', '本周', '本月', '2024年', '2025年',
      '现在', '目前', '当前', '实时', '新闻', '资讯', '动态',
      '股价', '汇率', '天气', '疫情', '政策', '发布', '更新'
    ]
    
    return searchKeywords.some(keyword => message.includes(keyword))
  }

  // 提取搜索关键词
  private extractSearchQuery(message: string): string {
    // 简单的关键词提取，可以后续优化
    const cleanMessage = message.replace(/[？?！!。.，,]/g, ' ')
    const words = cleanMessage.split(' ').filter(word => word.length > 1)
    return words.slice(0, 5).join(' ')
  }

  // 对话聊天（增强网络适应性）
  async chat(messages: Array<{role: string, content: string}>, model: string = 'deepseek-chat', temperature: number = 0.7): Promise<string> {
    const maxRetries = 3 // 增加重试次数应对网络问题
    let lastError: any
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 1) {
          console.log(`AI API重试 ${attempt}/${maxRetries}，上次错误: ${lastError?.message}`)
        }
        
        const response = await this.axiosInstance.post('/chat/completions', {
          model,
          messages,
          temperature,
          max_tokens: 4000,
          stream: false
        })

        // 成功时记录响应时间
        if (attempt > 1) {
          console.log(`重试成功！第${attempt}次尝试获得响应`)
        }
        
        return response.data.choices[0].message.content.trim()
      } catch (error: any) {
        lastError = error
        console.log(`第${attempt}次尝试失败:`, error.code, error.message)
        
        // 扩展重试条件，包含更多网络相关错误
        const shouldRetry = (
          error.code === 'ECONNABORTED' || // 超时
          error.code === 'ETIMEDOUT' ||   // 超时
          error.code === 'ENOTFOUND' ||   // DNS解析失败
          error.code === 'ECONNREFUSED' || // 连接被拒绝
          error.code === 'ENETUNREACH' ||  // 网络不可达
          error.code === 'EHOSTUNREACH' || // 主机不可达
          (error.response?.status >= 500 && error.response?.status < 600) || // 服务器错误
          error.response?.status === 429 || // 限流
          error.response?.status === 502 || // 网关错误
          error.response?.status === 503 || // 服务不可用
          error.response?.status === 504    // 网关超时
        )
        
        // 如果是最后一次尝试，或者是不可重试的错误，直接抛出
        if (attempt === maxRetries || !shouldRetry) {
          break
        }
        
        // 快速重试：第1次重试等300ms，第2次重试等800ms
        const delay = attempt === 1 ? 300 : 800
        console.log(`网络错误，${delay}ms后重试...`)
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
    
    // 所有重试都失败了，抛出最后的错误
    throw lastError
  }

  // 流式对话聊天（未来扩展用）
  async chatStream(messages: Array<{role: string, content: string}>, model: string = 'deepseek-chat', temperature: number = 0.7): Promise<ReadableStream> {
    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: 4000,
        stream: true
      })
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return response.body!
  }
}

// 导出单例实例
export const aiApiClient = new AIApiClient()

// 导出类型定义
export interface AITask {
  id: string
  name: string
  description: string
  icon: string
}

// AI 任务类型
export const AI_TASKS: AITask[] = [
  {
    id: 'polish',
    name: '润色',
    description: '优化文本表达，使其更加流畅优雅',
    icon: '✨'
  },
  {
    id: 'expand',
    name: '扩写',
    description: '增加细节和内容，丰富文本内容',
    icon: '📝'
  },
  {
    id: 'summarize',
    name: '总结',
    description: '提取关键信息，生成简洁摘要',
    icon: '📋'
  },
  {
    id: 'translate',
    name: '翻译',
    description: '翻译成其他语言',
    icon: '🌐'
  },
  {
    id: 'ideas',
    name: '灵感',
    description: '基于主题生成创意想法',
    icon: '💡'
  },
  {
    id: 'suggestions',
    name: '建议',
    description: '获得专业的写作指导建议',
    icon: '🎯'
  },
  {
    id: 'decompose',
    name: '分解',
    description: '将复杂任务分解为具体子任务',
    icon: '🔧'
  }
]