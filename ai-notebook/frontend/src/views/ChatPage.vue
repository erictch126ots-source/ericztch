<template>
  <div class="chat-page">
    <!-- 左侧边栏 -->
    <div class="sidebar">
      <!-- 新建对话按钮 -->
      <div class="new-chat-section">
        <el-button 
          type="primary" 
          @click="createNewChat"
          class="new-chat-btn"
          :icon="Plus"
        >
          新建对话
        </el-button>
      </div>
      
      <!-- 对话历史列表 -->
      <div class="chat-history">
        <div class="history-title">对话历史</div>
        <div class="chat-list">
          <div 
            v-for="chat in chatList" 
            :key="chat.id"
            class="chat-item"
            :class="{ active: currentChatId === chat.id }"
            @click="selectChat(chat.id)"
          >
            <div class="chat-title">{{ chat.title }}</div>
            <div class="chat-model">{{ chat.model }}</div>
            <el-button 
              type="text" 
              @click.stop="deleteChat(chat.id)"
              class="delete-btn"
              :icon="Delete"
              size="small"
            />
          </div>
        </div>
        
        <!-- 空状态 -->
        <div v-if="chatList.length === 0" class="empty-history">
          <el-icon><ChatDotRound /></el-icon>
          <p>暂无对话历史</p>
        </div>
      </div>
    </div>
    
    <!-- 主对话区域 -->
    <div class="main-chat">
      <!-- 顶部导航和模型选择 -->
      <div class="chat-header">
        <!-- 页面切换按钮 -->
        <div class="page-navigation">
          <el-segmented 
            v-model="currentPage"
            :options="pageOptions"
            @change="handlePageChange"
            class="page-toggle"
          />
        </div>
        
        <!-- 模型选择器和设置按钮 -->
        <div class="header-right">
          <div class="model-selector">
            <el-select 
              v-model="selectedModel" 
              placeholder="选择AI模型"
              @change="handleModelChange"
              class="model-select"
            >
              <el-option 
                v-for="model in availableModels" 
                :key="model.value" 
                :label="model.label" 
                :value="model.value"
              >
                <div class="model-option">
                  <span class="model-name">{{ model.label }}</span>
                  <span class="model-desc">{{ model.description }}</span>
                </div>
              </el-option>
            </el-select>
          </div>
          

          
          <!-- 法器配置按钮 -->
          <el-button 
            @click="openSettings"
            class="settings-btn"
            :icon="Setting"
            circle
            title="法器配置"
          />
        </div>
      </div>
      
      <!-- 消息区域 -->
      <div class="messages-container" ref="messagesContainer">
        <!-- 欢迎界面 -->
        <div v-if="!currentChat || currentChat.messages.length === 0" class="welcome-screen">
          <div class="welcome-content">
            <el-icon class="welcome-icon"><ChatDotRound /></el-icon>
            <h2 class="welcome-title">AI智能助手</h2>
            <p class="welcome-subtitle">选择模型开始对话，我将为您提供智能帮助并获取最新资讯</p>
            <div class="model-info" v-if="selectedModel">
              <span>当前模型：{{ getModelLabel(selectedModel) }}</span>
            </div>
            <div class="welcome-tips">
              <div class="tip-item">
                <span class="tip-icon">💡</span>
                <span>支持多轮对话，记住上下文</span>
              </div>
              <div class="tip-item">
                <span class="tip-icon">🎯</span>
                <span>可以切换不同的AI模型</span>
              </div>
              <div class="tip-item">
                <span class="tip-icon">📝</span>
                <span>支持代码、写作、翻译等任务</span>
              </div>
              <div class="tip-item">
                <span class="tip-icon">🔍</span>
                <span>自动搜索最新信息，突破知识截止限制</span>
              </div>
              <div class="tip-item">
                <span class="tip-icon">🌐</span>
                <span>询问"最新"、"今天"、"现在"等可触发实时搜索</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 消息列表 -->
        <div v-else class="messages-list">
          <div 
            v-for="message in currentChat.messages" 
            :key="message.id"
            class="message"
            :class="message.role"
          >
            <div class="message-avatar">
              <el-icon v-if="message.role === 'user'"><User /></el-icon>
              <el-icon v-else><Avatar /></el-icon>
            </div>
            <div class="message-content">
              <div class="message-text">{{ message.content }}</div>
              <div class="message-time">{{ formatTime(message.timestamp) }}</div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 输入区域 -->
      <div class="input-area">
        <div class="input-container">
          <el-input
            v-model="inputMessage"
            type="textarea"
            :rows="1"
            placeholder="输入消息..."
            @keydown.enter.exact="sendMessage"
            @keydown.enter.shift.exact.prevent="addNewLine"
            class="message-input"
            :disabled="!selectedModel"
          />
          <el-button 
            type="primary" 
            @click="sendMessage"
            :disabled="!inputMessage.trim() || !selectedModel || isLoading"
            :loading="isLoading"
            class="send-btn"
            :icon="Promotion"
          >
            {{ isLoading ? '发送中...' : '发送' }}
          </el-button>
        </div>
        <div class="input-hint" v-if="!selectedModel">
          请先选择AI模型
        </div>
        <div class="input-hint" v-else>
          Enter发送，Shift+Enter换行
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  ChatDotRound, 
  Plus, 
  Delete, 
  User, 
  Avatar, 
  Promotion,
  Document,
  List,
  MagicStick,
  Setting,
  Timer,
  Connection
} from '@element-plus/icons-vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import { aiApiClient } from '@/services/aiApi'

