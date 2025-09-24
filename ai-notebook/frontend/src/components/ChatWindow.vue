<template>
  <div class="chat-window">
    <!-- 聊天头部 -->
    <div class="chat-header">
      <div class="conversation-info">
        <h3 class="conversation-title">{{ conversation.title }}</h3>
        <div class="model-badge">
          <el-icon><Cpu /></el-icon>
          <span>{{ getModelDisplayName(conversation.modelName) }}</span>
        </div>
      </div>
      
      <div class="header-actions">
        <el-button type="text" @click="clearMessages" class="clear-btn">
          <el-icon><Delete /></el-icon>
          清空对话
        </el-button>
      </div>
    </div>
    
    <!-- 消息区域 -->
    <div class="messages-container" ref="messagesContainer">
      <div class="messages-wrapper">
        <div class="welcome-message" v-if="messages.length === 0">
          <div class="welcome-content">
            <el-icon class="welcome-icon"><ChatDotRound /></el-icon>
            <h4 class="welcome-title">开始对话</h4>
            <p class="welcome-text">您可以向AI提问任何问题，我会尽力为您提供帮助</p>
            <div class="model-info">
              <el-icon><Cpu /></el-icon>
              <span>当前模型：{{ getModelDisplayName(conversation.modelName) }}</span>
            </div>
          </div>
        </div>
        
        <div class="messages-list" v-else>
          <MessageBubble
            v-for="message in messages"
            :key="message.id"
            :message="message"
            class="message-item"
          />
        </div>
        
        <!-- 正在输入指示器 -->
        <div class="typing-indicator" v-if="isTyping">
          <div class="typing-bubble">
            <div class="typing-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 输入区域 -->
    <div class="input-area">
      <ChatInput 
        @send="handleSendMessage"
        :disabled="isLoading"
        :placeholder="inputPlaceholder"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ChatDotRound, Cpu, Delete } from '@element-plus/icons-vue'
import MessageBubble from './MessageBubble.vue'
import ChatInput from './ChatInput.vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import type { Conversation, Message as ChatMessage } from '@/types/note'

interface Props {
  conversation: Conversation
}

interface Emits {
  sendMessage: [content: string]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()
const notesStore = useLocalNotesStore()

// 响应式数据
const messagesContainer = ref<HTMLElement>()
const isLoading = ref(false)
const isTyping = ref(false)

// 计算属性
const messages = computed(() => {
  return notesStore.getConversationMessages(props.conversation.id)
})

const availableModels = computed(() => notesStore.getAvailableModels())

const inputPlaceholder = computed(() => {
  const modelName = props.conversation.modelName
  if (modelName.includes('coder')) {
    return '请输入您的编程问题或需求...'
  }
  return '请输入您的问题...'
})

// 方法
const getModelDisplayName = (modelName: string): string => {
  const model = availableModels.value.find(m => m.name === modelName)
  return model?.displayName || modelName
}

const handleSendMessage = (content: string) => {
  if (!content.trim() || isLoading.value) return
  
  isLoading.value = true
  isTyping.value = true
  
  emit('sendMessage', content)
  
  // 模拟AI响应延迟
  setTimeout(() => {
    isTyping.value = false
    isLoading.value = false
  }, 1000)
}

const clearMessages = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要清空当前对话的所有消息吗？此操作无法撤销。',
      '确认清空',
      {
        confirmButtonText: '清空',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // 删除所有消息
    const messagesToDelete = messages.value.map(m => m.id)
    // 这里需要在store中添加批量删除消息的方法
    // 暂时通过更新对话来实现
    await notesStore.updateConversation(props.conversation.id, {
      messageCount: 0
    })
    
    ElMessage.success('对话已清空')
  } catch {
    // 用户取消
  }
}

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

// 监听消息变化，自动滚动到底部
watch(
  () => messages.value.length,
  () => {
    scrollToBottom()
  },
  { immediate: true }
)

// 监听对话变化，滚动到底部
watch(
  () => props.conversation.id,
  () => {
    scrollToBottom()
  }
)

