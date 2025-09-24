<template>
  <div class="project-management">
    <!-- 左右分栏布局 -->
    <div class="layout-container">
      <!-- 左侧项目列表 -->
      <div class="left-panel">
        <div class="panel-header">
          <h2 class="panel-title">我的项目</h2>
          <el-button 
            type="primary" 
            @click="showCreateProjectDialog = true"
            :icon="Plus"
            class="create-btn"
          >
            创建项目
          </el-button>
        </div>
        
        <!-- 项目列表 -->
        <div class="project-list" v-if="projects.length > 0">
          <div
            v-for="project in projectList" 
            :key="project.id"
            class="project-item"
            :class="{ 'active': selectedProjectId === project.id }"
          >
            <BackgroundGradient 
              class="project-gradient"
              :animate="true"
              :opacity="selectedProjectId === project.id ? 0.7 : 0.5"
              :blur-size="40"
              border-radius="0.75rem"
            >
              <div class="project-item-content" @click="selectProject(project.id)">
                <h3 class="item-title">{{ project.title }}</h3>
                <div class="item-meta">
                  <span class="item-date">
                    <el-icon><Calendar /></el-icon>
                    {{ formatDate(project.createdAt) }}
                  </span>
                  <span class="item-tasks">
                    <el-icon><List /></el-icon>
                    {{ getTaskCount(project.id) }} 个任务
                  </span>
                </div>
              </div>
              <el-button
                class="delete-project-btn"
                size="small"
                type="danger"
                circle
                @click.stop="confirmDeleteProject(project.id)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </BackgroundGradient>
          </div>
        </div>
        
        <!-- 空状态提示 -->
        <div class="empty-projects" v-else>
          <el-empty description="暂无项目" :image-size="100">
            <template #description>
              <p>您还没有创建任何项目</p>
            </template>
          </el-empty>
        </div>
      </div>
      
      <!-- 右侧项目详情/任务树 -->
      <div class="right-panel">
        <!-- 页面标题区域 -->
        <div class="panel-header">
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
          <div class="header-actions" v-if="currentProject">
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
        
        <!-- 项目详情区域 -->
        <div class="project-detail" v-if="currentProject">
          <div class="project-info">
            <h2 class="project-title">{{ currentProject.name }}</h2>
            <p class="project-goal">{{ currentProject.goalPrompt }}</p>
            <div class="project-meta">
              <span class="project-date">
                <el-icon><Calendar /></el-icon>
                创建于 {{ formatDate(currentProject.createdAt) }}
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
              v-if="tasks.length > 0" 
              :tasks="rootTasks" 
              @task-update="handleTaskUpdate"
              @task-decompose="handleTaskDecompose"
              @task-reorder="handleTaskReorder"
              @task-assist="handleTaskAssist"
              @add-subtask="addSubTask"
              @delete-task="deleteTask"
            />
            
            <!-- 空状态提示 -->
            <el-empty 
              v-else 
              description="暂无任务" 
              :image-size="150"
            >
              <template #description>
                <p>该项目还没有任何任务</p>
              </template>
            </el-empty>
          </div>
        </div>
        
        <!-- 未选择项目时的提示 -->
        <div class="no-project-selected" v-else>
          <el-empty description="未选择项目" :image-size="200">
            <template #description>
              <p>请从左侧选择一个项目，或创建新项目</p>
            </template>
            <el-button type="primary" @click="showCreateProjectDialog = true">创建新项目</el-button>
          </el-empty>
        </div>
      </div>
    </div>
    
    <!-- 创建项目对话框 -->
    <el-dialog
      v-model="showCreateProjectDialog"
      title="创建新项目"
      width="500px"
      class="create-project-dialog"
    >
      <BackgroundGradient 
        class="dialog-gradient"
        :animate="true"
        :opacity="0.3"
        :blur-size="80"
        border-radius="1rem"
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
            <el-form-item label="AI任务分析" prop="useAiAnalysis">
              <el-switch
                v-model="createProjectForm.useAiAnalysis"
                active-text="启用AI自动分析任务"
                inactive-text="使用默认任务模板"
              />
            </el-form-item>
          </el-form>
        </div>
      </BackgroundGradient>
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
    
    <!-- 暂时移除AI助手对话面板 -->
    <!-- <el-drawer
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
    </el-drawer> -->
    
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
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Document,
  List,
  Timer,
  Connection,
  MagicStick,
  Plus,
  Calendar,
  Check,
  ChatDotRound,
  InfoFilled,
  ArrowDown,
  ArrowUp,
  Delete
} from '@element-plus/icons-vue'
import BackgroundGradient from '../components/BackgroundGradient.vue'
import { formatDistanceToNow } from 'date-fns'
import zhCN from 'date-fns/locale/zh-CN'
import TaskTree from '../components/TaskTree.vue'
// 暂时移除AiAssistantPanel导入，简化组件
// import AiAssistantPanel from '@/components/AiAssistantPanel.vue'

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