// 数据结构定义
interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

interface Chat {
  id: string
  title: string
  model: string
  messages: ChatMessage[]
  createdAt: number
}

// 响应式数据
const router = useRouter()
const notesStore = useLocalNotesStore()
const chatList = ref<Chat[]>([])
const currentChatId = ref<string | null>(null)
const selectedModel = ref('')
const inputMessage = ref('')
const messagesContainer = ref<HTMLElement>()
const currentPage = ref('chat')
const isLoading = ref(false)

// 页面切换选项
const pageOptions = ref([
  {
    label: '笔记',
    value: 'notes',
    icon: Document
  },
  {
    label: '待办',
    value: 'todos', 
    icon: List
  },
  {
    label: '番茄钟',
    value: 'pomodoro',
    icon: Timer
  },
  {
    label: 'AI对话',
    value: 'chat',
    icon: MagicStick
  },
  {
    label: '项目',
    value: 'projects',
    icon: Connection
  }
])

// 可用模型
const availableModels = ref([
  {
    value: 'deepseek-chat',
    label: 'DeepSeek V3.1',
    description: '最新一代模型，性能全面提升'
  },
  {
    value: 'deepseek-coder',
    label: 'DeepSeek Coder', 
    description: '专业编程模型，擅长代码生成'
  },
  {
    value: 'gpt-3.5-turbo',
    label: 'GPT-3.5 Turbo',
    description: '快速响应，平衡性能'
  },
  {
    value: 'gpt-4',
    label: 'GPT-4',
    description: '最强大的模型，理解能力出色'
  }
])

// 计算属性
const currentChat = computed(() => {
  return chatList.value.find(chat => chat.id === currentChatId.value)
})

// 方法
const createNewChat = () => {
  const newChat: Chat = {
    id: Date.now().toString(),
    title: '新对话',
    model: selectedModel.value || 'deepseek-chat',
    messages: [],
    createdAt: Date.now()
  }
  
  chatList.value.unshift(newChat)
  currentChatId.value = newChat.id
  
  // 如果没有选择模型，默认选择DeepSeek V3.1
  if (!selectedModel.value) {
    selectedModel.value = 'deepseek-chat'
  }
  
  saveToStorage()
  ElMessage.success('创建新对话成功')
}

const selectChat = (chatId: string) => {
  currentChatId.value = chatId
  const chat = chatList.value.find(c => c.id === chatId)
  if (chat) {
    selectedModel.value = chat.model
  }
}

