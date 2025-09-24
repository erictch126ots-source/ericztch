<template>
  <div class="task-tree">
    <div v-for="task in tasks" :key="task.id" class="task-item">
      <!-- 任务内容 -->
      <div class="task-content">
        <div class="task-header">
          <!-- 完成状态复选框 -->
          <el-checkbox 
            v-model="task.isCompleted"
            @change="(val) => handleTaskStatusChange(task.id, val)"
            class="task-checkbox"
          />
          
          <!-- 任务文本 -->
          <div 
            class="task-text"
            :class="{ 'completed': task.isCompleted }"
          >
            {{ task.content }}
          </div>
          
          <!-- 任务操作按钮 -->
          <div class="task-actions">
            <el-tooltip content="分解任务" placement="top" :hide-after="1500">
              <el-button 
                type="primary"
                size="small"
                @click.stop="handleDecompose(task.id)"
                :icon="Operation"
                class="action-btn"
              >分解</el-button>
            </el-tooltip>
            
            <el-tooltip content="添加子任务" placement="top" :hide-after="1500">
              <el-button 
                type="success"
                size="small"
                @click.stop="handleAddSubtask(task.id)"
                :icon="Plus"
                class="action-btn"
              >添加</el-button>
            </el-tooltip>
            
            <el-tooltip content="删除任务" placement="top" :hide-after="1500">
              <el-button 
                type="danger"
                size="small"
                @click.stop="handleDelete(task.id)"
                :icon="Delete"
                class="action-btn"
              >删除</el-button>
            </el-tooltip>
          </div>
        </div>
        
        <!-- 任务详情展开区域 -->
        <div v-if="task.description" class="task-description">
          {{ task.description }}
        </div>
      </div>
      
      <!-- 子任务递归渲染 -->
      <div v-if="task.children && task.children.length > 0" class="subtasks">
        <task-tree 
          :tasks="task.children" 
          @task-update="handleTaskUpdate"
          @task-decompose="handleTaskDecompose"
          @add-subtask="handleAddSubtask"
          @delete-task="handleDelete"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElMessageBox } from 'element-plus'
import { Operation, Plus, Delete } from '@element-plus/icons-vue'

// 定义任务类型
interface Task {
  id: string
  projectId: string
  parentTaskId: string | null
  content: string
  description?: string
  isCompleted: boolean
  order: number
  children?: Task[]
}

// 定义组件属性
const props = defineProps<{
  tasks: Task[]
}>()

// 定义组件事件
const emit = defineEmits<{
  (e: 'task-update', taskId: string, isCompleted: boolean): void
  (e: 'task-decompose', taskId: string): void
  (e: 'add-subtask', taskId: string): void
  (e: 'delete-task', taskId: string): void
}>()

// 处理任务状态变更
const handleTaskStatusChange = (taskId: string, isCompleted: boolean) => {
  emit('task-update', taskId, isCompleted)
}

// 处理任务分解
const handleDecompose = (taskId: string) => {
  emit('task-decompose', taskId)
}

// 处理添加子任务
const handleAddSubtask = (taskId: string) => {
  // 触发父组件的添加子任务事件
  emit('add-subtask', taskId)
}

// 处理删除任务
const handleDelete = (taskId: string) => {
  // 显示确认框
  ElMessageBox.confirm(
    '确定要删除此任务吗？如果有子任务，也会一并删除。',
    '删除任务',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    // 触发父组件的删除任务事件
    emit('delete-task', taskId)
  }).catch(() => {
    // 取消操作
  })
}

// 处理子组件传递的任务更新事件
const handleTaskUpdate = (taskId: string, isCompleted: boolean) => {
  emit('task-update', taskId, isCompleted)
}

// 处理子组件传递的任务分解事件
const handleTaskDecompose = (taskId: string) => {
  emit('task-decompose', taskId)
}
</script>

<style scoped>
.task-tree {
  width: 100%;
}

.task-item {
  margin-bottom: 12px;
}

.task-content {
  background: rgba(255, 255, 255, 0.7);
  border-radius: 8px;
  padding: 12px 16px;
  border: 1px solid rgba(108, 117, 125, 0.2);
  transition: all 0.3s ease;
}

.task-content:hover {
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.task-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.task-checkbox {
  margin-right: 4px;
}

.task-text {
  flex: 1;
  font-size: 16px;
  color: #303133;
  word-break: break-word;
  transition: all 0.3s ease;
}

.task-text.completed {
  text-decoration: line-through;
  color: #909399;
}

.task-actions {
  display: flex;
  gap: 8px;
  opacity: 0.7;
  transition: opacity 0.3s ease;
}

.task-content:hover .task-actions {
  opacity: 1;
}

.action-btn {
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 4px;
}

.action-btn:hover {
  transform: scale(1.05);
  transition: transform 0.2s ease;
}

.task-description {
  margin-top: 8px;
  padding-left: 28px;
  font-size: 14px;
  color: #606266;
  line-height: 1.5;
}

.subtasks {
  margin-top: 8px;
  margin-left: 24px;
  padding-left: 12px;
  border-left: 2px dashed rgba(108, 117, 125, 0.3);
}
</style>