import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { v4 as uuidv4 } from 'uuid'

// 项目类型定义
export interface Task {
  id: string
  title: string
  description?: string
  status: 'pending' | 'in_progress' | 'completed'
  priority: 'low' | 'medium' | 'high'
  children?: Task[]
  parentId?: string
  createdAt: string
  updatedAt: string
}

export interface Project {
  id: string
  title: string
  description: string
  tasks: Task[]
  createdAt: string
  updatedAt: string
  status: 'planning' | 'in_progress' | 'completed'
  tags?: string[]
}

// 项目管理存储
const useProjectStore = defineStore('projects', () => {
  // 状态
  const projects = ref<Project[]>([])
  const currentProjectId = ref<string | null>(null)

  // 初始化函数
  function initialize() {
    const savedProjects = localStorage.getItem('projects')
    if (savedProjects) {
      projects.value = JSON.parse(savedProjects)
    }
  }

  // 保存到本地存储
  function saveToLocalStorage() {
    localStorage.setItem('projects', JSON.stringify(projects.value))
  }

  // 获取所有项目
  const getAllProjects = computed(() => {
    return projects.value.sort((a, b) => {
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })
  })

  // 获取当前项目
  const getCurrentProject = computed(() => {
    if (!currentProjectId.value) return null
    return projects.value.find(p => p.id === currentProjectId.value) || null
  })

  // 设置当前项目
  function setCurrentProject(projectId: string | null) {
    currentProjectId.value = projectId
  }

  // 创建新项目
  function createProject(projectData: Partial<Project>): Project {
    const newProject: Project = {
      id: uuidv4(),
      title: projectData.title || '新项目',
      description: projectData.description || '',
      tasks: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: projectData.status || 'planning',
      tags: projectData.tags || []
    }

    projects.value.push(newProject)
    saveToLocalStorage()
    return newProject
  }

  // 更新项目
  function updateProject(projectId: string, updates: Partial<Project>): Project {
    const index = projects.value.findIndex(p => p.id === projectId)
    if (index === -1) throw new Error('项目不存在')

    const updatedProject = {
      ...projects.value[index],
      ...updates,
      updatedAt: new Date().toISOString()
    }

    projects.value[index] = updatedProject
    saveToLocalStorage()
    return updatedProject
  }

  // 删除项目
  function deleteProject(projectId: string): void {
    const index = projects.value.findIndex(p => p.id === projectId)
    if (index === -1) throw new Error('项目不存在')

    projects.value.splice(index, 1)
    if (currentProjectId.value === projectId) {
      currentProjectId.value = null
    }
    saveToLocalStorage()
  }

  // 添加任务到项目
  function addTask(projectId: string, taskData: Partial<Task>): Task {
    const project = projects.value.find(p => p.id === projectId)
    if (!project) throw new Error('项目不存在')

    const newTask: Task = {
      id: uuidv4(),
      title: taskData.title || '新任务',
      description: taskData.description || '',
      status: taskData.status || 'pending',
      priority: taskData.priority || 'medium',
      children: [],
      parentId: taskData.parentId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    if (taskData.parentId) {
      // 添加为子任务
      const addChildTask = (tasks: Task[]): boolean => {
        for (let i = 0; i < tasks.length; i++) {
          if (tasks[i].id === taskData.parentId) {
            tasks[i].children = tasks[i].children || []
            tasks[i].children.push(newTask)
            return true
          }
          if (tasks[i].children && tasks[i].children.length > 0) {
            if (addChildTask(tasks[i].children)) return true
          }
        }
        return false
      }

      if (!addChildTask(project.tasks)) {
        throw new Error('父任务不存在')
      }
    } else {
      // 添加为顶级任务
      project.tasks.push(newTask)
    }

    project.updatedAt = new Date().toISOString()
    saveToLocalStorage()
    return newTask
  }

  // 更新任务
  function updateTask(projectId: string, taskId: string, updates: Partial<Task>): Task {
    const project = projects.value.find(p => p.id === projectId)
    if (!project) throw new Error('项目不存在')

    let updatedTask: Task | null = null

    const updateTaskRecursive = (tasks: Task[]): boolean => {
      for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].id === taskId) {
          updatedTask = {
            ...tasks[i],
            ...updates,
            updatedAt: new Date().toISOString()
          }
          tasks[i] = updatedTask
          return true
        }
        if (tasks[i].children && tasks[i].children.length > 0) {
          if (updateTaskRecursive(tasks[i].children)) return true
        }
      }
      return false
    }

    if (!updateTaskRecursive(project.tasks)) {
      throw new Error('任务不存在')
    }

    project.updatedAt = new Date().toISOString()
    saveToLocalStorage()
    return updatedTask as Task
  }

  // 删除任务
  function deleteTask(projectId: string, taskId: string): void {
    const project = projects.value.find(p => p.id === projectId)
    if (!project) throw new Error('项目不存在')

    const deleteTaskRecursive = (tasks: Task[], parentArray?: Task[]): boolean => {
      for (let i = 0; i < tasks.length; i++) {
        if (tasks[i].id === taskId) {
          tasks.splice(i, 1)
          return true
        }
        if (tasks[i].children && tasks[i].children.length > 0) {
          if (deleteTaskRecursive(tasks[i].children, tasks)) return true
        }
      }
      return false
    }

    if (!deleteTaskRecursive(project.tasks)) {
      throw new Error('任务不存在')
    }

    project.updatedAt = new Date().toISOString()
    saveToLocalStorage()
  }

  // 获取项目统计信息
  function getProjectStats(projectId: string) {
    const project = projects.value.find(p => p.id === projectId)
    if (!project) throw new Error('项目不存在')

    let totalTasks = 0
    let completedTasks = 0
    let inProgressTasks = 0

    const countTasksRecursive = (tasks: Task[]) => {
      for (const task of tasks) {
        totalTasks++
        if (task.status === 'completed') completedTasks++
        if (task.status === 'in_progress') inProgressTasks++
        if (task.children && task.children.length > 0) {
          countTasksRecursive(task.children)
        }
      }
    }

    countTasksRecursive(project.tasks)

    return {
      total: totalTasks,
      completed: completedTasks,
      inProgress: inProgressTasks,
      pending: totalTasks - completedTasks - inProgressTasks,
      completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
    }
  }

  // 初始化存储
  initialize()

  return {
    projects,
    currentProjectId,
    getAllProjects,
    getCurrentProject,
    setCurrentProject,
    createProject,
    updateProject,
    deleteProject,
    addTask,
    updateTask,
    deleteTask,
    getProjectStats
  }
})

// 导出store
export { useProjectStore }