const deleteChat = async (chatId: string) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这个对话吗？删除后无法恢复。',
      '确认删除',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const index = chatList.value.findIndex(chat => chat.id === chatId)
    if (index > -1) {
      chatList.value.splice(index, 1)
      
      // 如果删除的是当前对话，清空选择
      if (currentChatId.value === chatId) {
        currentChatId.value = null
      }
      
      saveToStorage()
      ElMessage.success('删除对话成功')
    }
  } catch {
    // 用户取消删除
  }
}

const handleModelChange = () => {
  if (currentChat.value) {
    currentChat.value.model = selectedModel.value
    saveToStorage()
  }
}

const sendMessage = async () => {
  if (!inputMessage.value.trim() || !selectedModel.value || isLoading.value) return
  
  // 如果没有当前对话，创建新对话
  if (!currentChat.value) {
    createNewChat()
  }
  
  const userContent = inputMessage.value.trim()
  const userMessage: ChatMessage = {
    id: Date.now().toString(),
    role: 'user',
    content: userContent,
    timestamp: Date.now()
  }
  
  currentChat.value!.messages.push(userMessage)
  
  // 更新对话标题（如果是第一条消息）
  if (currentChat.value!.messages.length === 1) {
    const title = userContent.slice(0, 20)
    currentChat.value!.title = title || '新对话'
  }
  
  inputMessage.value = ''
  saveToStorage()
  scrollToBottom()
  
  // 检查API Key
  console.log('发送消息时的API Key检查:', {
    hasApiKey: !!notesStore.settings.aiApiKey,
    keyLength: notesStore.settings.aiApiKey?.length || 0,
    keyPreview: notesStore.settings.aiApiKey ? notesStore.settings.aiApiKey.substring(0, 10) + '...' : 'null'
  })
  
  if (!notesStore.settings.aiApiKey) {
    const aiMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '请先在设置中配置AI API Key，然后就可以开始真实的AI对话了。\n\n您可以点击右上角的设置按钮进行配置。',
      timestamp: Date.now() + 1
    }
    
    setTimeout(() => {
      currentChat.value!.messages.push(aiMessage)
      saveToStorage()
      scrollToBottom()
    }, 500)
    return
  }
  
  let responseTime = 0
  let progressTimer: NodeJS.Timeout | undefined
  
  try {
    isLoading.value = true
    
    // 设置API Key
    aiApiClient.setApiKey(notesStore.settings.aiApiKey)
    
    // 构建消息历史
    const messageHistory = currentChat.value!.messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }))
    
    // 调用AI API（优化后的快速响应）
    const startTime = Date.now()
    
    // 添加进度提示
    progressTimer = setTimeout(() => {
      ElMessage.info('正在处理您的请求，可能需要搜索最新信息...')
    }, 3000)
    
    // 检测是否需要搜索并提前提示
    const lastMessage = messageHistory[messageHistory.length - 1]?.content || ''
    const searchKeywords = ['最新', '近期', '今天', '昨天', '本周', '本月', '2024年', '2025年', '现在', '目前', '当前', '实时', '新闻', '资讯', '动态']
    const needsSearch = searchKeywords.some(keyword => lastMessage.includes(keyword))
    
    if (needsSearch) {
      ElMessage.info('🔍 检测到您需要最新信息，正在搜索中...')
    }
    
    const response = await aiApiClient.chatWithSearch(messageHistory, selectedModel.value)
    clearTimeout(progressTimer)
    
    responseTime = Date.now() - startTime
    console.log(`AI响应时间: ${responseTime}ms`)
    
    // 添加AI回复
    const aiMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: response + (responseTime > 5000 ? `\n\n*响应时间: ${(responseTime/1000).toFixed(1)}秒*` : ''),
      timestamp: Date.now() + 1
    }
    
    currentChat.value!.messages.push(aiMessage)
    saveToStorage()
    scrollToBottom()
    
    // 响应时间提示优化
    if (responseTime > 15000) {
      ElMessage.warning(`响应较慢，用时${(responseTime/1000).toFixed(1)}秒，建议检查网络连接`)
    } else if (responseTime > 8000) {
      ElMessage.info(`响应完成，用时${(responseTime/1000).toFixed(1)}秒`)
    } else if (responseTime < 3000) {
      // 快速响应时给予正面反馈
      console.log(`🚀 快速响应: ${responseTime}ms`)
    }
    
  } catch (error: any) {
    // 清除进度提示
    if (progressTimer) {
      clearTimeout(progressTimer)
    }
    
    console.error('AI API调用失败:', error)
    
    // 根据错误类型提供不同的解决建议
     let errorContent = `抱歉，AI服务调用失败：${error.message}\n\n`
     
     if (error.message.includes('超时') || error.message.includes('网络') || error.message.includes('timeout')) {
       // 检测网络连接状态
       const isOnline = navigator.onLine
       const connectionType = (navigator as any).connection?.effectiveType || '未知'
       
       errorContent += `🌐 网络诊断信息：\n` +
         `• 网络状态: ${isOnline ? '已连接' : '离线'}\n` +
         `• 连接类型: ${connectionType}\n` +
         `• 响应时间: ${responseTime}ms\n\n` +
         `💡 网络问题解决建议：\n` +
         `1. 检查网络连接是否稳定\n` +
         `2. 尝试切换网络环境（WiFi/移动数据）\n` +
         `3. 检查防火墙或代理设置\n` +
         `4. 如果使用VPN，尝试关闭后重试\n` +
         `5. 稍后重试，DeepSeek服务可能暂时繁忙\n` +
         `6. 检查是否能正常访问其他网站`
     } else if (error.message.includes('API') || error.message.includes('密钥')) {
       errorContent += `🔑 API配置问题：\n` +
         `1. 检查API密钥是否正确\n` +
         `2. 确认API密钥未过期\n` +
         `3. 验证账户余额是否充足\n` +
         `4. 重新保存API设置`
     } else if (error.message.includes('频繁')) {
       errorContent += `⏰ 请求限制：\n` +
         `1. 请稍等片刻后重试\n` +
         `2. 降低发送消息的频率\n` +
         `3. 检查API使用配额`
     } else {
       errorContent += `🔧 通用解决方案：\n` +
         `1. 刷新页面重试\n` +
         `2. 检查API服务状态\n` +
         `3. 联系技术支持`
     }
    
    // 添加错误消息
    const errorMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: errorContent,
      timestamp: Date.now() + 1
    }
    
    currentChat.value!.messages.push(errorMessage)
    saveToStorage()
    scrollToBottom()
    
    // 显示简短的错误提示
    if (error.message.includes('超时') || error.message.includes('网络')) {
      ElMessage.error('网络连接超时，请检查网络后重试')
    } else {
      ElMessage.error(error.message || 'AI服务调用失败')
    }
  } finally {
    isLoading.value = false
  }
 }

