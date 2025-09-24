<template>
  <el-drawer
    v-model="drawerVisible"
    title="灵识仙法·智慧助手"
    direction="rtl"
    size="400px"
    @close="$emit('close')"
  >
    <div class="ai-panel">
      <!-- AI任务选择 -->
      <div class="task-section">
        <h4>择选仙法</h4>
        <div class="task-grid">
          <div
            v-for="task in aiTasks"
            :key="task.id"
            class="task-item"
            :class="{ active: selectedTask === task.id }"
            @click="selectTask(task.id)"
          >
            <el-icon class="task-icon">
              <component :is="getTaskIcon(task.id)" />
            </el-icon>
            <span class="task-name">{{ task.name }}</span>
          </div>
        </div>
      </div>

      <!-- 输入区域 -->
      <div class="input-section">
        <h4>{{ getTaskDescription() }}</h4>
        <el-input
          v-if="props.selectedText"
          :model-value="props.selectedText"
          type="textarea"
          :rows="3"
          readonly
          class="selected-text"
        />
        <el-input
          v-model="userInput"
          type="textarea"
          :placeholder="getInputPlaceholder()"
          :rows="4"
          class="user-input"
        />
      </div>

      <!-- 操作按钮 -->
      <div class="action-section">
        <el-button
          type="primary"
          @click="processAI"
          :loading="processing"
          :disabled="!canProcess"
          class="process-btn"
        >
          <el-icon><MagicStick /></el-icon>
          {{ processing ? '施法中...' : '施展仙法' }}
        </el-button>
      </div>

      <!-- 结果显示 -->
      <div v-if="aiResult" class="result-section">
        <h4>仙法成果</h4>
        <div class="result-content">
          <el-input
            v-model="aiResult"
            type="textarea"
            :rows="8"
            readonly
            class="result-textarea"
          />
        </div>
        <div class="result-actions">
          <el-button @click="copyResult">
            <el-icon><CopyDocument /></el-icon>
            拷录成果
          </el-button>
          <el-button 
            type="primary" 
            @click="applyResult"
          >
            <el-icon><Check /></el-icon>
            录入典籍
          </el-button>
        </div>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  MagicStick,
  CopyDocument,
  Check,
  EditPen,
  Document,
  ChatLineRound,
  Sunny,
  List,
  TrendCharts,
  Guide,
  Promotion,
  QuestionFilled
} from '@element-plus/icons-vue'
import { aiApiClient, AI_TASKS, type AITask } from '@/services/aiApi'
import { useLocalNotesStore } from '@/stores/localNotes'

interface Props {
  visible: boolean
  selectedText?: string
}