// 响应式数据
const projects = ref<Project[]>([])
const currentProject = ref<Project | null>(null)
const tasks = ref<Task[]>([])
const showCreateProjectDialog = ref(false)
const showAiAssistant = ref(false)
const showReportDialog = ref(false)
const creating = ref(false)
const generatingReport = ref(false)
const projectReport = ref('')
const assistantContext = ref('')

const createProjectForm = ref({
  goalPrompt: '',
  useAiAnalysis: true
})

// 页面加载时初始化
onMounted(() => {
  // 设置当前页面
  currentPage.value = 'projects'
  // 加载项目列表
  loadProjects()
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

// 计算属性
const rootTasks = computed(() => {
  if (!currentProject.value) return []
  return tasks.value
    .filter(task => task.parentTaskId === null && task.projectId === currentProject.value?.id)
    .sort((a, b) => a.order - b.order)
})

const totalTasksCount = computed(() => {
  if (!currentProject.value) return 0
  return tasks.value.filter(task => task.projectId === currentProject.value?.id).length
})

const completedTasksCount = computed(() => {
  if (!currentProject.value) return 0
  return tasks.value.filter(task => task.projectId === currentProject.value?.id && task.isCompleted).length
})

const formattedReport = computed(() => {
  if (!projectReport.value) return ''
  return projectReport.value.replace(/\n/g, '<br>')
})

// 方法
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

const loadProjects = async () => {
  try {
    // 从localStorage加载项目列表
    const savedProjects = localStorage.getItem('projects')
    
    if (savedProjects) {
      // 解析保存的项目数据
      const parsedProjects = JSON.parse(savedProjects)
      
      // 转换为当前组件使用的项目格式
      projects.value = parsedProjects.map(p => ({
        id: p.id,
        name: p.title || p.name,
        goalPrompt: p.description || p.goalPrompt,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt
      }))
    }
    
    // 如果没有项目，添加示例项目
    if (projects.value.length === 0) {
      // 创建示例项目
      const exampleProject = {
        id: Date.now().toString(),
        title: '个人博客网站',
        description: '我想在三个月内上线一个个人博客网站',
        tasks: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'planning'
      }
      
      // 保存到localStorage
      saveProjectsToLocalStorage([exampleProject])
      
      // 添加到本地列表
      projects.value.push({
        id: exampleProject.id,
        name: exampleProject.title,
        goalPrompt: exampleProject.description,
        createdAt: exampleProject.createdAt,
        updatedAt: exampleProject.updatedAt
      })
    }
  } catch (error) {
    ElMessage.error('加载项目列表失败')
    console.error('加载项目列表失败:', error)
  }
}

// 保存项目到localStorage
const saveProjectsToLocalStorage = (projectsToSave) => {
  try {
    // 获取现有项目
    const existingProjectsStr = localStorage.getItem('projects')
    let existingProjects = []
    
    if (existingProjectsStr) {
      existingProjects = JSON.parse(existingProjectsStr)
    }
    
    // 合并新项目和现有项目
    const allProjects = [...existingProjects]
    
    // 添加或更新项目
    projectsToSave.forEach(project => {
      const index = allProjects.findIndex(p => p.id === project.id)
      if (index >= 0) {
        allProjects[index] = project
      } else {
        allProjects.push(project)
      }
    })
    
    // 保存到localStorage
    localStorage.setItem('projects', JSON.stringify(allProjects))
  } catch (error) {
    console.error('保存项目失败:', error)
    ElMessage.error('保存项目失败')
  }
}

// 保存任务到localStorage
const saveTasksToLocalStorage = () => {
  if (!currentProject.value) return
  
  const projectId = currentProject.value.id
  const savedProjects = localStorage.getItem('projects')
  
  if (savedProjects) {
    const parsedProjects = JSON.parse(savedProjects)
    const projectIndex = parsedProjects.findIndex(p => p.id === projectId)
    
    if (projectIndex >= 0) {
      // 转换任务格式以适应存储格式
      const tasksToSave = tasks.value.map(task => ({
        id: task.id,
        projectId: task.projectId,
        parentId: task.parentTaskId,
        content: task.content,
        completed: task.isCompleted,
        order: task.order
      }))
      
      parsedProjects[projectIndex].tasks = tasksToSave
      localStorage.setItem('projects', JSON.stringify(parsedProjects))
    }
  }
}

// 删除任务
const deleteTask = (taskId: string) => {
  // 找到要删除的任务及其所有子任务
  const taskIdsToDelete = [taskId]
  const findChildTasks = (parentId: string) => {
    const childTasks = tasks.value.filter(t => t.parentTaskId === parentId)
    childTasks.forEach(child => {
      taskIdsToDelete.push(child.id)
      findChildTasks(child.id)
    })
  }
  findChildTasks(taskId)

  // 删除任务及其子任务
  tasks.value = tasks.value.filter(t => !taskIdsToDelete.includes(t.id))
  
  // 保存到localStorage
  saveTasksToLocalStorage()
  
  ElMessage.success('任务删除成功')
}

const loadProjectTasks = async (projectId: string) => {
  try {
    // 从localStorage获取项目数据
    const savedProjects = localStorage.getItem('projects')
    if (!savedProjects) {
      tasks.value = []
      return
    }
    
    // 解析项目数据
    const parsedProjects = JSON.parse(savedProjects)
    const project = parsedProjects.find(p => p.id === projectId)
    
    if (!project || !project.tasks) {
      // 如果没有找到项目或项目没有任务，创建默认任务
      createDefaultTasks(projectId)
      return
    }
    
    // 转换任务格式
    const projectTasks = project.tasks.map(task => ({
      id: task.id,
      projectId: task.projectId || projectId,
      parentTaskId: task.parentId || null,
      content: task.content,
      isCompleted: task.completed || false,
      order: task.order || 0
    }))
    
    // 构建任务树
    const tasksMap = new Map<string, Task>()
    projectTasks.forEach(task => {
      tasksMap.set(task.id, { ...task, children: [] })
    })
    
    projectTasks.forEach(task => {
      if (task.parentTaskId) {
        const parent = tasksMap.get(task.parentTaskId)
        if (parent && parent.children) {
          parent.children.push(tasksMap.get(task.id) as Task)
        }
      }
    })
    
    tasks.value = projectTasks
  } catch (error) {
    ElMessage.error('加载任务列表失败')
    console.error('加载任务列表失败:', error)
  }
}

// 创建默认任务
const createDefaultTasks = (projectId: string) => {
  // 默认任务数据
  const defaultTasks = [
    {
      id: '101',
      projectId,
      parentTaskId: null,
      content: '需求分析',
      isCompleted: false,
      order: 1
    },
    {
      id: '102',
      projectId,
      parentTaskId: null,
      content: '设计阶段',
      isCompleted: false,
      order: 2
    },
    {
      id: '103',
      projectId,
      parentTaskId: null,
      content: '开发阶段',
      isCompleted: false,
      order: 3
    },
    {
      id: '104',
      projectId,
      parentTaskId: '102',
      content: '页面原型设计',
      isCompleted: false,
      order: 1
    },
    {
      id: '105',
      projectId,
      parentTaskId: '102',
      content: '数据库设计',
      isCompleted: false,
      order: 2
    },
    {
      id: '106',
      projectId,
      parentTaskId: '103',
      content: '前端开发',
      isCompleted: false,
      order: 1
    },
    {
      id: '107',
      projectId,
      parentTaskId: '103',
      content: '后端开发',
      isCompleted: false,
      order: 2
    }
  ]
  
  tasks.value = defaultTasks
  
  // 更新项目的任务列表
  const savedProjects = localStorage.getItem('projects')
  if (savedProjects) {
    const parsedProjects = JSON.parse(savedProjects)
    const projectIndex = parsedProjects.findIndex(p => p.id === projectId)
    
    if (projectIndex >= 0) {
      // 转换任务格式以适应存储格式
      const tasksToSave = defaultTasks.map(task => ({
        id: task.id,
        projectId: task.projectId,
        parentId: task.parentTaskId,
        content: task.content,
        completed: task.isCompleted,
        order: task.order
      }))
      
      parsedProjects[projectIndex].tasks = tasksToSave
      localStorage.setItem('projects', JSON.stringify(parsedProjects))
    }
  }
}

const selectProject = (project: Project) => {
  currentProject.value = project
  // 保存当前项目ID到localStorage
  localStorage.setItem('currentProjectId', project.id)
  loadProjectTasks(project.id)
}

// 确认删除项目
const confirmDeleteProject = (project: Project) => {
  ElMessageBox.confirm(
    `确定要删除项目 "${project.name}" 吗？此操作将删除项目及其所有任务，且不可恢复。`,
    '删除项目',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    deleteProject(project.id)
  }).catch(() => {
    // 用户取消操作
  })
}

// 删除项目
const deleteProject = (projectId: string) => {
  try {
    // 从localStorage获取项目数据
    const savedProjects = localStorage.getItem('projects')
    if (!savedProjects) return
    
    // 解析项目数据
    const parsedProjects = JSON.parse(savedProjects)
    
    // 过滤掉要删除的项目
    const updatedProjects = parsedProjects.filter(p => p.id !== projectId)
    
    // 保存更新后的项目列表
    localStorage.setItem('projects', JSON.stringify(updatedProjects))
    
    // 更新本地项目列表
    projects.value = projects.value.filter(p => p.id !== projectId)
    
    // 如果删除的是当前选中的项目，清空当前项目
    if (currentProject.value && currentProject.value.id === projectId) {
      currentProject.value = null
      tasks.value = []
      localStorage.removeItem('currentProjectId')
    }
    
    ElMessage.success('项目删除成功')
  } catch (error) {
    ElMessage.error('删除项目失败')
    console.error('删除项目失败:', error)
  }
}

const createProject = async () => {
  try {
    // 表单验证
    await createProjectFormRef.value.validate()
    
    creating.value = true
    
    // 模拟API调用延迟和卡片飞入动画
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // 创建新项目
    const newProject = {
      id: Date.now().toString(),
      title: extractProjectName(createProjectForm.value.goalPrompt),
      description: createProjectForm.value.goalPrompt,
      tasks: [],
      status: 'planning',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    // 根据用户选择决定是否使用AI分析任务
    if (createProjectForm.value.useAiAnalysis) {
      // 自动分析项目目标并生成任务
      const generatedTasks = analyzeProjectAndGenerateTasks(newProject.title, newProject.description)
      newProject.tasks = generatedTasks
      ElMessage.success('项目创建成功并已自动分析任务')
    } else {
      // 使用默认任务模板
      newProject.tasks = generateDefaultProjectTasks()
      ElMessage.success('项目创建成功')
    }
    
    // 保存到localStorage
    saveProjectsToLocalStorage([newProject])
    
    // 添加到本地列表显示
    projects.value.unshift({
      id: newProject.id,
      name: newProject.title,
      goalPrompt: newProject.description,
      createdAt: newProject.createdAt,
      updatedAt: newProject.updatedAt
    })
    
    // 关闭对话框并重置表单
    showCreateProjectDialog.value = false
    createProjectForm.value.goalPrompt = ''
    createProjectForm.value.useAiAnalysis = true
    
    // 选择新创建的项目
    selectProject(projects.value[0])
  } catch (error) {
    ElMessage.error('创建项目失败')
    console.error('创建项目失败:', error)
  } finally {
    creating.value = false
  }
}

// 分析项目并生成任务
const analyzeProjectAndGenerateTasks = (projectName, projectDescription) => {
  // 这里可以接入AI分析，目前使用模板生成任务
  const projectType = determineProjectType(projectName, projectDescription)
  
  // 根据项目类型生成不同的任务模板
  let tasks = []
  
  if (projectType === 'website') {
    tasks = generateWebsiteProjectTasks()
  } else if (projectType === 'app') {
    tasks = generateAppProjectTasks()
  } else if (projectType === 'research') {
    tasks = generateResearchProjectTasks()
  } else {
    tasks = generateDefaultProjectTasks()
  }
  
  return tasks
}

// 确定项目类型
const determineProjectType = (name, description) => {
  const text = (name + ' ' + description).toLowerCase()
  
  if (text.includes('网站') || text.includes('网页') || text.includes('web') || text.includes('site')) {
    return 'website'
  } else if (text.includes('应用') || text.includes('app') || text.includes('小程序')) {
    return 'app'
  } else if (text.includes('研究') || text.includes('调研') || text.includes('分析') || text.includes('报告')) {
    return 'research'
  } else {
    return 'default'
  }
}

// 生成网站项目任务
const generateWebsiteProjectTasks = () => {
  const timestamp = Date.now()
  const task1Id = `task-${timestamp}-1`
  const task2Id = `task-${timestamp}-2`
  
  return [
    {
      id: task1Id,
      content: '需求分析与规划',
      completed: false,
      parentId: null,
      order: 1
    },
    {
      id: task2Id,
      content: '网站设计',
      completed: false,
      parentId: null,
      order: 2
    },
    {
      id: `task-${timestamp}-3`,
      content: '前端开发',
      completed: false,
      parentId: null,
      order: 3
    },
    {
      id: `task-${timestamp}-4`,
      content: '后端开发',
      completed: false,
      parentId: null,
      order: 4
    },
    {
      id: `task-${timestamp}-5`,
      content: '测试与部署',
      completed: false,
      parentId: null,
      order: 5
    },
    {
      id: `task-${timestamp}-6`,
      content: '收集用户需求',
      completed: false,
      parentId: task1Id,
      order: 1
    },
    {
      id: `task-${timestamp}-7`,
      content: '确定网站功能',
      completed: false,
      parentId: task1Id,
      order: 2
    },
    {
      id: `task-${timestamp}-8`,
      content: '设计网站原型',
      completed: false,
      parentId: task2Id,
      order: 1
    },
    {
      id: `task-${timestamp}-9`,
      content: '设计UI界面',
      completed: false,
      parentId: task2Id,
      order: 2
    }
  ]
}

// 生成应用项目任务
const generateAppProjectTasks = () => {
  const timestamp = Date.now()
  const task1Id = `task-${timestamp}-1`
  const task2Id = `task-${timestamp}-2`
  
  return [
    {
      id: task1Id,
      content: '需求分析',
      completed: false,
      parentId: null,
      order: 1
    },
    {
      id: task2Id,
      content: '应用设计',
      completed: false,
      parentId: null,
      order: 2
    },
    {
      id: `task-${timestamp}-3`,
      content: '开发阶段',
      completed: false,
      parentId: null,
      order: 3
    },
    {
      id: `task-${timestamp}-4`,
      content: '测试阶段',
      completed: false,
      parentId: null,
      order: 4
    },
    {
      id: `task-${timestamp}-5`,
      content: '发布上线',
      completed: false,
      parentId: null,
      order: 5
    },
    {
      id: `task-${timestamp}-6`,
      content: '用户调研',
      completed: false,
      parentId: task1Id,
      order: 1
    },
    {
      id: `task-${timestamp}-7`,
      content: '功能规划',
      completed: false,
      parentId: task1Id,
      order: 2
    },
    {
      id: `task-${timestamp}-8`,
      content: 'UI/UX设计',
      completed: false,
      parentId: task2Id,
      order: 1
    }
  ]
}

// 生成研究项目任务
const generateResearchProjectTasks = () => {
  const timestamp = Date.now()
  const task1Id = `task-${timestamp}-1`
  const task2Id = `task-${timestamp}-2`
  
  return [
    {
      id: task1Id,
      content: '研究背景调查',
      completed: false,
      parentId: null,
      order: 1
    },
    {
      id: task2Id,
      content: '制定研究计划',
      completed: false,
      parentId: null,
      order: 2
    },
    {
      id: `task-${timestamp}-3`,
      content: '数据收集',
      completed: false,
      parentId: null,
      order: 3
    },
    {
      id: `task-${timestamp}-4`,
      content: '数据分析',
      completed: false,
      parentId: null,
      order: 4
    },
    {
      id: `task-${timestamp}-5`,
      content: '撰写报告',
      completed: false,
      parentId: null,
      order: 5
    },
    {
      id: `task-${timestamp}-6`,
      content: '文献综述',
      completed: false,
      parentId: task1Id,
      order: 1
    },
    {
      id: `task-${timestamp}-7`,
      content: '确定研究方法',
      completed: false,
      parentId: task2Id,
      order: 1
    }
  ]
}

// 生成默认项目任务
const generateDefaultProjectTasks = () => {
  const timestamp = Date.now()
  
  return [
    {
      id: `task-${timestamp}-1`,
      content: '项目启动',
      completed: false,
      parentId: null,
      order: 1
    },
    {
      id: `task-${timestamp}-2`,
      content: '需求分析',
      completed: false,
      parentId: null,
      order: 2
    },
    {
      id: `task-${timestamp}-3`,
      content: '设计阶段',
      completed: false,
      parentId: null,
      order: 3
    },
    {
      id: `task-${timestamp}-4`,
      content: '执行阶段',
      completed: false,
      parentId: null,
      order: 4
    },
    {
      id: `task-${timestamp}-5`,
      content: '验收阶段',
      completed: false,
      parentId: null,
      order: 5
    },
    {
      id: `task-${timestamp}-6`,
      content: '项目总结',
      completed: false,
      parentId: null,
      order: 6
    }
  ]
}

const handleTaskUpdate = (taskId: string, isCompleted: boolean) => {
  const task = tasks.value.find(t => t.id === taskId)
  if (task) {
    task.isCompleted = isCompleted
    // 保存到localStorage
    saveTasksToLocalStorage()
    // 实际项目中应该调用API更新任务状态
    ElMessage.success(`任务${isCompleted ? '已完成' : '已取消完成'}`)
  }
}

const handleTaskDecompose = (taskId: string) => {
  // 获取当前任务
  const task = tasks.value.find(t => t.id === taskId)
  if (!task) {
    ElMessage.error('任务不存在')
    return
  }
  
  // 打开对话框让用户输入子任务
  ElMessageBox.prompt('请输入子任务，多个子任务请用逗号分隔', '分解任务', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputPlaceholder: '例如：研究需求,设计方案,编写代码'
  }).then(({ value }) => {
    if (!value) {
      ElMessage.warning('请输入子任务内容')
      return
    }
    
    // 分割子任务内容
    const subtaskContents = value.split(',').map(item => item.trim()).filter(item => item)
    
    if (subtaskContents.length === 0) {
      ElMessage.warning('请输入有效的子任务内容')
      return
    }
    
    // 创建子任务
    const newTasks = subtaskContents.map((content, index) => ({
      id: `sub-${Date.now()}-${index}`,
      projectId: task.projectId,
      parentTaskId: task.id,
      content,
      isCompleted: false,
      order: index + 1
    }))
    
    // 添加到任务列表
    tasks.value.push(...newTasks)
    
    // 保存到localStorage
    saveTasksToLocalStorage()
    
    // 重新构建任务树
    buildTaskTree()
    
    ElMessage.success(`成功创建 ${newTasks.length} 个子任务`)
  }).catch(() => {
    // 用户取消操作
  })
}

// 添加单个子任务
const addSubTask = (parentTaskId: string) => {
  // 获取父任务
  const parentTask = tasks.value.find(t => t.id === parentTaskId)
  if (!parentTask) {
    ElMessage.error('父任务不存在')
    return
  }
  
  // 打开对话框让用户输入子任务内容
  ElMessageBox.prompt('请输入子任务内容', '添加子任务', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputPlaceholder: '请输入子任务内容'
  }).then(({ value }) => {
    if (!value) {
      ElMessage.warning('子任务内容不能为空')
      return
    }
    
    // 获取当前父任务下的最大排序值
    const childTasks = tasks.value.filter(t => t.parentTaskId === parentTaskId)
    const maxOrder = childTasks.length > 0 
      ? Math.max(...childTasks.map(t => t.order))
      : 0
    
    // 创建子任务
    const newTask = {
      id: Date.now().toString(),
      projectId: parentTask.projectId,
      parentTaskId: parentTask.id,
      content: value,
      isCompleted: false,
      order: maxOrder + 1
    }
    
    // 添加到任务列表
    tasks.value.push(newTask)
    
    // 保存到localStorage
    saveTasksToLocalStorage()
    
    ElMessage.success('子任务添加成功')
  }).catch(() => {
    // 用户取消操作
  })
}