const addNewLine = () => {
  inputMessage.value += '\n'
}

// 页面切换处理
const handlePageChange = (value: string) => {
  if (value === 'notes') {
    router.push('/notes')
  } else if (value === 'todos') {
    router.push('/todos')
  } else if (value === 'pomodoro') {
    router.push('/pomodoro')
  } else if (value === 'projects') {
    router.push('/projects')
  } else if (value === 'chat') {
    // 已经在当前页面，不需要跳转
    return
  }
}

// 打开设置页面
const openSettings = () => {
  router.push('/settings')
}



const getModelLabel = (modelValue: string) => {
  const model = availableModels.value.find(m => m.value === modelValue)
  return model?.label || modelValue
}

const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

// 本地存储
const STORAGE_KEY = 'ai-chat-data'

const saveToStorage = () => {
  const data = {
    chatList: chatList.value,
    currentChatId: currentChatId.value,
    selectedModel: selectedModel.value
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

const loadFromStorage = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const data = JSON.parse(stored)
      chatList.value = data.chatList || []
      currentChatId.value = data.currentChatId || null
      selectedModel.value = data.selectedModel || 'deepseek-chat'
    } else {
      selectedModel.value = 'deepseek-chat'
    }
  } catch (error) {
    console.error('加载数据失败:', error)
    selectedModel.value = 'deepseek-chat'
  }
}

