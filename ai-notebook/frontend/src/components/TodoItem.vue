<template>
  <div class="todo-item" :class="{ 'completed': todo.isCompleted, 'overdue': isOverdue }">
    <!-- 左侧复选框和内容 -->
    <div class="todo-main">
      <el-checkbox 
        :model-value="todo.isCompleted"
        @change="handleToggle"
        class="todo-checkbox"
      />
      
      <div class="todo-content-wrapper">
        <div 
          class="todo-content"
          :class="{ 'completed-text': todo.isCompleted }"
          @click="startEdit"
          v-if="!isEditing"
        >
          {{ todo.content }}
        </div>
        
        <el-input
          v-else
          v-model="editContent"
          @blur="saveEdit"
          @keyup.enter="saveEdit"
          @keyup.escape="cancelEdit"
          ref="editInput"
          class="todo-edit-input"
        />
        
        <!-- 优先级和截止日期 -->
        <div class="todo-meta" v-if="!isEditing">
          <div class="priority-badge" :class="priorityClass">
            <el-icon><Flag /></el-icon>
            <span>{{ priorityText }}</span>
          </div>
          
          <div class="due-date" v-if="todo.dueDate" :class="{ 'overdue-date': isOverdue }">
            <el-icon><Calendar /></el-icon>
            <span>{{ formatDueDate }}</span>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 右侧操作按钮 -->
    <div class="todo-actions">
      <!-- 番茄钟按钮 -->
      <el-tooltip content="开始专注" placement="top">
        <el-button
          type="text"
          :icon="Timer"
          @click="startPomodoro"
          class="action-btn pomodoro-btn"
          :class="{ 'active': isActiveTimer }"
          v-if="!todo.isCompleted"
        >
          🍅
        </el-button>
      </el-tooltip>
      
      <!-- 番茄数显示 -->
      <div v-if="pomodoroCount > 0" class="pomodoro-count">
        <el-icon><Timer /></el-icon>
        <span>{{ pomodoroCount }}</span>
      </div>
      
      <!-- AI分解按钮 -->
      <el-tooltip content="AI智慧分解" placement="top">
        <el-button
          type="text"
          :icon="MagicStick"
          @click="handleAIDecompose"
          class="action-btn ai-btn"
          :loading="aiLoading"
          v-if="!todo.isCompleted"
        />
      </el-tooltip>
      
      <!-- 编辑按钮 -->
      <el-tooltip content="编辑事项" placement="top">
        <el-button
          type="text"
          :icon="EditPen"
          @click="showEditDialog"
          class="action-btn edit-btn"
        />
      </el-tooltip>
      
      <!-- 删除按钮 -->
      <el-tooltip content="删除事项" placement="top">
        <el-button
          type="text"
          :icon="Delete"
          @click="handleDelete"
          class="action-btn delete-btn"
        />
      </el-tooltip>
    </div>
    
    <!-- 编辑对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      title="编辑待办事项"
      width="500px"
      class="todo-edit-dialog"
    >
      <el-form :model="editForm" label-width="80px">
        <el-form-item label="内容">
          <el-input
            v-model="editForm.content"
            type="textarea"
            :rows="3"
            placeholder="请输入待办事项内容"
          />
        </el-form-item>
        
        <el-form-item label="优先级">
          <el-select v-model="editForm.priority" placeholder="选择优先级">
            <el-option label="低" :value="TodoPriority.LOW" />
            <el-option label="中" :value="TodoPriority.MEDIUM" />
            <el-option label="高" :value="TodoPriority.HIGH" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="截止日期">
          <el-date-picker
            v-model="editForm.dueDate"
            type="date"
            placeholder="选择截止日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            clearable
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveEditDialog">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Flag,
  Calendar,
  MagicStick,
  EditPen,
  Delete,
  Timer
} from '@element-plus/icons-vue'
import type { Todo, UpdateTodoRequest } from '@/types/note'
import { TodoPriority } from '@/types/note'
import { aiApiClient } from '@/services/aiApi'
import { useTimerStore } from '@/stores/timerStore'