const handleTaskReorder = (taskIds: string[]) => {
  // 更新任务顺序
  taskIds.forEach((id, index) => {
    const task = tasks.value.find(t => t.id === id)
    if (task) {
      task.order = index + 1
    }
  })
  // 保存到localStorage
  saveTasksToLocalStorage()
  // 实际项目中应该调用API更新任务顺序
  ElMessage.success('任务顺序已更新')
}

const handleTaskAssist = (taskId: string) => {
  const task = tasks.value.find(t => t.id === taskId)
  if (task) {
    // 暂时注释AI助手相关功能
    // assistantContext.value = `关于任务「${task.content}」，您有什么问题？`
    // showAiAssistant.value = true
    ElMessage.info(`您点击了任务「${task.content}」的AI助手按钮`)
  }
}

// 暂时注释AI助手相关功能
// const handleAiAssistantMessage = (message: string) => {
//   // 实际项目中应该调用API获取AI回复
//   console.log('发送给AI助手的消息:', message)
// }

const generateReport = async () => {
  if (!currentProject.value) return
  
  showReportDialog.value = true
  generatingReport.value = true
  
  try {
    // 模拟API调用延迟
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // 模拟生成报告
    const completedCount = completedTasksCount.value
    const totalCount = totalTasksCount.value
    const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
    
    projectReport.value = `# ${currentProject.value.name} - 项目进度报告\n\n` +
      `## 项目概述\n\n${currentProject.value.goalPrompt}\n\n` +
      `## 进度概况\n\n- 总任务数: ${totalCount}\n` +
      `- 已完成任务: ${completedCount}\n` +
      `- 完成率: ${progress}%\n\n` +
      `## 任务详情\n\n${generateTasksReport(rootTasks.value)}\n\n` +
      `## 下一步计划\n\n1. 继续推进未完成的任务\n` +
      `2. 重点关注开发阶段的任务\n` +
      `3. 定期检查项目进度，确保按时完成\n\n` +
      `报告生成时间: ${new Date().toLocaleString()}`
  } catch (error) {
    ElMessage.error('生成报告失败')
    console.error('生成报告失败:', error)
  } finally {
    generatingReport.value = false
  }
}