// 组件挂载时加载数据
onMounted(async () => {
  // 确保store数据已加载
  await notesStore.loadFromStorage()
  
  // 加载聊天数据
  loadFromStorage()
  
  console.log('ChatPage加载完成，API Key状态:', {
    hasApiKey: !!notesStore.settings.aiApiKey,
    keyLength: notesStore.settings.aiApiKey?.length || 0
  })
})
</script>

<style scoped>
.chat-page {
  display: flex;
  height: 100vh;
  background: #f7f7f8;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
}

/* 左侧边栏 */
.sidebar {
  width: 260px;
  background: #202123;
  color: white;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #4d4d4f;
}

.new-chat-section {
  padding: 12px;
  border-bottom: 1px solid #4d4d4f;
}

.new-chat-btn {
  width: 100%;
  background: transparent;
  border: 1px solid #4d4d4f;
  color: white;
  border-radius: 6px;
  padding: 12px;
  font-size: 14px;
  transition: all 0.2s;
}

.new-chat-btn:hover {
  background: #40414f;
  border-color: #565869;
}

.chat-history {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.history-title {
  padding: 8px 16px;
  font-size: 12px;
  color: #8e8ea0;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.chat-list {
  padding: 0 8px;
}

.chat-item {
  display: flex;
  flex-direction: column;
  padding: 12px 8px;
  margin: 2px 0;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
  group: hover;
}

.chat-item:hover {
  background: #2a2b32;
}

.chat-item.active {
  background: #343541;
}

.chat-title {
  font-size: 14px;
  color: #ececf1;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-model {
  font-size: 11px;
  color: #8e8ea0;
}

.delete-btn {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  opacity: 0;
  color: #8e8ea0;
  padding: 4px;
  transition: all 0.2s;
}

.chat-item:hover .delete-btn {
  opacity: 1;
}

.delete-btn:hover {
  color: #ff6b6b;
  background: rgba(255, 107, 107, 0.1);
}

.empty-history {
  text-align: center;
  padding: 40px 20px;
  color: #8e8ea0;
}

.empty-history .el-icon {
  font-size: 32px;
  margin-bottom: 12px;
  opacity: 0.5;
}

.empty-history p {
  font-size: 13px;
  margin: 0;
}

/* 主对话区域 */
.main-chat {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: white;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e5e5;
  background: white;
  gap: 20px;
}

.page-navigation {
  display: flex;
  align-items: center;
}

.page-toggle {
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 2px;
}

:deep(.page-toggle .el-segmented__item) {
  font-size: 13px;
  color: #6b7280;
  padding: 8px 16px;
  border-radius: 6px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 6px;
}

:deep(.page-toggle .el-segmented__item.is-selected) {
  background: #10a37f;
  color: white;
  box-shadow: 0 2px 8px rgba(16, 163, 127, 0.3);
}

:deep(.page-toggle .el-segmented__item:hover:not(.is-selected)) {
  background-color: rgba(107, 114, 128, 0.1);
  color: #374151;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.model-selector {
  display: flex;
  align-items: center;
}

.settings-btn {
  background: #f5f5f5;
  border-color: #d1d5db;
  color: #6b7280;
  transition: all 0.3s ease;
}



.settings-btn:hover {
  background: #10a37f;
  border-color: #10a37f;
  color: white;
  transform: rotate(90deg);
}

.model-select {
  width: 280px;
}

:deep(.model-select .el-input__wrapper) {
  border-radius: 8px;
  border: 1px solid #d1d5db;
  box-shadow: none;
}

:deep(.model-select .el-input__wrapper:hover) {
  border-color: #9ca3af;
}

.model-option {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.model-name {
  font-weight: 500;
  color: #111827;
}

.model-desc {
  font-size: 12px;
  color: #6b7280;
}

/* 消息区域 */
.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 0;
}

.welcome-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px;
}

.welcome-content {
  text-align: center;
  max-width: 500px;
}

.welcome-icon {
  font-size: 64px;
  color: #d1d5db;
  margin-bottom: 24px;
}

.welcome-title {
  font-size: 32px;
  font-weight: 600;
  color: #111827;
  margin: 0 0 12px 0;
}

.welcome-subtitle {
  font-size: 16px;
  color: #6b7280;
  margin: 0 0 24px 0;
  line-height: 1.5;
}

