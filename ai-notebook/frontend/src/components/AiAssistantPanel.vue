<template>
  <div class="ai-assistant-panel">
    <!-- 消息历史区域 -->
    <div class="messages-container" ref="messagesContainer">
      <div v-if="messages.length === 0" class="empty-state">
        <el-icon class="empty-icon"><ChatDotRound /></el-icon>
        <p>您可以向AI助手询问关于项目管理的问题</p>
        <p class="suggestions">例如：</p>
        <div class="suggestion-chips">
          <div 
            v-for="(suggestion, index) in suggestions" 
            :key="index"
            class="suggestion-chip"
            @click="sendMessage(suggestion)"
          >
            {{ suggestion }}
          </div>
        </div>
      </div>
      
      <div v-else class="message-list">
        <div 
          v-for="(message, index) in messages" 
          :key="index"
          :class="['message', message.role === 'user' ? 'user-message' : 'assistant-message']"
        >
          <div class="message-avatar">
            <el-avatar 
              :icon="message.role === 'user' ? User : ChatDotRound"
              :size="32"
              :class="message.role === 'user' ? 'user-avatar' : 'assistant-avatar'"
            />
          </div>
          <div class="message-content">
            <div class="message-text" v-html="formatMessage(message.content)"></div>
            <div class="message-time">{{ formatTime(message.timestamp) }}</div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 输入区域 -->
    <div class="input-container">
      <el-input
        v-model="inputMessage"
        type="textarea"
        :rows="2"
        placeholder="输入您的问题..."
        resize="none"
        @keydown.enter.prevent="handleEnterPress"
        class="message-input"
      />
      <el-button 
        type="primary" 
        :icon="Promotion"
        :disabled="!inputMessage.trim() || sending"
        @click="handleSendMessage"
        class="send-button"
      >
        {{ sending ? '发送中...' : '发送' }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, watch } from 'vue'
import { ChatDotRound, User, Promotion } from '@element-plus/icons-vue'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

// 定义消息类型
interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

// 定义组件属性
const props = defineProps<{
  context?: string
}>()

// 定义组件事件
const emit = defineEmits<{
  (e: 'send-message', message: string): void
}>()

// 响应式数据
const messages = ref<Message[]>([])
const inputMessage = ref('')
const sending = ref(false)
const messagesContainer = ref<HTMLElement | null>(null)

// 建议问题列表
const suggestions = [
  '如何分解复杂任务？',
  '项目进度落后怎么办？',
  '如何提高团队协作效率？',
  '帮我制定项目计划'
]

// 监听上下文变化
watch(() => props.context, (newContext) => {
  if (newContext) {
    // 清空之前的消息
    messages.value = []
    
    // 添加用户消息
    messages.value.push({
      role: 'user',
      content: newContext,
      timestamp: Date.now()
    })
    
    // 模拟AI回复
    simulateAiResponse(newContext)
  }
}, { immediate: true })

// 处理回车键按下
const handleEnterPress = (e: KeyboardEvent) => {
  // 如果按下Shift+Enter，则插入换行
  if (e.shiftKey) return
  
  // 否则发送消息
  handleSendMessage()
}

// 处理发送消息
const handleSendMessage = () => {
  if (!inputMessage.value.trim() || sending.value) return
  
  // 发送消息
  sendMessage(inputMessage.value)
  
  // 清空输入框
  inputMessage.value = ''
}

// 发送消息
const sendMessage = (content: string) => {
  // 添加用户消息
  messages.value.push({
    role: 'user',
    content,
    timestamp: Date.now()
  })
  
  // 触发事件
  emit('send-message', content)
  
  // 滚动到底部
  scrollToBottom()
  
  // 模拟AI回复
  simulateAiResponse(content)
}

// 模拟AI回复
const simulateAiResponse = async (userMessage: string) => {
  sending.value = true
  
  // 模拟延迟
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  // 根据用户消息生成回复
  let response = ''
  
  if (userMessage.includes('分解')) {
    response = `### 任务分解的最佳实践

1. **自上而下分解**：从大目标开始，逐步分解为可管理的小任务
2. **SMART原则**：确保每个子任务是具体的、可衡量的、可达成的、相关的、有时限的
3. **粒度控制**：子任务应该足够小，通常可以在几小时或一天内完成
4. **依赖关系**：明确标注任务之间的依赖关系，确定执行顺序
5. **责任分配**：为每个任务分配明确的负责人

你可以使用项目管理工具中的"分解"功能，AI会帮助你自动分解复杂任务。`
  } else if (userMessage.includes('进度落后')) {
    response = `### 项目进度落后的应对策略

1. **分析原因**：找出导致进度落后的根本原因
2. **调整范围**：考虑是否可以调整项目范围，优先完成核心功能
3. **资源重分配**：为关键路径上的任务分配更多资源
4. **并行工作**：识别可以并行进行的任务
5. **沟通透明**：及时与相关方沟通进度问题和解决方案
6. **制定恢复计划**：设定明确的里程碑和检查点

记得使用项目报告功能，它可以帮助你直观地看到项目进度和潜在问题。`
  } else if (userMessage.includes('协作')) {
    response = `### 提高团队协作效率的方法

1. **明确目标**：确保每个团队成员都理解项目目标和自己的职责
2. **定期会议**：举行简短的站会，同步进度和解决问题
3. **工具整合**：使用统一的项目管理和沟通工具
4. **文档共享**：建立知识库，共享重要信息和决策
5. **反馈机制**：建立定期反馈机制，及时调整工作方式
6. **庆祝成功**：认可和庆祝团队的成就，提高士气

你可以使用我们的项目管理功能来分配任务、跟踪进度，并保持团队同步。`
  } else if (userMessage.includes('计划')) {
    response = `### 项目计划制定步骤

1. **定义目标**：明确项目的具体目标和成功标准
2. **确定范围**：定义项目的边界和交付物
3. **分解任务**：将项目分解为可管理的工作包和任务
4. **估算时间**：为每个任务估算所需时间
5. **确定依赖**：识别任务之间的依赖关系
6. **分配资源**：为任务分配人员和其他资源
7. **制定时间表**：创建项目时间线和里程碑
8. **风险评估**：识别潜在风险并制定应对策略

使用我们的项目创建功能，你可以快速设置项目目标，AI将帮助你生成初步的任务分解。`
  } else {
    response = `我理解你的问题是关于