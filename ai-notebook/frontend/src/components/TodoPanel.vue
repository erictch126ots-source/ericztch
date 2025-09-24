<template>
  <div class="todo-panel">
    <!-- 标题和统计 -->
    <div class="todo-header">
      <div class="header-left">
        <h3 class="panel-title">
          <el-icon><List /></el-icon>
          <span>修行清单</span>
        </h3>
        <div class="todo-stats" v-if="stats.total > 0">
          <span class="stat-item">
            <el-icon><CircleCheck /></el-icon>
            已完成 {{ stats.completed }}
          </span>
          <span class="stat-item">
            <el-icon><Clock /></el-icon>
            待办 {{ stats.pending }}
          </span>
          <span class="stat-item overdue" v-if="stats.overdue > 0">
            <el-icon><Warning /></el-icon>
            逾期 {{ stats.overdue }}
          </span>
        </div>
      </div>
      
      <div class="header-actions">
        <!-- 排序按钮 -->
        <el-dropdown @command="handleSort" trigger="click">
          <el-button type="text" class="sort-btn">
            <el-icon><Sort /></el-icon>
            排序
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="priority">按优先级</el-dropdown-item>
              <el-dropdown-item command="dueDate">按截止日期</el-dropdown-item>
              <el-dropdown-item command="createdAt">按创建时间</el-dropdown-item>
              <el-dropdown-item command="content">按内容</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        
        <!-- 筛选按钮 -->
        <el-dropdown @command="handleFilter" trigger="click">
          <el-button type="text" class="filter-btn">
            <el-icon><Filter /></el-icon>
            筛选
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="all">全部</el-dropdown-item>
              <el-dropdown-item command="pending">待办</el-dropdown-item>
              <el-dropdown-item command="completed">已完成</el-dropdown-item>
              <el-dropdown-item command="overdue">逾期</el-dropdown-item>
              <el-dropdown-item command="high">高优先级</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
    
    <!-- 添加新待办事项 -->
    <div class="add-todo-section">
      <div class="quick-add" v-if="!showDetailedAdd">
        <el-input
          v-model="quickTodoContent"
          placeholder="添加新的修行事项..."
          @keyup.enter="addQuickTodo"
          class="quick-input"
        >
          <template #suffix>
            <el-button 
              type="text" 
              @click="showDetailedAdd = true"
              class="detail-btn"
            >
              <el-icon><Setting /></el-icon>
            </el-button>
          </template>
        </el-input>
      </div>
      
      <div class="detailed-add" v-else>
        <el-form :model="newTodo" label-width="60px" class="add-form">
          <el-form-item label="内容">
            <el-input
              v-model="newTodo.content"
              type="textarea"
              :rows="2"
              placeholder="请输入待办事项内容"
              @keyup.ctrl.enter="addDetailedTodo"
            />
          </el-form-item>
          
          <div class="form-row">
            <el-form-item label="优先级" class="priority-item">
              <el-select v-model="newTodo.priority" placeholder="选择优先级">
                <el-option label="低" :value="TodoPriority.LOW" />
                <el-option label="中" :value="TodoPriority.MEDIUM" />
                <el-option label="高" :value="TodoPriority.HIGH" />
              </el-select>
            </el-form-item>
            
            <el-form-item label="截止" class="date-item">
              <el-date-picker
                v-model="newTodo.dueDate"
                type="date"
                placeholder="选择日期"
                format="MM-DD"
                value-format="YYYY-MM-DD"
                clearable
                size="small"
              />
            </el-form-item>
          </div>
          
          <div class="form-actions">
            <el-button @click="cancelDetailedAdd" size="small">取消</el-button>
            <el-button 
              type="primary" 
              @click="addDetailedTodo" 
              size="small"
              :disabled="!newTodo.content.trim()"
            >
              添加
            </el-button>
          </div>
        </el-form>
      </div>
    </div>
    
    <!-- 待办事项列表 -->
    <div class="todo-list">
      <div class="empty-state" v-if="filteredTodos.length === 0 && todos.length === 0">
        <el-icon class="empty-icon"><DocumentAdd /></el-icon>
        <p class="empty-text">暂无修行事项</p>
        <p class="empty-hint">添加第一个待办事项开始您的修行之路</p>
      </div>
      
      <div class="no-results" v-else-if="filteredTodos.length === 0">
        <el-icon class="no-results-icon"><Search /></el-icon>
        <p class="no-results-text">没有符合条件的事项</p>
      </div>
      
      <div class="todo-items" v-else>
        <TodoItem
          v-for="todo in filteredTodos"
          :key="todo.id"
          :todo="todo"
          @toggle="handleToggleTodo"
          @update="handleUpdateTodo"
          @delete="handleDeleteTodo"
          @ai-decompose="handleAIDecompose"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  List,
  CircleCheck,
  Clock,
  Warning,
  Sort,
  Filter,
  Setting,
  DocumentAdd,
  Search
} from '@element-plus/icons-vue'
import TodoItem from './TodoItem.vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import { aiApiClient } from '@/services/aiApi'
import type { Todo, CreateTodoRequest, UpdateTodoRequest } from '@/types/note'
import { TodoPriority, TodoSortBy } from '@/types/note'