interface Props {
  todo: Todo
}

interface Emits {
  toggle: [todoId: string]
  update: [todoId: string, updates: UpdateTodoRequest]
  delete: [todoId: string]
  aiDecompose: [todo: Todo]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 状态管理
const timerStore = useTimerStore()

// 编辑状态
const isEditing = ref(false)
const editContent = ref('')
const editInput = ref()

// 对话框编辑
const editDialogVisible = ref(false)
const editForm = ref({
  content: '',
  priority: TodoPriority.MEDIUM,
  dueDate: ''
})

// AI分解加载状态
const aiLoading = ref(false)

// 番茄钟相关
const pomodoroCount = ref(0) // 模拟番茄数，实际应从后端获取

// 计算属性
const isOverdue = computed(() => {
  if (!props.todo.dueDate || props.todo.isCompleted) return false
  return new Date(props.todo.dueDate) < new Date()
})

const priorityClass = computed(() => {
  switch (props.todo.priority) {
    case TodoPriority.HIGH:
      return 'priority-high'
    case TodoPriority.MEDIUM:
      return 'priority-medium'
    case TodoPriority.LOW:
      return 'priority-low'
    default:
      return 'priority-medium'
  }
})

const priorityText = computed(() => {
  switch (props.todo.priority) {
    case TodoPriority.HIGH:
      return '高'
    case TodoPriority.MEDIUM:
      return '中'
    case TodoPriority.LOW:
      return '低'
    default:
      return '中'
  }
})

const formatDueDate = computed(() => {
  if (!props.todo.dueDate) return ''
  
  const dueDate = new Date(props.todo.dueDate)
  const today = new Date()
  const diffTime = dueDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) {
    return '今日'
  } else if (diffDays === 1) {
    return '明日'
  } else if (diffDays === -1) {
    return '昨日'
  } else if (diffDays > 0) {
    return `${diffDays}日后`
  } else {
    return `逾期${Math.abs(diffDays)}日`
  }
})

// 番茄钟相关计算属性
const isActiveTimer = computed(() => {
  return timerStore.activeTaskId === props.todo.id && timerStore.isRunning
})

// 方法
const handleToggle = () => {
  emit('toggle', props.todo.id)
}

const startEdit = () => {
  if (props.todo.isCompleted) return
  isEditing.value = true
  editContent.value = props.todo.content
  nextTick(() => {
    editInput.value?.focus()
  })
}

const saveEdit = () => {
  if (editContent.value.trim() && editContent.value !== props.todo.content) {
    emit('update', props.todo.id, { content: editContent.value.trim() })
  }
  isEditing.value = false
}

const cancelEdit = () => {
  isEditing.value = false
  editContent.value = props.todo.content
}

const showEditDialog = () => {
  editForm.value = {
    content: props.todo.content,
    priority: props.todo.priority,
    dueDate: props.todo.dueDate || ''
  }
  editDialogVisible.value = true
}

const saveEditDialog = () => {
  if (!editForm.value.content.trim()) {
    ElMessage.warning('请输入待办事项内容')
    return
  }
  
  const updates: UpdateTodoRequest = {
    content: editForm.value.content.trim(),
    priority: editForm.value.priority,
    dueDate: editForm.value.dueDate || undefined
  }
  
  emit('update', props.todo.id, updates)
  editDialogVisible.value = false
  ElMessage.success('更新成功')
}

const handleDelete = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这个待办事项吗？',
      '确认删除',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    emit('delete', props.todo.id)
  } catch {
    // 用户取消
  }
}

const handleAIDecompose = async () => {
  aiLoading.value = true
  try {
    emit('aiDecompose', props.todo)
  } finally {
    aiLoading.value = false
  }
}

// 番茄钟相关方法
const startPomodoro = () => {
  if (isActiveTimer.value) {
    timerStore.pauseTimer()
  } else {
    timerStore.startTimerForTask(props.todo.id, props.todo.content)
  }
}
</script>