const generateTasksReport = (tasks: Task[], level = 0): string => {
  if (!tasks || tasks.length === 0) return ''
  
  let report = ''
  tasks.forEach(task => {
    const indent = '  '.repeat(level)
    const status = task.isCompleted ? '✅' : '⬜'
    report += `${indent}- ${status} ${task.content}\n`
    
    if (task.children && task.children.length > 0) {
      report += generateTasksReport(task.children, level + 1)
    }
  })
  
  return report
}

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

const expandAll = () => {
  // 实际项目中应该调用TaskTree组件的方法
  ElMessage.info('展开所有任务')
}

const collapseAll = () => {
  // 实际项目中应该调用TaskTree组件的方法
  ElMessage.info('收起所有任务')
}

const extractProjectName = (goalPrompt: string): string => {
  // 简单实现：取前10个字符作为项目名称
  const name = goalPrompt.trim().substring(0, 10)
  return name.length < 10 ? name : name + '...'
}

const formatDate = (dateString: string): string => {
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true, locale: zhCN })
  } catch (error) {
    return '未知时间'
  }
}

const getTaskCount = (projectId: string): number => {
  // 从localStorage获取项目数据
  const savedProjects = localStorage.getItem('projects')
  if (!savedProjects) return 0
  
  // 解析项目数据
  const parsedProjects = JSON.parse(savedProjects)
  const project = parsedProjects.find(p => p.id === projectId)
  
  // 如果找到项目并且有任务，返回任务数量
  if (project && project.tasks) {
    return project.tasks.length
  }
  
  return 0
}

