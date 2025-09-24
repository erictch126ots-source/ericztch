<template>
  <div class="chat-input">
    <div class="input-container">
      <!-- 输入框 -->
      <div class="input-wrapper">
        <el-input
          ref="inputRef"
          v-model="inputText"
          type="textarea"
          :placeholder="placeholder"
          :disabled="disabled"
          :rows="inputRows"
          :maxlength="maxLength"
          resize="none"
          class="message-input"
          @keydown="handleKeydown"
          @input="handleInput"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        
        <!-- 字数统计 -->
        <div class="char-count" v-if="showCharCount">
          {{ inputText.length }}/{{ maxLength }}
        </div>
      </div>
      
      <!-- 发送按钮 -->
      <div class="send-button">
        <el-button
          type="primary"
          @click="handleSend"
          :disabled="!canSend"
          :loading="disabled"
          class="send-btn"
        >
          <el-icon v-if="!disabled"><Promotion /></el-icon>
          <span v-if="disabled">发送中...</span>
          <span v-else>发送</span>
        </el-button>
      </div>
    </div>
    
    <!-- 快捷提示 -->
    <div class="input-hints" v-if="showHints">
      <div class="hint-item">
        <el-icon><Key /></el-icon>
        <span>Ctrl + Enter 发送消息</span>
      </div>
      <div class="hint-item">
        <el-icon><Switch /></el-icon>
        <span>Shift + Enter 换行</span>
      </div>
    </div>
    
    <!-- 快速提示词 -->
    <div class="quick-prompts" v-if="showQuickPrompts && quickPrompts.length > 0">
      <div class="prompts-title">
        <el-icon><Lightning /></el-icon>
        <span>快速提示</span>
      </div>
      <div class="prompts-list">
        <el-button
          v-for="prompt in quickPrompts"
          :key="prompt.id"
          type="text"
          @click="usePrompt(prompt.text)"
          class="prompt-btn"
        >
          {{ prompt.text }}
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Promotion, Key, Switch, Lightning } from '@element-plus/icons-vue'

interface Props {
  placeholder?: string
  disabled?: boolean
  maxLength?: number
  showCharCount?: boolean
  showHints?: boolean
  showQuickPrompts?: boolean
}

interface Emits {
  send: [content: string]
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请输入您的问题...',
  disabled: false,
  maxLength: 2000,
  showCharCount: true,
  showHints: true,
  showQuickPrompts: true
})

const emit = defineEmits<Emits>()

// 响应式数据
const inputRef = ref()
const inputText = ref('')
const isFocused = ref(false)
const inputRows = ref(1)

// 快速提示词
const quickPrompts = ref([
  { id: 1, text: '请帮我解释一下...' },
  { id: 2, text: '如何实现...' },
  { id: 3, text: '请给我一些建议关于...' },
  { id: 4, text: '帮我分析一下...' },
  { id: 5, text: '请总结一下...' }
])

// 计算属性
const canSend = computed(() => {
  return inputText.value.trim().length > 0 && !props.disabled
})

// 方法
const handleInput = () => {
  // 自动调整输入框高度
  const lines = inputText.value.split('\n').length
  inputRows.value = Math.min(Math.max(lines, 1), 6)
}

const handleKeydown = (event: KeyboardEvent) => {
  // Ctrl + Enter 发送消息
  if (event.ctrlKey && event.key === 'Enter') {
    event.preventDefault()
    handleSend()
    return
  }
  
  // Shift + Enter 换行（默认行为，不需要处理）
  if (event.shiftKey && event.key === 'Enter') {
    return
  }
  
  // 单独的 Enter 在移动端发送，桌面端换行
  if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey) {
    // 在移动设备上直接发送
    if (window.innerWidth <= 768) {
      event.preventDefault()
      handleSend()
    }
    // 桌面端默认换行
  }
}

const handleSend = () => {
  if (!canSend.value) return
  
  const content = inputText.value.trim()
  if (content) {
    emit('send', content)
    inputText.value = ''
    inputRows.value = 1
    
    // 重新聚焦输入框
    nextTick(() => {
      inputRef.value?.focus()
    })
  }
}

const handleFocus = () => {
  isFocused.value = true
}

const handleBlur = () => {
  isFocused.value = false
}

