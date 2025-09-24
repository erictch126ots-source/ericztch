<template>
  <div class="message-bubble" :class="messageClass">
    <div class="message-content">
      <!-- 用户消息 -->
      <div v-if="message.role === 'user'" class="user-message">
        <div class="message-text" v-html="formattedContent"></div>
        <div class="message-time">{{ formatTime(message.createdAt) }}</div>
      </div>
      
      <!-- AI消息 -->
      <div v-else class="assistant-message">
        <div class="ai-avatar">
          <el-icon><Avatar /></el-icon>
        </div>
        <div class="ai-content">
          <div class="message-text" v-html="formattedContent"></div>
          <div class="message-actions">
            <div class="message-time">{{ formatTime(message.createdAt) }}</div>
            <div class="action-buttons">
              <el-button 
                type="text" 
                @click="copyMessage"
                class="action-btn"
                title="复制消息"
              >
                <el-icon><DocumentCopy /></el-icon>
              </el-button>
              <el-button 
                type="text" 
                @click="regenerateMessage"
                class="action-btn"
                title="重新生成"
              >
                <el-icon><Refresh /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Avatar, DocumentCopy, Refresh } from '@element-plus/icons-vue'
import type { Message as ChatMessage } from '@/types/note'

interface Props {
  message: ChatMessage
}

interface Emits {
  regenerate: [messageId: string]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 计算属性
const messageClass = computed(() => {
  return {
    'user-bubble': props.message.role === 'user',
    'assistant-bubble': props.message.role === 'assistant'
  }
})

const formattedContent = computed(() => {
  let content = props.message.content
  
  // 处理代码块
  content = content.replace(/```([\s\S]*?)```/g, '<pre class="code-block"><code>$1</code></pre>')
  
  // 处理行内代码
  content = content.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
  
  // 处理换行
  content = content.replace(/\n/g, '<br>')
  
  // 处理加粗
  content = content.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  
  // 处理斜体
  content = content.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  
  return content
})

// 方法
const formatTime = (timeString: string): string => {
  const time = new Date(timeString)
  return time.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const copyMessage = async () => {
  try {
    await navigator.clipboard.writeText(props.message.content)
    ElMessage.success('消息已复制到剪贴板')
  } catch (error) {
    ElMessage.error('复制失败')
  }
}

const regenerateMessage = () => {
  emit('regenerate', props.message.id)
}
</script>

<style scoped>
.message-bubble {
  width: 100%;
  margin-bottom: 16px;
  font-family: '楷体', 'KaiTi', serif;
}

.message-content {
  display: flex;
  width: 100%;
}

/* 用户消息样式 */
.user-bubble .message-content {
  justify-content: flex-end;
}

.user-message {
  max-width: 70%;
  background: linear-gradient(135deg, #6c757d, #5a6268);
  color: white;
  padding: 12px 16px;
  border-radius: 18px 18px 4px 18px;
  box-shadow: 0 2px 8px rgba(108, 117, 125, 0.2);
  position: relative;
}

.user-message::after {
  content: '';
  position: absolute;
  bottom: 0;
  right: -6px;
  width: 0;
  height: 0;
  border-left: 6px solid #5a6268;
  border-bottom: 6px solid transparent;
}

/* AI消息样式 */
.assistant-bubble .message-content {
  justify-content: flex-start;
  align-items: flex-start;
}

.assistant-message {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  max-width: 85%;
}

.ai-avatar {
  width: 32px;
  height: 32px;
  background: linear-gradient(135deg, rgba(108, 117, 125, 0.1), rgba(173, 181, 189, 0.1));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6c757d;
  font-size: 16px;
  flex-shrink: 0;
  margin-top: 2px;
}

.ai-content {
  flex: 1;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(248, 249, 250, 0.9));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 18px 18px 18px 4px;
  padding: 12px 16px;
  backdrop-filter: blur(5px);
  box-shadow: 0 2px 8px rgba(108, 117, 125, 0.1);
  position: relative;
}

.ai-content::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: -6px;
  width: 0;
  height: 0;
  border-right: 6px solid rgba(248, 249, 250, 0.9);
  border-bottom: 6px solid transparent;
}

/* 消息文本样式 */
.message-text {
  line-height: 1.6;
  word-wrap: break-word;
  font-size: 14px;
}

.user-message .message-text {
  color: white;
}

.assistant-message .message-text {
  color: #495057;
}

/* 代码样式 */
:deep(.code-block) {
  background: rgba(108, 117, 125, 0.1);
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 6px;
  padding: 12px;
  margin: 8px 0;
  overflow-x: auto;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.4;
}

:deep(.inline-code) {
  background: rgba(108, 117, 125, 0.1);
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 3px;
  padding: 2px 4px;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
}

.user-message :deep(.code-block),
.user-message :deep(.inline-code) {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  color: rgba(255, 255, 255, 0.9);
}

/* 消息操作区域 */
.message-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(108, 117, 125, 0.1);
}

.message-time {
  font-size: 11px;
  color: #adb5bd;
}

.user-message .message-time {
  color: rgba(255, 255, 255, 0.7);
  text-align: right;
  margin-top: 4px;
}

.action-buttons {
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.assistant-message:hover .action-buttons {
  opacity: 1;
}

.action-btn {
  padding: 4px;
  color: #6c757d;
  font-size: 12px;
  border-radius: 4px;
  transition: all 0.2s;
}

.action-btn:hover {
  background-color: rgba(108, 117, 125, 0.1);
  color: #495057;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .user-message,
  .assistant-message {
    max-width: 90%;
  }
  
  .ai-avatar {
    width: 28px;
    height: 28px;
    font-size: 14px;
  }
  
  .message-text {
    font-size: 13px;
  }
  
  .action-buttons {
    opacity: 1;
  }
}

@media (max-width: 480px) {
  .user-message,
  .assistant-message {
    max-width: 95%;
  }
  
  .assistant-message {
    gap: 8px;
  }
  
  .ai-content {
    padding: 10px 12px;
  }
  
  .user-message {
    padding: 10px 12px;
  }
}

/* 动画效果 */
.message-bubble {
  animation: messageSlideIn 0.3s ease-out;
}

@keyframes messageSlideIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 文本选择样式 */
.message-text ::selection {
  background: rgba(108, 117, 125, 0.2);
}

.user-message .message-text ::selection {
  background: rgba(255, 255, 255, 0.3);
}
</style>