interface Props {
  noteId: string
}

const props = defineProps<Props>()
const notesStore = useLocalNotesStore()

// 响应式数据
const showDetailedAdd = ref(false)
const quickTodoContent = ref('')
const currentSort = ref<TodoSortBy>(TodoSortBy.CREATED_AT)
const currentFilter = ref<string>('all')
const sortAscending = ref(false)

const newTodo = ref({
  content: '',
  priority: TodoPriority.MEDIUM,
  dueDate: ''
})

// 计算属性
const todos = computed(() => notesStore.getNoteTodos(props.noteId))
const stats = computed(() => notesStore.getTodoStats(props.noteId))

const sortedTodos = computed(() => {
  return notesStore.sortTodos(props.noteId, currentSort.value, sortAscending.value)
})

const filteredTodos = computed(() => {
  let filtered = sortedTodos.value
  
  switch (currentFilter.value) {
    case 'pending':
      filtered = filtered.filter(todo => !todo.isCompleted)
      break
    case 'completed':
      filtered = filtered.filter(todo => todo.isCompleted)
      break
    case 'overdue':
      filtered = filtered.filter(todo => {
        if (todo.isCompleted || !todo.dueDate) return false
        return new Date(todo.dueDate) < new Date()
      })
      break
    case 'high':
      filtered = filtered.filter(todo => todo.priority === TodoPriority.HIGH)
      break
  }
  
  return filtered
})

// 方法
const addQuickTodo = async () => {
  if (!quickTodoContent.value.trim()) return
  
  try {
    await notesStore.createTodo(props.noteId, {
      content: quickTodoContent.value.trim()
    })
    quickTodoContent.value = ''
    ElMessage.success('添加成功')
  } catch (error: any) {
    ElMessage.error(error.message || '添加失败')
  }
}

const addDetailedTodo = async () => {
  if (!newTodo.value.content.trim()) {
    ElMessage.warning('请输入待办事项内容')
    return
  }
  
  try {
    const todoData: CreateTodoRequest = {
      content: newTodo.value.content.trim(),
      priority: newTodo.value.priority,
      dueDate: newTodo.value.dueDate || undefined
    }
    
    await notesStore.createTodo(props.noteId, todoData)
    
    // 重置表单
    newTodo.value = {
      content: '',
      priority: TodoPriority.MEDIUM,
      dueDate: ''
    }
    showDetailedAdd.value = false
    
    ElMessage.success('添加成功')
  } catch (error: any) {
    ElMessage.error(error.message || '添加失败')
  }
}

const cancelDetailedAdd = () => {
  showDetailedAdd.value = false
  newTodo.value = {
    content: '',
    priority: TodoPriority.MEDIUM,
    dueDate: ''
  }
}

const handleToggleTodo = async (todoId: string) => {
  try {
    await notesStore.toggleTodo(props.noteId, todoId)
  } catch (error: any) {
    ElMessage.error(error.message || '操作失败')
  }
}

const handleUpdateTodo = async (todoId: string, updates: UpdateTodoRequest) => {
  try {
    await notesStore.updateTodo(props.noteId, todoId, updates)
    ElMessage.success('更新成功')
  } catch (error: any) {
    ElMessage.error(error.message || '更新失败')
  }
}

const handleDeleteTodo = async (todoId: string) => {
  try {
    await notesStore.deleteTodo(props.noteId, todoId)
    ElMessage.success('删除成功')
  } catch (error: any) {
    ElMessage.error(error.message || '删除失败')
  }
}

const handleSort = (command: string) => {
  const newSort = command as TodoSortBy
  if (currentSort.value === newSort) {
    sortAscending.value = !sortAscending.value
  } else {
    currentSort.value = newSort
    sortAscending.value = newSort === TodoSortBy.PRIORITY ? false : true
  }
}

const handleFilter = (command: string) => {
  currentFilter.value = command
}

