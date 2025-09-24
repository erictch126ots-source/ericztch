<template>
  <div class="todos-view">
    <!-- 页面切换选项卡 -->
    <div class="page-tabs">
      <el-radio-group v-model="currentPage" @change="handlePageChange">
        <el-radio-button v-for="option in pageOptions" :key="option.value" :label="option.value">
          <el-icon><component :is="option.icon" /></el-icon>
          <span>{{ option.label }}</span>
        </el-radio-button>
      </el-radio-group>
    </div>
    <!-- 页面标题和统计 -->
    <div class="todos-header">
      <div class="header-left">
        <h1 class="page-title">
          <el-icon><List /></el-icon>
          <span>修行清单</span>
        </h1>
        <div class="todos-stats" v-if="stats.total > 0">
          <div class="stat-card">
            <el-icon><CircleCheck /></el-icon>
            <div class="stat-info">
              <span class="stat-number">{{ stats.completed }}</span>
              <span class="stat-label">已完成</span>
            </div>
          </div>
          <div class="stat-card">
            <el-icon><Clock /></el-icon>
            <div class="stat-info">
              <span class="stat-number">{{ stats.pending }}</span>
              <span class="stat-label">待办</span>
            </div>
          </div>
          <div class="stat-card overdue" v-if="stats.overdue > 0">
            <el-icon><Warning /></el-icon>
            <div class="stat-info">
              <span class="stat-number">{{ stats.overdue }}</span>
              <span class="stat-label">逾期</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="header-actions">
        <!-- 排序按钮 -->
        <el-dropdown @command="handleSort" trigger="click">
          <el-button type="text" class="action-btn">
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
          <el-button type="text" class="action-btn">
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
          size="large"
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
        <el-card class="add-card">
          <el-form :model="newTodo" label-width="80px" class="add-form">
            <el-form-item label="内容">
              <el-input
                v-model="newTodo.content"
                type="textarea"
                :rows="3"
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
              
              <el-form-item label="截止日期" class="date-item">
                <el-date-picker
                  v-model="newTodo.dueDate"
                  type="date"
                  placeholder="选择日期"
                  format="YYYY-MM-DD"
                  value-format="YYYY-MM-DD"
                  clearable
                />
              </el-form-item>
              
              <el-form-item label="标签" class="tags-item">
                <el-input
                  v-model="newTodo.tagsInput"
                  placeholder="输入标签，用逗号分隔"
                />
              </el-form-item>
            </div>
            
            <div class="form-actions">
              <el-button @click="cancelDetailedAdd">取消</el-button>
              <el-button 
                type="primary" 
                @click="addDetailedTodo"
                :disabled="!newTodo.content.trim()"
              >
                添加
              </el-button>
            </div>
          </el-form>
        </el-card>
      </div>
    </div>
    
    <!-- 待办事项列表 -->
    <div class="todos-content">
      <div class="empty-state" v-if="filteredTodos.length === 0 && todos.length === 0">
        <el-icon class="empty-icon"><DocumentAdd /></el-icon>
        <h3 class="empty-title">暂无修行事项</h3>
        <p class="empty-text">添加第一个待办事项开始您的修行之路</p>
        <el-button type="primary" @click="showDetailedAdd = true" class="add-first-btn">
          <el-icon><Plus /></el-icon>
          创建第一个事项
        </el-button>
      </div>
      
      <div class="no-results" v-else-if="filteredTodos.length === 0">
        <el-icon class="no-results-icon"><Search /></el-icon>
        <h3 class="no-results-title">没有符合条件的事项</h3>
        <p class="no-results-text">尝试调整筛选条件或创建新的待办事项</p>
      </div>
      
      <div class="todos-list" v-else>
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
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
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
  Search,
  Plus,
  Connection,
  Timer,
  MagicStick,
  Document
} from '@element-plus/icons-vue'
import TodoItem from '@/components/TodoItem.vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import { aiApiClient } from '@/services/aiApi'
import type { CreateTodoRequest, UpdateTodoRequest } from '@/types/note'
import { TodoPriority, TodoSortBy } from '@/types/note'

const notesStore = useLocalNotesStore()
const router = useRouter()
const route = useRoute()

// 页面切换相关
const currentPage = ref('todos')
const pageOptions = [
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
]

// 页面切换处理
const handlePageChange = (value: string) => {
  if (value === 'notes') {
    router.push('/notes')
  } else if (value === 'todos') {
    // 已经在当前页面，不需要跳转
    return
  } else if (value === 'chat') {
    router.push('/chat')
  } else if (value === 'pomodoro') {
    router.push('/pomodoro')
  } else if (value === 'projects') {
    router.push('/projects')
  }
}

// 响应式数据
const showDetailedAdd = ref(false)
const quickTodoContent = ref('')
const currentSort = ref<TodoSortBy>(TodoSortBy.CREATED_AT)
const currentFilter = ref<string>('all')
const sortAscending = ref(false)

const newTodo = ref({
  content: '',
  priority: TodoPriority.MEDIUM,
  dueDate: '',
  tagsInput: ''
})

// 计算属性
const todos = computed(() => notesStore.getAllTodos())
const stats = computed(() => notesStore.getTodoStats())