// 组件挂载时加载项目列表
onMounted(() => {
  loadProjects()
  // 设置当前页面为projects
  currentPage.value = 'projects'
})
</script>

<style scoped>
.project-management {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(15px);
}

.layout-container {
  display: flex;
  height: 100%;
  overflow: hidden;
}

/* 左侧面板样式 */
.left-panel {
  width: 280px;
  border-right: 1px solid rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  background-color: rgba(245, 247, 250, 0.8);
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.panel-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  color: #303133;
}

.project-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.project-item {
  position: relative;
  margin-bottom: 15px;
  border-radius: 12px;
  transition: all 0.3s;
  overflow: hidden;
}

.project-item:hover {
  transform: translateY(-2px);
}

.project-item.active {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.project-gradient {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.project-item-content {
  flex: 1;
  padding: 15px;
  cursor: pointer;
  color: white;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.delete-project-btn {
  opacity: 0;
  transition: opacity 0.3s;
  margin-right: 10px;
  background-color: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
}

.delete-project-btn:hover {
  background-color: rgba(255, 255, 255, 0.3);
  color: white;
}

.project-item:hover .delete-project-btn {
  opacity: 1;
}

.item-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 8px 0;
  color: white;
}

.item-meta {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
}

.item-date, .item-tasks {
  display: flex;
  align-items: center;
  gap: 4px;
}

.empty-projects {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
}

/* 右侧面板样式 */
.right-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 20px;
}

.detail-header {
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

.project-info {
  margin-bottom: 24px;
  padding: 16px;
  background-color: rgba(245, 247, 250, 0.8);
  border-radius: 8px;
  border: 1px solid rgba(0, 0, 0, 0.05);
}

.project-title {
  font-size: 22px;
  font-weight: 600;
  margin: 0 0 8px 0;
  color: #303133;
}

.project-goal {
  font-size: 14px;
  color: #606266;
  margin: 0 0 16px 0;
  line-height: 1.5;
}

.project-meta {
  display: flex;
  justify-content: space-between;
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
  background-color: white;
  border-radius: 8px;
  border: 1px solid rgba(0, 0, 0, 0.05);
  padding: 16px;
}

.tasks-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  color: #303133;
}

.tasks-actions {
  display: flex;
  gap: 8px;
}

.no-project-selected {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px;
}

/* 对话框样式 */
.dialog-gradient {
  padding: 20px;
  border-radius: 1rem;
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
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: white;
}

.dialog-hint .el-icon {
  margin-right: 8px;
  font-size: 16px;
  color: rgba(255, 255, 255, 0.9);
}

.goal-input {
  width: 100%;
}

.el-form-item.is-success .el-form-item__content {
  display: flex;
  align-items: center;
}

.el-switch {
  margin-right: 10px;
}

.dialog-gradient .el-form-item__label {
  color: white;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}

.report-content {
  min-height: 300px;
  max-height: 500px;
  overflow-y: auto;
  padding: 16px;
  background-color: #f5f7fa;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  white-space: pre-wrap;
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
  .layout-container {
    flex-direction: column;
  }
  
  .left-panel {
    width: 100%;
    height: 200px;
    border-right: none;
    border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  }
  
  .detail-header {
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