const handleAIDecompose = async (todo: Todo) => {
  if (!notesStore.settings.aiApiKey) {
    ElMessage.error('请先在设置中配置AI API Key')
    return
  }
  
  try {
    // 设置API Key
    aiApiClient.setApiKey(notesStore.settings.aiApiKey)
    
    // 调用AI分解任务
    const prompt = `请将以下任务分解成3-5个具体的、可执行的子任务。只返回子任务列表，每行一个，不要编号：\n\n${todo.content}`
    const result = await aiApiClient.askQuestion(prompt)
    
    // 解析AI返回的结果
    const subtasks = result
      .split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.match(/^\d+[.)]/)) // 过滤空行和编号
      .slice(0, 5) // 最多5个子任务
    
    if (subtasks.length === 0) {
      ElMessage.warning('AI未能生成有效的子任务')
      return
    }
    
    // 批量创建子任务
    await notesStore.createTodosFromAI(props.noteId, subtasks)
    
    ElMessage.success(`成功分解为${subtasks.length}个子任务`)
  } catch (error: any) {
    ElMessage.error(error.message || 'AI分解失败')
  }
}
</script>

<style scoped>
.todo-panel {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 249, 250, 0.98) 100%);
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 12px;
  padding: 20px;
  margin-top: 20px;
  position: relative;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 20px rgba(108, 117, 125, 0.1);
  font-family: '楷体', 'KaiTi', serif;
}

.todo-panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: 
    radial-gradient(circle at 20% 30%, rgba(108, 117, 125, 0.02) 0%, transparent 50%),
    radial-gradient(circle at 80% 70%, rgba(173, 181, 189, 0.02) 0%, transparent 50%);
  pointer-events: none;
  border-radius: 12px;
}

.todo-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
  position: relative;
  z-index: 1;
}

.header-left {
  flex: 1;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 600;
  color: #495057;
  text-shadow: 0 1px 3px rgba(108, 117, 125, 0.2);
}

.todo-stats {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.stat-item {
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

.stat-item.overdue {
  background-color: rgba(220, 53, 69, 0.1);
  color: #dc3545;
  border-color: rgba(220, 53, 69, 0.2);
}

.header-actions {
  display: flex;
  gap: 8px;
}

.sort-btn,
.filter-btn {
  color: #6c757d;
  font-family: '楷体', 'KaiTi', serif;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.2s;
}

.sort-btn:hover,
.filter-btn:hover {
  background-color: rgba(108, 117, 125, 0.1);
  color: #495057;
}

.add-todo-section {
  margin-bottom: 20px;
  position: relative;
  z-index: 1;
}

.quick-input {
  border-radius: 8px;
}

.detail-btn {
  color: #6c757d;
  padding: 4px;
}

.detail-btn:hover {
  color: #495057;
}

.detailed-add {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.8), rgba(248, 249, 250, 0.8));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 8px;
  padding: 16px;
  backdrop-filter: blur(5px);
}

.add-form {
  margin: 0;
}

.form-row {
  display: flex;
  gap: 16px;
}

.priority-item {
  flex: 1;
}

.date-item {
  flex: 1;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.todo-list {
  position: relative;
  z-index: 1;
}

.empty-state,
.no-results {
  text-align: center;
  padding: 40px 20px;
  color: #6c757d;
}

.empty-icon,
.no-results-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-text,
.no-results-text {
  font-size: 16px;
  margin: 0 0 8px 0;
  font-weight: 500;
}

.empty-hint {
  font-size: 14px;
  margin: 0;
  opacity: 0.7;
}

.todo-items {
  max-height: 400px;
  overflow-y: auto;
  padding-right: 4px;
}

.todo-items::-webkit-scrollbar {
  width: 6px;
}

.todo-items::-webkit-scrollbar-track {
  background: rgba(108, 117, 125, 0.1);
  border-radius: 3px;
}

.todo-items::-webkit-scrollbar-thumb {
  background: rgba(108, 117, 125, 0.3);
  border-radius: 3px;
}

.todo-items::-webkit-scrollbar-thumb:hover {
  background: rgba(108, 117, 125, 0.5);
}

:deep(.el-form-item) {
  margin-bottom: 12px;
}

:deep(.el-form-item__label) {
  font-family: '楷体', 'KaiTi', serif;
  color: #495057;
  font-weight: 500;
}

:deep(.el-input__wrapper) {
  border-radius: 6px;
  border-color: rgba(108, 117, 125, 0.3);
}

:deep(.el-input__wrapper:hover) {
  border-color: rgba(108, 117, 125, 0.5);
}

:deep(.el-input__wrapper.is-focus) {
  border-color: #6c757d;
  box-shadow: 0 0 0 2px rgba(108, 117, 125, 0.2);
}

:deep(.el-button--primary) {
  background-color: #6c757d;
  border-color: #6c757d;
}

:deep(.el-button--primary:hover) {
  background-color: #5a6268;
  border-color: #5a6268;
}
</style>