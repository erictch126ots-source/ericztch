<template>
  <div class="project-detail">
    <!-- 页面标题区域 -->
    <div class="detail-header">
      <div class="header-left">
        <el-button 
          type="text" 
          @click="goBack"
          class="back-btn"
        >
          <el-icon><ArrowLeft /></el-icon>
          返回
        </el-button>
      </div>
      <div class="header-center">
        <el-segmented 
          v-model="currentPage"
          @change="handlePageChange"
          :options="pageOptions"
          class="page-toggle"
        />
      </div>
      <div class="header-actions">
        <el-button 
          type="primary" 
          @click="generateReport"
          :icon="Document"
          class="report-btn"
        >
          生成报告
        </el-button>
        <el-button 
          @click="showAiAssistant = true"
          :icon="ChatDotRound"
          class="ai-btn"
        >
          AI助手
        </el-button>
      </div>
    </div>

    <!-- 项目信息区域 -->
    <div class="project-info" v-if="project">
      <h1 class="project-title">{{ project.name }}</h1>
      <p class="project-goal">{{ project.goalPrompt }}</p>
      <div class="project-meta">
        <span class="project-date">
          <el-icon><Calendar /></el-icon>
          创建于 {{ formatDate(project.createdAt) }}
        </span>
        <span class="project-progress">
          <el-icon><Check /></el-icon>
          {{ completedTasksCount }}/{{ totalTasksCount }} 任务完成
        </span>
      </div>
    </div>

    <!-- 任务树区域 -->
    <div class="tasks-container">
      <div class="tasks-header">
        <h2 class="section-title">任务列表</h2>
        <div class="tasks-actions">
          <el-button 
            type="text" 
            @click="expandAll"
            :icon="ArrowDown"
            class="expand-btn"
          >
            展开全部
          </el-button>
          <el-button 
            type="text" 
            @click="collapseAll"
            :icon="ArrowUp"
            class="collapse-btn"
          >
            收起全部
          </el-button>
        </div>
      </div>

      <!-- 任务树组件 -->
      <task-tree 
        v-if="project && tasks.length > 0" 
        :tasks="rootTasks" 
        @task-update="handleTaskUpdate"
        @task-decompose="handleTaskDecompose"
      />

      <!-- 空状态提示 -->
      <el-empty 
        v-else 
        description="暂无任务" 
        :image-size="200"
      >
        <template #description>
          <p>该项目还没有任何任务</p>
        </template>
      </el-empty>
    </div>

    <!-- AI助手对话面板 -->
    <el-drawer
      v-model="showAiAssistant"
      title="AI助手"
      direction="rtl"
      size="30%"
      class="ai-assistant-drawer"
    >
      <ai-assistant-panel 
        :context="assistantContext"
        @send-message="handleAiAssistantMessage"
      />
    </el-drawer>

    <!-- 生成报告对话框 -->
    <el-dialog
      v-model="showReportDialog"
      title="项目进度报告"
      width="600px"
      class="report-dialog"
    >
      <div class="report-content" v-loading="generatingReport">
        <div v-if="projectReport" v-html="formattedReport"></div>
        <div v-else class="report-placeholder">
          <el-icon class="report-icon"><Document /></el-icon>
          <p>正在生成项目报告...</p>
        </div>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showReportDialog = false">关闭</el-button>
          <el-button 
            type="primary" 
            @click="copyReport"
            :disabled="!projectReport"
          >
            复制报告
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { 
  ArrowLeft, 
  ArrowDown, 
  ArrowUp, 
  Calendar, 
  Check, 
  Document,
  ChatDotRound,
  Connection,
  List,
  MagicStick,
  Timer
} from '@element-plus/icons-vue'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import TaskTree from '@/components/TaskTree.vue'
import AiAssistantPanel from '@/components/AiAssistantPanel.vue'

// 定义项目和任务类型
interface Project {
  id: string
  name: string
  goalPrompt: string
  createdAt: string
  updatedAt: string
}

interface Task {
  id: string
  projectId: string
  parentTaskId: string | null
  content: string
  isCompleted: boolean
  order: number
  children?: Task[]
}

const router = useRouter()
const route = useRoute()

// 响应式数据
const project = ref<Project | null>(null)
const tasks = ref<Task[]>([])
const showAiAssistant = ref(false)
const showReportDialog = ref(false)
const generatingReport = ref(false)
const projectReport = ref('')
const assistantContext = ref('')