const sortedTodos = computed(() => {
  return notesStore.sortTodos(currentSort.value, sortAscending.value)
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
    await notesStore.createTodo({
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
    const tags = newTodo.value.tagsInput
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
    
    const todoData: CreateTodoRequest & { tags?: string[] } = {
      content: newTodo.value.content.trim(),
      priority: newTodo.value.priority,
      dueDate: newTodo.value.dueDate || undefined,
      tags
    }
    
    await notesStore.createTodo(todoData)
    
    // 重置表单
    newTodo.value = {
      content: '',
      priority: TodoPriority.MEDIUM,
      dueDate: '',
      tagsInput: ''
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
    dueDate: '',
    tagsInput: ''
  }
}

const handleToggleTodo = async (todoId: string) => {
  try {
    await notesStore.toggleTodo(todoId)
  } catch (error: any) {
    ElMessage.error(error.message || '操作失败')
  }
}

const handleUpdateTodo = async (todoId: string, updates: UpdateTodoRequest) => {
  try {
    await notesStore.updateTodo(todoId, updates)
    ElMessage.success('更新成功')
  } catch (error: any) {
    ElMessage.error(error.message || '更新失败')
  }
}

const handleDeleteTodo = async (todoId: string) => {
  try {
    await notesStore.deleteTodo(todoId)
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

const handleAIDecompose = async (todo: any) => {
  if (!notesStore.settings.aiApiKey) {
    ElMessage.error('请先在设置中配置AI API Key')
    return
  }
  
  try {
    // 设置API Key
    aiApiClient.setApiKey(notesStore.settings.aiApiKey)
    
    // 调用AI分解任务
    const subtasks = await aiApiClient.decomposeTask(todo.content)
    
    if (subtasks.length === 0) {
      ElMessage.warning('AI未能生成有效的子任务')
      return
    }
    
    // 批量创建子任务
    await notesStore.createTodosFromAI(subtasks)
    
    ElMessage.success(`成功分解为${subtasks.length}个子任务`)
  } catch (error: any) {
    ElMessage.error(error.message || 'AI分解失败')
  }
}

// 组件挂载时加载数据
onMounted(() => {
  // 数据已在store初始化时加载
})
</script>

<style scoped>
.todos-view {
  min-height: 100vh;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 249, 250, 0.95) 100%);
  position: relative;
  font-family: '楷体', 'KaiTi', serif;
}

.page-tabs {
  padding: 20px 40px 0;
  display: flex;
  justify-content: center;
}

:deep(.el-radio-group) {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

:deep(.el-radio-button__inner) {
  padding: 12px 24px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: '楷体', 'KaiTi', serif;
  font-size: 16px;
}

:deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background-color: #6c757d;
  border-color: #6c757d;
  box-shadow: -1px 0 0 0 #6c757d;
}

.todos-view::before {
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
}

.todos-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 30px 40px 20px;
  position: relative;
  z-index: 1;
}

.header-left {
  flex: 1;
}

.page-title {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 20px 0;
  font-size: 32px;
  font-weight: 600;
  color: #495057;
  text-shadow: 0 2px 4px rgba(108, 117, 125, 0.2);
}

.todos-stats {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.8), rgba(248, 249, 250, 0.8));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  box-shadow: 0 2px 8px rgba(108, 117, 125, 0.1);
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(108, 117, 125, 0.15);
}

.stat-card.overdue {
  background: linear-gradient(135deg, rgba(255, 245, 245, 0.9), rgba(254, 242, 242, 0.9));
  border-color: rgba(220, 53, 69, 0.3);
  color: #dc3545;
}

.stat-card .el-icon {
  font-size: 24px;
  color: #6c757d;
}

.stat-card.overdue .el-icon {
  color: #dc3545;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-number {
  font-size: 24px;
  font-weight: 600;
  line-height: 1;
}

.stat-label {
  font-size: 12px;
  opacity: 0.8;
  margin-top: 2px;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.action-btn {
  color: #6c757d;
  font-family: '楷体', 'KaiTi', serif;
  padding: 8px 16px;
  border-radius: 8px;
  transition: all 0.2s;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(108, 117, 125, 0.2);
}

.action-btn:hover {
  background: rgba(108, 117, 125, 0.1);
  color: #495057;
  border-color: rgba(108, 117, 125, 0.3);
}

.add-todo-section {
  padding: 0 40px 30px;
  position: relative;
  z-index: 1;
}

.quick-input {
  border-radius: 12px;
}

.detail-btn {
  color: #6c757d;
  padding: 8px;
}

.detail-btn:hover {
  color: #495057;
}

.add-card {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(248, 249, 250, 0.9));
  border: 1px solid rgba(108, 117, 125, 0.2);
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 20px rgba(108, 117, 125, 0.1);
}

.add-form {
  margin: 0;
}

.form-row {
  display: flex;
  gap: 20px;
}

.priority-item,
.date-item,
.tags-item {
  flex: 1;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}

.todos-content {
  padding: 0 40px 40px;
  position: relative;
  z-index: 1;
}

.empty-state,
.no-results {
  text-align: center;
  padding: 80px 20px;
  color: #6c757d;
}

.empty-icon,
.no-results-icon {
  font-size: 64px;
  margin-bottom: 24px;
  opacity: 0.5;
}

.empty-title,
.no-results-title {
  font-size: 24px;
  margin: 0 0 12px 0;
  font-weight: 600;
  color: #495057;
}

.empty-text,
.no-results-text {
  font-size: 16px;
  margin: 0 0 24px 0;
  opacity: 0.8;
}

.add-first-btn {
  padding: 12px 24px;
  font-size: 16px;
  border-radius: 8px;
}

.todos-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

:deep(.el-form-item) {
  margin-bottom: 16px;
}

:deep(.el-form-item__label) {
  font-family: '楷体', 'KaiTi', serif;
  color: #495057;
  font-weight: 500;
}

:deep(.el-input__wrapper) {
  border-radius: 8px;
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

:deep(.el-card__body) {
  padding: 24px;
}
</style>