<style scoped>
.todo-item {
  display: flex;
  align-items: flex-start;
  padding: 12px 16px;
  margin-bottom: 8px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(248, 249, 250, 0.9));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 8px;
  transition: all 0.3s ease;
  position: relative;
  backdrop-filter: blur(10px);
  font-family: '楷体', 'KaiTi', serif;
}

.todo-item:hover {
  border-color: rgba(108, 117, 125, 0.4);
  box-shadow: 0 4px 12px rgba(108, 117, 125, 0.15);
  transform: translateY(-1px);
}

.todo-item.completed {
  opacity: 0.7;
  background: linear-gradient(135deg, rgba(248, 249, 250, 0.8), rgba(233, 236, 239, 0.8));
}

.todo-item.overdue {
  border-color: rgba(220, 53, 69, 0.3);
  background: linear-gradient(135deg, rgba(255, 245, 245, 0.9), rgba(254, 242, 242, 0.9));
}

.todo-main {
  display: flex;
  align-items: flex-start;
  flex: 1;
  gap: 12px;
}

.todo-checkbox {
  margin-top: 2px;
}

.todo-content-wrapper {
  flex: 1;
  min-width: 0;
}

.todo-content {
  font-size: 14px;
  line-height: 1.5;
  color: #495057;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
  transition: background-color 0.2s;
  word-wrap: break-word;
}

.todo-content:hover {
  background-color: rgba(108, 117, 125, 0.1);
}

.completed-text {
  text-decoration: line-through;
  color: #6c757d;
}

.todo-edit-input {
  margin-top: -2px;
}

.todo-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.priority-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.priority-high {
  background-color: rgba(220, 53, 69, 0.1);
  color: #dc3545;
  border: 1px solid rgba(220, 53, 69, 0.2);
}

.priority-medium {
  background-color: rgba(255, 193, 7, 0.1);
  color: #ffc107;
  border: 1px solid rgba(255, 193, 7, 0.2);
}

.priority-low {
  background-color: rgba(108, 117, 125, 0.1);
  color: #6c757d;
  border: 1px solid rgba(108, 117, 125, 0.2);
}

.due-date {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #6c757d;
  padding: 2px 8px;
  background-color: rgba(108, 117, 125, 0.1);
  border-radius: 12px;
  border: 1px solid rgba(108, 117, 125, 0.2);
}

.overdue-date {
  background-color: rgba(220, 53, 69, 0.1);
  color: #dc3545;
  border-color: rgba(220, 53, 69, 0.2);
}

.todo-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.todo-item:hover .todo-actions {
  opacity: 1;
}

.action-btn {
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
}

.pomodoro-btn {
  font-size: 16px;
}

.pomodoro-btn:hover {
  color: #f59e0b;
  background-color: rgba(245, 158, 11, 0.1);
  transform: scale(1.1);
}

.pomodoro-btn.active {
  color: #f59e0b;
  background-color: rgba(245, 158, 11, 0.2);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.pomodoro-count {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background: rgba(245, 158, 11, 0.1);
  border-radius: 12px;
  font-size: 12px;
  color: #f59e0b;
  font-weight: 500;
}

.ai-btn {
  color: #6f42c1;
}

.ai-btn:hover {
  background-color: rgba(111, 66, 193, 0.1);
  color: #6f42c1;
}

.edit-btn {
  color: #0d6efd;
}

.edit-btn:hover {
  background-color: rgba(13, 110, 253, 0.1);
  color: #0d6efd;
}

.delete-btn {
  color: #dc3545;
}

.delete-btn:hover {
  background-color: rgba(220, 53, 69, 0.1);
  color: #dc3545;
}

:deep(.todo-edit-dialog .el-dialog__header) {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(248, 249, 250, 0.9));
  border-bottom: 1px solid rgba(108, 117, 125, 0.2);
}

:deep(.todo-edit-dialog .el-dialog__title) {
  font-family: '楷体', 'KaiTi', serif;
  color: #495057;
}

:deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background-color: #6c757d;
  border-color: #6c757d;
}

:deep(.el-checkbox__input.is-checked + .el-checkbox__label) {
  color: #6c757d;
}
</style>