.model-info {
  display: inline-block;
  padding: 8px 16px;
  background: #f3f4f6;
  border-radius: 20px;
  font-size: 14px;
  color: #374151;
}

.welcome-tips {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tip-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  font-size: 14px;
  color: #6b7280;
}

.tip-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.messages-list {
  padding: 20px 0;
}

.message {
  display: flex;
  padding: 20px;
  gap: 16px;
  max-width: none;
}

.message.user {
  background: #f7f7f8;
}

.message.assistant {
  background: white;
  border-top: 1px solid #e5e5e5;
  border-bottom: 1px solid #e5e5e5;
}

.message-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 16px;
}

.message.user .message-avatar {
  background: #10a37f;
  color: white;
}

.message.assistant .message-avatar {
  background: #ab68ff;
  color: white;
}

.message-content {
  flex: 1;
  min-width: 0;
}

.message-text {
  font-size: 16px;
  line-height: 1.6;
  color: #374151;
  white-space: pre-wrap;
  word-wrap: break-word;
}

.message-time {
  font-size: 12px;
  color: #9ca3af;
  margin-top: 8px;
}

/* 输入区域 */
.input-area {
  padding: 20px;
  border-top: 1px solid #e5e5e5;
  background: white;
}

.input-container {
  display: flex;
  gap: 12px;
  align-items: flex-end;
  max-width: 800px;
  margin: 0 auto;
}

.message-input {
  flex: 1;
}

:deep(.message-input .el-textarea__inner) {
  border-radius: 12px;
  border: 1px solid #d1d5db;
  padding: 12px 16px;
  font-size: 16px;
  line-height: 1.5;
  resize: none;
  min-height: 24px;
  max-height: 120px;
  box-shadow: none;
}

:deep(.message-input .el-textarea__inner:focus) {
  border-color: #10a37f;
  box-shadow: 0 0 0 1px #10a37f;
}

:deep(.message-input .el-textarea__inner:disabled) {
  background: #f9fafb;
  color: #9ca3af;
}

.send-btn {
  background: #10a37f;
  border-color: #10a37f;
  border-radius: 8px;
  padding: 8px 16px;
  height: auto;
}

.send-btn:hover:not(:disabled) {
  background: #0d8f6c;
  border-color: #0d8f6c;
}

.send-btn:disabled {
  background: #d1d5db;
  border-color: #d1d5db;
  color: #9ca3af;
}

.input-hint {
  text-align: center;
  font-size: 12px;
  color: #9ca3af;
  margin-top: 8px;
}

/* 滚动条样式 */
.chat-history::-webkit-scrollbar,
.messages-container::-webkit-scrollbar {
  width: 4px;
}

.chat-history::-webkit-scrollbar-track,
.messages-container::-webkit-scrollbar-track {
  background: transparent;
}

.chat-history::-webkit-scrollbar-thumb {
  background: #4d4d4f;
  border-radius: 2px;
}

.messages-container::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 2px;
}

.chat-history::-webkit-scrollbar-thumb:hover,
.messages-container::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .sidebar {
    width: 240px;
  }
  
  .message {
    padding: 16px 12px;
    gap: 12px;
  }
  
  .input-area {
    padding: 16px 12px;
  }
  
  .chat-header {
    padding: 12px 16px;
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
  
  .header-right {
    flex-direction: column;
    gap: 8px;
  }
  
  .page-navigation {
    justify-content: center;
  }
  
  .model-selector {
    justify-content: center;
  }
  
  .model-select {
    width: 100%;
  }
  
  .settings-btn {
    align-self: center;
  }
}

@media (max-width: 640px) {
  .chat-page {
    flex-direction: column;
  }
  
  .sidebar {
    width: 100%;
    height: 200px;
    border-right: none;
    border-bottom: 1px solid #4d4d4f;
  }
  
  .chat-history {
    flex-direction: row;
    overflow-x: auto;
    overflow-y: hidden;
  }
  
  .chat-list {
    display: flex;
    gap: 8px;
    padding: 8px;
  }
  
  .chat-item {
    min-width: 120px;
    flex-shrink: 0;
  }
}


</style>