interface Emits {
  close: []
  applyResult: [result: string, replaceSelection?: boolean]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()
const notesStore = useLocalNotesStore()

// 响应式数据
const drawerVisible = ref(false)
const aiTasks = ref<AITask[]>(AI_TASKS)
const selectedTask = ref('')
const userInput = ref('')
const aiResult = ref('')
const processing = ref(false)

// 计算属性
const canProcess = computed(() => {
  return selectedTask.value && (userInput.value.trim() || props.selectedText)
})

// 监听visible变化
watch(
  () => props.visible,
  (newVal) => {
    drawerVisible.value = newVal
    if (newVal) {
      // 重置状态
      aiResult.value = ''
      if (!selectedTask.value) {
        selectedTask.value = 'continue_writing'
      }
    }
  },
  { immediate: true }
)

// 获取任务图标
const getTaskIcon = (taskId: string) => {
  const iconMap: Record<string, any> = {
    continue_writing: EditPen,
    polish: Document,
    grammar_check: Document,
    tone_adjustment: ChatLineRound,
    summarize: List,
    extract_points: List,
    strategy_advice: TrendCharts,
    outline_generation: Guide,
    creative_inspiration: Sunny,
    qa: QuestionFilled
  }
  return iconMap[taskId] || MagicStick
}

// 获取任务描述
const getTaskDescription = () => {
  const task = aiTasks.value.find(t => t.id === selectedTask.value)
  return task?.description || '请选择AI功能'
}

// 获取输入提示
const getInputPlaceholder = () => {
  const placeholders: Record<string, string> = {
    polish: '描述你希望的润色风格（如：正式、活泼、专业等）...',
    expand: '描述扩写的方向或重点...',
    summarize: '指定摘要长度或重点...',
    translate: '指定目标语言（如：英文、日文等）...',
    ideas: '描述你的创作主题或方向...',
    suggestions: '描述你希望获得的建议类型...'
  }
  return placeholders[selectedTask.value] || '输入相关内容...'
}

// 选择任务
const selectTask = (taskId: string) => {
  selectedTask.value = taskId
  aiResult.value = '' // 清除之前的结果
}

// 处理AI请求
const processAI = async () => {
  if (!canProcess.value) return
  
  // 检查API Key
  if (!notesStore.settings.aiApiKey) {
    ElMessage.error('请先在设置中配置AI API Key')
    return
  }
  
  processing.value = true
  try {
    // 设置API Key
    aiApiClient.setApiKey(notesStore.settings.aiApiKey)
    
    const content = props.selectedText || userInput.value
    const temperature = notesStore.settings.aiTemperature || 0.7
    
    let result = ''
    
    switch (selectedTask.value) {
      case 'polish':
        result = await aiApiClient.polishText(content, temperature)
        break
      case 'expand':
        result = await aiApiClient.expandText(content, temperature)
        break
      case 'summarize':
        result = await aiApiClient.summarizeText(content, temperature)
        break
      case 'translate':
        const targetLang = userInput.value || '英文'
        result = await aiApiClient.translateText(content, targetLang, temperature)
        break
      case 'ideas':
        const topic = content || userInput.value
        result = await aiApiClient.generateIdeas(topic, temperature)
        break
      case 'suggestions':
         result = await aiApiClient.getWritingSuggestions(content, temperature)
         break
       case 'decompose':
         const subtasks = await aiApiClient.decomposeTask(content, temperature)
         if (subtasks.length > 0) {
           result = `已为您分解出${subtasks.length}个子任务：\n\n${subtasks.map((task, index) => `${index + 1}. ${task}`).join('\n')}`
           // 如果有选中文本且在笔记编辑页面，可以考虑直接创建待办事项
           // 这里暂时只显示结果，具体的待办事项创建由TodoPanel处理
         } else {
           result = '抱歉，无法为该任务生成有效的分解方案，请尝试提供更具体的任务描述。'
         }
         break
       default:
         throw new Error('未知的AI任务类型')
     }
    
    aiResult.value = result
    ElMessage.success('AI处理完成')
  } catch (error: any) {
    ElMessage.error(error.message || 'AI处理失败，请稍后重试')
    console.error('AI处理错误:', error)
  } finally {
    processing.value = false
  }
}

// 复制结果
const copyResult = async () => {
  try {
    await navigator.clipboard.writeText(aiResult.value)
    ElMessage.success('已复制到剪贴板')
  } catch (error) {
    ElMessage.error('复制失败')
  }
}

// 应用结果
const applyResult = () => {
  emit('applyResult', aiResult.value, !!props.selectedText)
  ElMessage.success('已应用到笔记')
}

// 组件挂载时初始化
onMounted(() => {
  // AI任务已通过AI_TASKS常量初始化
})
</script>

<style scoped>
.ai-panel {
  padding: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.task-section h4,
.input-section h4,
.result-section h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.task-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.task-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 8px;
  border: 1px solid #e6e6e6;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  background-color: #fff;
}

.task-item:hover {
  border-color: #409eff;
  background-color: #f0f9ff;
}

.task-item.active {
  border-color: #409eff;
  background-color: #e6f7ff;
  color: #409eff;
}

.task-icon {
  font-size: 20px;
  margin-bottom: 4px;
}

.task-name {
  font-size: 12px;
  text-align: center;
}

.input-section {
  flex: 1;
}

.selected-text {
  margin-bottom: 12px;
}

.selected-text :deep(.el-textarea__inner) {
  background-color: #f5f7fa;
  border-color: #409eff;
}

.user-input :deep(.el-textarea__inner) {
  resize: none;
}

.action-section {
  margin: 20px 0;
}

.process-btn {
  width: 100%;
}

.result-section {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.result-content {
  flex: 1;
  margin-bottom: 12px;
}

.result-textarea :deep(.el-textarea__inner) {
  background-color: #f9f9f9;
  resize: none;
}

.result-actions {
  display: flex;
  gap: 8px;
}

.result-actions .el-button {
  flex: 1;
}
</style>