// 页面切换相关
const currentPage = ref('projects')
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

// 计算属性
const rootTasks = computed(() => {
  return tasks.value.filter(task => task.parentTaskId === null)
})

const totalTasksCount = computed(() => tasks.value.length)

const completedTasksCount = computed(() => {
  return tasks.value.filter(task => task.isCompleted).length
})

const formattedReport = computed(() => {
  if (!projectReport.value) return ''
  return projectReport.value.replace(/\n/g, '<br>')
})

// 页面切换处理
const handlePageChange = (value: string) => {
  if (value === 'notes') {
    router.push('/notes')
  } else if (value === 'todos') {
    router.push('/todos')
  } else if (value === 'pomodoro') {
    router.push('/pomodoro')
  } else if (value === 'chat') {
    router.push('/chat')
  } else if (value === 'projects') {
    router.push('/projects')
  }
}

// 返回项目列表
const goBack = () => {
  router.push('/projects')
}

// 加载项目和任务
const loadProjectAndTasks = async () => {
  try {
    const projectId = route.params.id as string
    if (!projectId) return

    // 模拟从API获取项目数据
    project.value = {
      id: projectId,
      name: projectId === '1' ? '个人博客网站' : '学习React框架',
      goalPrompt: projectId === '1' 
        ? '我想在三个月内上线一个个人博客网站' 
        : '我想在两个月内掌握React框架并完成一个小项目',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    // 模拟从API获取任务数据
    if (projectId === '1') {
      tasks.value = [
        {
          id: '1',
          projectId,
          parentTaskId: null,
          content: '规划网站结构和功能',
          isCompleted: true,
          order: 1
        },
        {
          id: '2',
          projectId,
          parentTaskId: null,
          content: '设计网站UI/UX',
          isCompleted: false,
          order: 2
        },
        {
          id: '3',
          projectId,
          parentTaskId: null,
          content: '开发前端界面',
          isCompleted: false,
          order: 3
        },
        {
          id: '4',
          projectId,
          parentTaskId: '3',
          content: '创建首页布局',
          isCompleted: false,
          order: 1
        },
        {
          id: '5',
          projectId,
          parentTaskId: '3',
          content: '实现文章列表组件',
          isCompleted: false,
          order: 2
        },
        {
          id: '6',
          projectId,
          parentTaskId: '3',
          content: '开发文章详情页',
          isCompleted: false,
          order: 3
        },
        {
          id: '7',
          projectId,
          parentTaskId: null,
          content: '搭建后端服务',
          isCompleted: false,
          order: 4
        },
        {
          id: '8',
          projectId,
          parentTaskId: '7',
          content: '设计数据库结构',
          isCompleted: false,
          order: 1
        },
        {
          id: '9',
          projectId,
          parentTaskId: '7',
          content: '实现API接口',
          isCompleted: false,
          order: 2
        },
        {
          id: '10',
          projectId,
          parentTaskId: null,
          content: '部署上线',
          isCompleted: false,
          order: 5
        }
      ]
    } else {
      tasks.value = [
        {
          id: '1',
          projectId,
          parentTaskId: null,
          content: '学习React基础概念',
          isCompleted: true,
          order: 1
        },
        {
          id: '2',
          projectId,
          parentTaskId: null,
          content: '掌握React Hooks',
          isCompleted: false,
          order: 2
        },
        {
          id: '3',
          projectId,
          parentTaskId: null,
          content: '学习React Router',
          isCompleted: false,
          order: 3
        },
        {
          id: '4',
          projectId,
          parentTaskId: null,
          content: '学习状态管理',
          isCompleted: false,
          order: 4
        },
        {
          id: '5',
          projectId,
          parentTaskId: '4',
          content: '了解Context API',
          isCompleted: false,
          order: 1
        },
        {
          id: '6',
          projectId,
          parentTaskId: '4',
          content: '学习Redux基础',
          isCompleted: false,
          order: 2
        },
        {
          id: '7',
          projectId,
          parentTaskId: null,
          content: '完成一个小项目',
          isCompleted: false,
          order: 5
        }
      ]
    }

    // 构建任务树结构
    buildTaskTree()
  } catch (error) {
    ElMessage.error('加载项目数据失败')
    console.error('加载项目数据失败:', error)
  }
}

// 构建任务树结构
const buildTaskTree = () => {
  const taskMap = new Map<string, Task>()
  
  // 先将所有任务放入Map中
  tasks.value.forEach(task => {
    taskMap.set(task.id, { ...task, children: [] })
  })
  
  // 构建树结构
  tasks.value.forEach(task => {
    if (task.parentTaskId && taskMap.has(task.parentTaskId)) {
      const parent = taskMap.get(task.parentTaskId)
      if (parent && parent.children) {
        parent.children.push(taskMap.get(task.id) as Task)
      }
    }
  })
}

// 处理任务更新
const handleTaskUpdate = async (taskId: string, isCompleted: boolean) => {
  try {
    // 模拟API调用
    await new Promise(resolve => setTimeout(resolve, 300))
    
    // 更新本地任务状态
    const taskIndex = tasks.value.findIndex(t => t.id === taskId)
    if (taskIndex !== -1) {
      tasks.value[taskIndex].isCompleted = isCompleted
      ElMessage.success(`任务${isCompleted ? '已完成' : '已取消完成'}`)
    }
  } catch (error) {
    ElMessage.error('更新任务状态失败')
    console.error('更新任务状态失败:', error)
  }
}

// 处理任务分解
const handleTaskDecompose = async (taskId: string) => {
  try {
    // 查找要分解的任务
    const task = tasks.value.find(t => t.id === taskId)
    if (!task) return
    
    // 设置AI助手上下文
    assistantContext.value = `请帮我分解这个任务: ${task.content}`
    
    // 打开AI助手面板
    showAiAssistant.value = true
    
    // 模拟API调用
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // 模拟分解结果
    const subtasks = [
      `${task.content} - 步骤1`,
      `${task.content} - 步骤2`,
      `${task.content} - 步骤3`
    ]
    
    // 添加子任务
    const newTasks = subtasks.map((content, index) => ({
      id: `${Date.now()}-${index}`,
      projectId: task.projectId,
      parentTaskId: task.id,
      content,
      isCompleted: false,
      order: index + 1
    }))
    
    // 更新任务列表
    tasks.value = [...tasks.value, ...newTasks]
    
    // 重建任务树
    buildTaskTree()
    
    ElMessage.success(`成功将任务分解为${subtasks.length}个子任务`)
  } catch (error) {
    ElMessage.error('任务分解失败')
    console.error('任务分解失败:', error)
  }
}

// 处理AI助手消息
const handleAiAssistantMessage = (message: string) => {
  // 这里可以处理用户发送给AI助手的消息
  console.log('用户发送给AI助手的消息:', message)
}

// 展开所有任务
const expandAll = () => {
  // 这里应该调用TaskTree组件的方法
  // 由于是演示，这里只显示一个消息
  ElMessage.info('已展开所有任务')
}

// 收起所有任务
const collapseAll = () => {
  // 这里应该调用TaskTree组件的方法
  // 由于是演示，这里只显示一个消息
  ElMessage.info('已收起所有任务')
}

// 生成项目报告
const generateReport = async () => {
  try {
    showReportDialog.value = true
    generatingReport.value = true
    projectReport.value = ''
    
    // 模拟API调用延迟
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // 模拟生成报告
    const completedCount = completedTasksCount.value
    const totalCount = totalTasksCount.value
    const completionRate = Math.round((completedCount / totalCount) * 100)
    
    projectReport.value = `# ${project.value?.name} - 项目进度报告\n\n`
    projectReport.value += `## 项目概述\n\n`
    projectReport.value += `目标: ${project.value?.goalPrompt}\n\n`
    projectReport.value += `## 进度概要\n\n`
    projectReport.value += `- 总任务数: ${totalCount}\n`
    projectReport.value += `- 已完成任务: ${completedCount}\n`
    projectReport.value += `- 完成率: ${completionRate}%\n\n`
    projectReport.value += `## 任务详情\n\n`
    
    // 添加已完成任务
    const completedTasks = tasks.value.filter(t => t.isCompleted)
    if (completedTasks.length > 0) {
      projectReport.value += `### 已完成任务\n\n`
      completedTasks.forEach(task => {
        projectReport.value += `- ✅ ${task.content}\n`
      })
      projectReport.value += `\n`
    }
    
    // 添加进行中任务
    const pendingTasks = tasks.value.filter(t => !t.isCompleted)
    if (pendingTasks.length > 0) {
      projectReport.value += `### 进行中任务\n\n`
      pendingTasks.forEach(task => {
        projectReport.value += `- ⏳ ${task.content}\n`
      })
      projectReport.value += `\n`
    }
    
    // 添加下一步建议
    projectReport.value += `## 下一步建议\n\n`
    projectReport.value += `1. 优先完成关键路径上的任务\n`
    projectReport.value += `2. 定期检查项目进度，确保按时完成\n`
    projectReport.value += `3. 遇到困难及时寻求帮助或调整计划\n\n`
    
    projectReport.value += `报告生成时间: ${new Date().toLocaleString('zh-CN')}\n`
    
    ElMessage.success('项目报告生成成功')
  } catch (error) {
    ElMessage.error('生成项目报告失败')
    console.error('生成项目报告失败:', error)
  } finally {
    generatingReport.value = false
  }
}

// 复制报告
const copyReport = () => {
  if (!projectReport.value) return
  
  navigator.clipboard.writeText(projectReport.value)
    .then(() => {
      ElMessage.success('报告已复制到剪贴板')
    })
    .catch(() => {
      ElMessage.error('复制失败，请手动复制')
    })
}

// 格式化日期
const formatDate = (dateString: string): string => {
  try {
    return new Date(dateString).toLocaleDateString('zh-CN')
  } catch (error) {
    return '未知时间'
  }
}

// 监听路由参数变化
watch(() => route.params.id, () => {
  loadProjectAndTasks()
})

// 组件挂载时加载数据
onMounted(() => {
  loadProjectAndTasks()
})
</script>

<style scoped>
.project-detail {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(15px);
  padding: 20px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  gap: 20px;
}

.header-left {
  display: flex;
  align-items: center;
}

.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
}