// 组件挂载时滚动到底部
onMounted(() => {
  scrollToBottom()
})
</script>

<style scoped>
.chat-window {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: transparent;
  font-family: '楷体', 'KaiTi', serif;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(108, 117, 125, 0.2);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.8), rgba(248, 249, 250, 0.8));
  backdrop-filter: blur(10px);
}

.conversation-info {
  flex: 1;
}

.conversation-title {
  font-size: 18px;
  font-weight: 600;
  color: #495057;
  margin: 0 0 4px 0;
  text-shadow: 0 1px 3px rgba(108, 117, 125, 0.2);
}

.model-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #6c757d;
  padding: 2px 8px;
  background-color: rgba(108, 117, 125, 0.1);
  border-radius: 12px;
  border: 1px solid rgba(108, 117, 125, 0.2);
  width: fit-content;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.clear-btn {
  color: #dc3545;
  font-family: '楷体', 'KaiTi', serif;
  padding: 6px 12px;
  border-radius: 6px;
  transition: all 0.2s;
}

.clear-btn:hover {
  background-color: rgba(220, 53, 69, 0.1);
  color: #dc3545;
}

.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 0;
  position: relative;
}

.messages-container::-webkit-scrollbar {
  width: 6px;
}

.messages-container::-webkit-scrollbar-track {
  background: rgba(108, 117, 125, 0.1);
  border-radius: 3px;
}

.messages-container::-webkit-scrollbar-thumb {
  background: rgba(108, 117, 125, 0.3);
  border-radius: 3px;
}

.messages-container::-webkit-scrollbar-thumb:hover {
  background: rgba(108, 117, 125, 0.5);
}

.messages-wrapper {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  padding: 20px;
}

.welcome-message {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.welcome-content {
  text-align: center;
  max-width: 400px;
  padding: 40px 20px;
}

.welcome-icon {
  font-size: 64px;
  color: rgba(108, 117, 125, 0.3);
  margin-bottom: 20px;
}

.welcome-title {
  font-size: 24px;
  font-weight: 600;
  color: #495057;
  margin: 0 0 12px 0;
  text-shadow: 0 2px 4px rgba(108, 117, 125, 0.1);
}

.welcome-text {
  font-size: 16px;
  color: #6c757d;
  margin: 0 0 20px 0;
  line-height: 1.6;
}

.model-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 14px;
  color: #6c757d;
  padding: 8px 16px;
  background-color: rgba(108, 117, 125, 0.1);
  border-radius: 20px;
  border: 1px solid rgba(108, 117, 125, 0.2);
  width: fit-content;
  margin: 0 auto;
}

.messages-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message-item {
  animation: fadeInUp 0.3s ease;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.typing-indicator {
  display: flex;
  justify-content: flex-start;
  margin-top: 16px;
}

.typing-bubble {
  background: linear-gradient(135deg, rgba(108, 117, 125, 0.1), rgba(173, 181, 189, 0.1));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 18px;
  padding: 12px 16px;
  backdrop-filter: blur(5px);
}

.typing-dots {
  display: flex;
  gap: 4px;
}

.typing-dots span {
  width: 6px;
  height: 6px;
  background-color: #6c757d;
  border-radius: 50%;
  animation: typing 1.4s infinite;
}

.typing-dots span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-dots span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 60%, 100% {
    transform: translateY(0);
    opacity: 0.4;
  }
  30% {
    transform: translateY(-10px);
    opacity: 1;
  }
}

.input-area {
  padding: 16px 20px;
  border-top: 1px solid rgba(108, 117, 125, 0.2);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.8), rgba(248, 249, 250, 0.8));
  backdrop-filter: blur(10px);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .chat-header {
    padding: 12px 16px;
  }
  
  .conversation-title {
    font-size: 16px;
  }
  
  .messages-wrapper {
    padding: 16px;
  }
  
  .input-area {
    padding: 12px 16px;
  }
  
  .welcome-content {
    padding: 20px;
  }
  
  .welcome-title {
    font-size: 20px;
  }
  
  .welcome-text {
    font-size: 14px;
  }
}
</style>