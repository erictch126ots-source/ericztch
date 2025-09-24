<template>
  <div class="project-dashboard">
    <!-- 页面标题区域 -->
    <div class="dashboard-header">
      <div class="header-left">
        <h1 class="page-title">
          <el-icon><Connection /></el-icon>
          项目管理
        </h1>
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
          @click="showCreateProjectDialog = true"
          :icon="Plus"
          class="create-btn"
        >
          创建项目
        </el-button>
      </div>
    </div>

    <!-- 项目列表区域 -->
    <div class="projects-container" v-if="projects.length > 0">
      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :md="8" :lg="6" v-for="project in projects" :key="project.id">
          <el-card class="project-card" @click="viewProject(project)">
            <div class="project-card-content">
              <h3 class="project-title">{{ project.name }}</h3>
              <p class="project-goal">{{ truncateText(project.goalPrompt, 100) }}</p>
              <div class="project-meta">
                <span class="project-date">
                  <el-icon><Calendar /></el-icon>
                  {{ formatDate(project.createdAt) }}
                </span>
                <span class="project-tasks">
                  <el-icon><List /></el-icon>
                  {{ project.taskCount || 0 }} 任务
                </span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 空状态提示 -->
    <div class="empty-state" v-else>
      <el-empty description="暂无项目" :image-size="200">
        <template #description>
          <p>您还没有创建任何项目</p>
          <p class="empty-hint">输入一个目标，AI将为您生成完整的项目计划</p>
        </template>
        <el-button type="primary" @click="showCreateProjectDialog = true">立即创建</el-button>
      </el-empty>
    </div>

    <!-- 创建项目对话框 -->
    <el-dialog
      v-model="showCreateProjectDialog"
      title="创建新项目"
      width="500px"
      class="create-project-dialog"
    >
      <div class="dialog-content">
        <p class="dialog-hint">
          <el-icon><InfoFilled /></el-icon>
          输入您的项目目标，AI将自动为您生成完整的项目计划和任务分解
        </p>
        <el-form :model="createProjectForm" ref="createProjectFormRef" :rules="createProjectRules">
          <el-form-item prop="goalPrompt">
            <el-input
              v-model="createProjectForm.goalPrompt"
              type="textarea"
              :rows="4"
              placeholder="例如：我想在三个月内上线一个个人博客网站"
              class="goal-input"
            />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showCreateProjectDialog = false">取消</el-button>
          <el-button 
            type="primary" 
            @click="createProject"
            :loading="creating"
            :disabled="!createProjectForm.goalPrompt"
          >
            {{ creating ? '生成中...' : '生成项目' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { 
  Plus, 
  Connection, 
  Calendar, 
  List, 
  InfoFilled,
  Document,
  MagicStick,
  Timer
} from '@element-plus/icons-vue'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

// 定义项目类型
interface Project {
  id: string
  name: string
  goalPrompt: string
  createdAt: string
  updatedAt: string
  taskCount?: number
}

const router = useRouter()

// 响应式数据
const projects = ref<Project[]>([])
const showCreateProjectDialog = ref(false)
const creating = ref(false)
const createProjectForm = ref({
  goalPrompt: ''
})
const createProjectFormRef = ref()
const createProjectRules = {
  goalPrompt: [
    { required: true, message: '请输入项目目标', trigger: 'blur' },
    { min: 5, message: '项目目标至少需要5个字符', trigger: 'blur' }
  ]
}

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
    // 已经在当前页面，不需要跳转
    return
  }
}

// 加载项目列表
const loadProjects = async () => {
  try {
    // 模拟数据，实际项目中应该从API获取
    projects.value = [
      {
        id: '1',
        name: '个人博客网站',
        goalPrompt: '我想在三个月内上线一个个人博客网站',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        taskCount: 12
      },
      {
        id: '2',
        name: '学习React框架',
        goalPrompt: '我想在两个月内掌握React框架并完成一个小项目',
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        taskCount: 8
      }
    ]
  } catch (error) {
    ElMessage.error('加载项目列表失败')
    console.error('加载项目列表失败:', error)
  }
}

// 创建新项目
const createProject = async () => {
  try {
    // 表单验证
    await createProjectFormRef.value.validate()
    
    creating.value = true
    
    // 模拟API调用延迟
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // 模拟创建成功
    const newProject: Project = {
      id: Date.now().toString(),
      name: extractProjectName(createProjectForm.value.goalPrompt),
      goalPrompt: createProjectForm.value.goalPrompt,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      taskCount: Math.floor(Math.random() * 10) + 5
    }
    
    // 添加到列表
    projects.value.unshift(newProject)
    
    // 关闭对话框并重置表单
    showCreateProjectDialog.value = false
    createProjectForm.value.goalPrompt = ''
    
    ElMessage.success('项目创建成功')
    
    // 跳转到项目详情页
    router.push(`/project/${newProject.id}`)
  } catch (error) {
    ElMessage.error('创建项目失败')
    console.error('创建项目失败:', error)
  } finally {
    creating.value = false
  }
}

// 查看项目详情
const viewProject = (project: Project) => {
  router.push(`/project/${project.id}`)
}

// 从目标提取项目名称
const extractProjectName = (goalPrompt: string): string => {
  // 简单实现：取前10个字符作为项目名称
  const name = goalPrompt.trim().substring(0, 10)
  return name.length < 10 ? name : name + '...'
}

// 格式化日期
const formatDate = (dateString: string): string => {
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true, locale: zhCN })
  } catch (error) {
    return '未知时间'
  }
}

// 截断文本
const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

// 组件挂载时加载项目列表
onMounted(() => {
  loadProjects()
})
</script>

<style scoped>
.project-dashboard {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(15px);
  padding: 20px;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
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

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.create-btn {
  font-family: '楷体', 'KaiTi', serif;
}

.projects-container {
  flex: 1;
  overflow-y: auto;
  padding: 10px 0;
}

.project-card {
  height: 180px;
  margin-bottom: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 1px solid rgba(108, 117, 125, 0.2);
  overflow: hidden;
}

.project-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
  border-color: #409EFF;
}

.project-card-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.project-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 10px 0;
  color: #303133;
}

.project-goal {
  flex: 1;
  font-size: 14px;
  color: #606266;
  margin: 0 0 10px 0;
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.project-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #909399;
}

.project-date, .project-tasks {
  display: flex;
  align-items: center;
  gap: 4px;
}

.empty-state {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px;
}

.empty-hint {
  color: #909399;
  margin-top: 8px;
}

.dialog-content {
  padding: 0 20px;
}

.dialog-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding: 12px;
  background-color: rgba(64, 158, 255, 0.1);
  border-radius: 4px;
  color: #409EFF;
}

.goal-input {
  width: 100%;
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
  .dashboard-header {
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
  
  .header-left, .header-center, .header-actions {
    width: 100%;
    justify-content: center;
  }
  
  .page-toggle {
    width: 100%;
    max-width: 400px;
  }
}
</style>