const usePrompt = (promptText: string) => {
  inputText.value = promptText
  nextTick(() => {
    inputRef.value?.focus()
    // 将光标移到文本末尾
    const textarea = inputRef.value?.textarea || inputRef.value?.input
    if (textarea) {
      textarea.setSelectionRange(promptText.length, promptText.length)
    }
  })
}

// 监听输入变化，自动调整高度
watch(inputText, () => {
  handleInput()
})
</script>

<style scoped>
.chat-input {
  font-family: '楷体', 'KaiTi', serif;
}

.input-container {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  padding: 16px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(248, 249, 250, 0.9));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  box-shadow: 0 2px 8px rgba(108, 117, 125, 0.1);
  transition: all 0.3s ease;
}

.input-container:focus-within {
  border-color: rgba(108, 117, 125, 0.4);
  box-shadow: 0 4px 16px rgba(108, 117, 125, 0.15);
}

.input-wrapper {
  flex: 1;
  position: relative;
}

.message-input {
  border: none;
  background: transparent;
}

:deep(.message-input .el-textarea__inner) {
  border: none;
  background: transparent;
  box-shadow: none;
  padding: 0;
  font-family: '楷体', 'KaiTi', serif;
  font-size: 14px;
  line-height: 1.6;
  color: #495057;
  resize: none;
  min-height: 24px;
  max-height: 144px;
}

:deep(.message-input .el-textarea__inner:focus) {
  box-shadow: none;
}

:deep(.message-input .el-textarea__inner::placeholder) {
  color: #adb5bd;
  font-family: '楷体', 'KaiTi', serif;
}

.char-count {
  position: absolute;
  bottom: -20px;
  right: 0;
  font-size: 11px;
  color: #adb5bd;
  pointer-events: none;
}

.send-button {
  flex-shrink: 0;
}

.send-btn {
  padding: 8px 16px;
  border-radius: 8px;
  background: linear-gradient(135deg, #6c757d, #5a6268);
  border-color: #6c757d;
  font-family: '楷体', 'KaiTi', serif;
  font-size: 14px;
  transition: all 0.3s ease;
  min-width: 80px;
}

.send-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #5a6268, #495057);
  border-color: #5a6268;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(108, 117, 125, 0.2);
}

.send-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.input-hints {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin-top: 8px;
  padding: 0 16px;
}

.hint-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #adb5bd;
}

.quick-prompts {
  margin-top: 12px;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(108, 117, 125, 0.1);
  border-radius: 8px;
  backdrop-filter: blur(5px);
}

.prompts-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #6c757d;
  margin-bottom: 8px;
  font-weight: 500;
}

.prompts-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.prompt-btn {
  padding: 4px 8px;
  font-size: 12px;
  color: #6c757d;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 12px;
  font-family: '楷体', 'KaiTi', serif;
  transition: all 0.2s ease;
}

.prompt-btn:hover {
  color: #495057;
  background: rgba(108, 117, 125, 0.1);
  border-color: rgba(108, 117, 125, 0.3);
  transform: translateY(-1px);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .input-container {
    padding: 12px;
    gap: 8px;
  }
  
  .input-hints {
    flex-direction: column;
    gap: 8px;
    align-items: center;
  }
  
  .hint-item {
    font-size: 10px;
  }
  
  .send-btn {
    padding: 6px 12px;
    font-size: 13px;
    min-width: 60px;
  }
  
  .quick-prompts {
    padding: 8px 12px;
  }
  
  .prompts-list {
    gap: 6px;
  }
  
  .prompt-btn {
    padding: 3px 6px;
    font-size: 11px;
  }
}

@media (max-width: 480px) {
  .input-container {
    padding: 10px;
  }
  
  :deep(.message-input .el-textarea__inner) {
    font-size: 13px;
  }
  
  .send-btn {
    padding: 5px 10px;
    font-size: 12px;
    min-width: 50px;
  }
}

/* 动画效果 */
.input-container {
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 聚焦状态动画 */
.input-container:focus-within {
  animation: focusGlow 0.3s ease-out;
}

@keyframes focusGlow {
  0% {
    box-shadow: 0 2px 8px rgba(108, 117, 125, 0.1);
  }
  50% {
    box-shadow: 0 4px 20px rgba(108, 117, 125, 0.2);
  }
  100% {
    box-shadow: 0 4px 16px rgba(108, 117, 125, 0.15);
  }
}
</style>