.header-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  flex: 1;
}

.back-btn {
  color: #6c757d;
  font-family: '楷体', 'KaiTi', serif;
}

.back-btn:hover {
  color: #495057;
}

.report-btn, .ai-btn {
  font-family: '楷体', 'KaiTi', serif;
}

.project-info {
  margin-bottom: 24px;
  padding: 20px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.8), rgba(248, 249, 250, 0.8));
  border-radius: 8px;
  border: 1px solid rgba(108, 117, 125, 0.2);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.project-title {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 12px 0;
}

.project-goal {
  font-size: 16px;
  color: #606266;
  margin: 0 0 16px 0;
  line-height: 1.6;
}

.project-meta {
  display: flex;
  gap: 24px;
  font-size: 14px;
  color: #909399;
}

.project-date, .project-progress {
  display: flex;
  align-items: center;
  gap: 6px;
}

.tasks-container {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 8px;
  border: 1px solid rgba(108, 117, 125, 0.2);
}

.tasks-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.tasks-actions {
  display: flex;
  gap: 12px;
}

.expand-btn, .collapse-btn {
  color: #6c757d;
  font-size: 14px;
}

.expand-btn:hover, .collapse-btn:hover {
  color: #495057;
}

.report-content {
  min-height: 300px;
  max-height: 500px;
  overflow-y: auto;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 4px;
  white-space: pre-line;
  font-family: 'Courier New', monospace;
}

.report-placeholder {
  height: 300px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #909399;
}

.report-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}

/* 页面切换按钮样式 */
.page-toggle {
  background-color: rgba(108, 117, 125, 0.05);
  border-radius: 8px;
  padding: 2px;
}

:deep(.page-toggle .el-segmented__item) {
  color: #6c757d;
  padding: 6px 12px;
  border-radius: 6px;
  transition: all 0.3s ease;
}

:deep(.page-toggle .el-segmented__item.is-selected) {
  background: linear-gradient(135deg, #6c757d, #5a6268);
  color: white;
  box-shadow: 0 2px 8px rgba(108, 117, 125, 0.3);
}

:deep(.page-toggle .el-segmented__item:hover:not(.is-selected)) {
  background-color: rgba(108, 117, 125, 0.1);
  color: #495057;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .detail-header {
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
  
  .header-left, .header-center, .header-actions {
    width: 100%;
    justify-content: center;
  }
  
  .header-actions {
    flex-wrap: wrap;
  }
  
  .page-toggle {
    width: 100%;
    max-width: 400px;
  }
  
  .project-meta {
    flex-direction: column;
    gap: 8px;
  }
}
</style>