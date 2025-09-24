<template>
  <div class="pomodoro-view">
    <!-- 页面标题和导航 -->
    <div class="pomodoro-header">
      <div class="header-left">
        <h1 class="page-title">
          <el-icon><Timer /></el-icon>
          <span>番茄时钟</span>
        </h1>
        <p class="page-subtitle">专注工作，高效休息</p>
      </div>
      
      <div class="header-center">
        <!-- 页面切换按钮 -->
        <el-segmented 
          v-model="currentPage"
          :options="pageOptions"
          @change="handlePageChange"
          class="page-toggle"
        />
      </div>
      
      <div class="header-actions">
        <!-- 统计按钮 -->
        <el-button 
          @click="showStats = true"
          class="stats-btn"
          :icon="DataAnalysis"
          circle
          title="查看统计"
        />
        
        <!-- 设置按钮 -->
        <el-button 
          @click="showSettings = true"
          class="settings-btn"
          :icon="Setting"
          circle
          title="番茄钟设置"
        />
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div class="pomodoro-content">
      <!-- 左侧：番茄钟主界面 -->
      <div class="timer-section">
        <div class="timer-card">
          <TimerWidget />
        </div>
        
        <!-- 快速任务选择 -->
        <div class="quick-tasks" v-if="recentTasks.length > 0">
          <h3 class="section-title">
            <el-icon><List /></el-icon>
            快速选择任务
          </h3>
          <div class="task-list">
            <div 
              v-for="task in recentTasks" 
              :key="task.id"
              class="task-item"
              :class="{ 'active': timerStore.activeTaskId === task.id }"
              @click="startTaskTimer(task)"
            >
              <div class="task-content">
                <span class="task-title">{{ task.content }}</span>
                <div class="task-meta">
                  <span class="priority-badge" :class="task.priority">
                    {{ getPriorityText(task.priority) }}
                  </span>
                  <span class="pomodoro-count" v-if="task.pomodorosSpent > 0">
                    🍅 {{ task.pomodorosSpent }}
                  </span>
                </div>
              </div>
              <el-button
                type="primary"
                :icon="VideoPlay"
                circle
                size="small"
                v-if="timerStore.activeTaskId !== task.id"
              />
              <el-button
                type="warning"
                :icon="VideoPause"
                circle
                size="small"
                v-else-if="timerStore.isRunning"
              />
            </div>
          </div>
        </div>
      </div>
      
      <!-- 右侧：统计和信息 -->
      <div class="info-section">
        <!-- 今日统计 -->
        <div class="stats-card">
          <h3 class="card-title">
            <el-icon><TrendCharts /></el-icon>
            今日统计
          </h3>
          <div class="stats-grid">
            <div class="stat-item">
              <div class="stat-number">{{ todayStats.pomodoros }}</div>
              <div class="stat-label">完成番茄</div>
            </div>
            <div class="stat-item">
              <div class="stat-number">{{ todayStats.focusTime }}</div>
              <div class="stat-label">专注时间</div>
            </div>
            <div class="stat-item">
              <div class="stat-number">{{ todayStats.tasks }}</div>
              <div class="stat-label">完成任务</div>
            </div>
            <div class="stat-item">
              <div class="stat-number">{{ todayStats.efficiency }}%</div>
              <div class="stat-label">效率指数</div>
            </div>
          </div>
        </div>
        
        <!-- 专注技巧 -->
        <div class="tips-card">
          <h3 class="card-title">
            <el-icon><InfoFilled /></el-icon>
            专注技巧
          </h3>
          <div class="tip-content">
            <div class="tip-item">
              <el-icon class="tip-icon"><Check /></el-icon>
              <span>{{ currentTip }}</span>
            </div>
            <el-button 
              type="text" 
              size="small" 
              @click="nextTip"
              class="next-tip-btn"
            >
              换一个技巧
            </el-button>
          </div>
        </div>
        
        <!-- 番茄钟历史 -->
        <div class="history-card">
          <h3 class="card-title">
            <el-icon><Clock /></el-icon>
            最近完成
          </h3>
          <div class="history-list">
            <div 
              v-for="record in recentHistory" 
              :key="record.id"
              class="history-item"
            >
              <div class="history-time">{{ formatTime(record.completedAt) }}</div>
              <div class="history-task">{{ record.taskTitle }}</div>
              <div class="history-duration">{{ record.duration }}分钟</div>
            </div>
            <div v-if="recentHistory.length === 0" class="empty-history">
              <el-icon><DocumentAdd /></el-icon>
              <span>暂无记录</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 统计对话框 -->
    <el-dialog
      v-model="showStats"
      title="番茄钟统计"
      width="600px"
      class="stats-dialog"
    >
      <div class="detailed-stats">
        <div class="stats-overview">
          <div class="overview-item">
            <div class="overview-number">{{ totalStats.totalPomodoros }}</div>
            <div class="overview-label">总番茄数</div>
          </div>
          <div class="overview-item">
            <div class="overview-number">{{ totalStats.totalHours }}</div>
            <div class="overview-label">总专注时间</div>
          </div>
          <div class="overview-item">
            <div class="overview-number">{{ totalStats.completedTasks }}</div>
            <div class="overview-label">完成任务</div>
          </div>
        </div>
        
        <div class="stats-chart">
          <!-- 这里可以添加图表组件 -->
          <div class="chart-placeholder">
            <el-icon><TrendCharts /></el-icon>
            <span>统计图表功能开发中...</span>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 设置对话框 -->
    <el-dialog
      v-model="showSettings"
      title="番茄钟设置"
      width="500px"
    >
      <div class="settings-content">
        <el-form :model="settingsForm" label-width="120px">
          <el-form-item label="专注时长">
            <el-input-number
              v-model="settingsForm.workDuration"
              :min="1"
              :max="60"
              controls-position="right"
            />
            <span class="unit">分钟</span>
          </el-form-item>
          
          <el-form-item label="短休息时长">
            <el-input-number
              v-model="settingsForm.shortBreakDuration"
              :min="1"
              :max="30"
              controls-position="right"
            />
            <span class="unit">分钟</span>
          </el-form-item>
          
          <el-form-item label="长休息时长">
            <el-input-number
              v-model="settingsForm.longBreakDuration"
              :min="1"
              :max="60"
              controls-position="right"
            />
            <span class="unit">分钟</span>
          </el-form-item>
          
          <el-form-item label="长休息间隔">
            <el-input-number
              v-model="settingsForm.longBreakInterval"
              :min="2"
              :max="10"
              controls-position="right"
            />
            <span class="unit">个番茄后</span>
          </el-form-item>
          
          <el-form-item label="自动开始">
            <el-switch v-model="settingsForm.autoStart" />
            <span class="setting-desc">休息结束后自动开始下一个专注</span>
          </el-form-item>
          
          <el-form-item label="桌面通知">
            <el-switch v-model="settingsForm.notifications" />
            <span class="setting-desc">阶段结束时发送桌面通知</span>
          </el-form-item>
        </el-form>
      </div>
      
      <template #footer>
        <el-button @click="showSettings = false">取消</el-button>
        <el-button type="primary" @click="saveSettings">保存设置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { 
  Timer, 
  DataAnalysis, 
  Setting, 
  List, 
  VideoPlay, 
  VideoPause,
  TrendCharts,
  InfoFilled,
  Check,
  Clock,
  DocumentAdd,
  Document,
  MagicStick,
  Connection
} from '@element-plus/icons-vue'
import TimerWidget from '@/components/TimerWidget.vue'
import { useTimerStore } from '@/stores/timerStore'
import { useLocalNotesStore } from '@/stores/localNotes'
import type { TimerSettings } from '@/stores/timerStore'

const router = useRouter()
const timerStore = useTimerStore()
const notesStore = useLocalNotesStore()

// 响应式数据
const showStats = ref(false)
const showSettings = ref(false)
const currentTipIndex = ref(0)
const currentPage = ref('pomodoro')

// 设置表单
const settingsForm = ref<TimerSettings & { autoStart: boolean; notifications: boolean }>({
  workDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  longBreakInterval: 4,
  autoStart: false,
  notifications: true
})

// 页面切换选项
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

// 专注技巧列表
const focusTips = [
  '开始前先整理桌面，创造一个整洁的工作环境',
  '关闭不必要的通知和应用，减少干扰',
  '在专注时间内只做一件事，避免多任务处理',
  '休息时间离开座位，做一些轻松的活动',
  '保持水分充足，适量饮水有助于保持专注',
  '使用深呼吸技巧，帮助快速进入专注状态',
  '设定明确的目标，知道这个番茄钟要完成什么',
  '如果被打断，记录下来并快速回到任务中'
]

// 计算属性
const recentTasks = computed(() => {
  return notesStore.getAllTodos()
    .filter(todo => !todo.isCompleted)
    .slice(0, 5)
})

const currentTip = computed(() => {
  return focusTips[currentTipIndex.value]
})

const todayStats = computed(() => {
  // 模拟今日统计数据
  return {
    pomodoros: timerStore.pomodorosCompleted,
    focusTime: `${Math.floor(timerStore.pomodorosCompleted * 25 / 60)}h ${(timerStore.pomodorosCompleted * 25) % 60}m`,
    tasks: Math.floor(timerStore.pomodorosCompleted / 2),
    efficiency: Math.min(100, timerStore.pomodorosCompleted * 10 + 60)
  }
})

const totalStats = computed(() => {
  // 模拟总统计数据
  return {
    totalPomodoros: timerStore.pomodorosCompleted + 47,
    totalHours: `${Math.floor((timerStore.pomodorosCompleted + 47) * 25 / 60)}h`,
    completedTasks: Math.floor((timerStore.pomodorosCompleted + 47) / 2.5)
  }
})

const recentHistory = computed(() => {
  // 模拟历史记录
  const history = []
  const now = new Date()
  
  for (let i = 0; i < Math.min(5, timerStore.pomodorosCompleted); i++) {
    const time = new Date(now.getTime() - (i + 1) * 30 * 60 * 1000)
    history.push({
      id: i,
      completedAt: time,
      taskTitle: `任务 ${i + 1}`,
      duration: 25
    })
  }
  
  return history
})

// 方法
function startTaskTimer(task: any) {
  timerStore.startTimerForTask(task.id, task.content)
}

function getPriorityText(priority: string) {
  const map: Record<string, string> = {
    high: '高',
    medium: '中',
    low: '低'
  }
  return map[priority] || '中'
}

function nextTip() {
  currentTipIndex.value = (currentTipIndex.value + 1) % focusTips.length
}

function formatTime(date: Date) {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / (1000 * 60))
  
  if (minutes < 60) {
    return `${minutes}分钟前`
  } else if (minutes < 1440) {
    return `${Math.floor(minutes / 60)}小时前`
  } else {
    return date.toLocaleDateString()
  }
}

function saveSettings() {
  timerStore.updateSettings({
    workDuration: settingsForm.value.workDuration,
    shortBreakDuration: settingsForm.value.shortBreakDuration,
    longBreakDuration: settingsForm.value.longBreakDuration,
    longBreakInterval: settingsForm.value.longBreakInterval
  })
  
  // 保存其他设置到localStorage
  localStorage.setItem('pomodoro-auto-start', String(settingsForm.value.autoStart))
  localStorage.setItem('pomodoro-notifications', String(settingsForm.value.notifications))
  
  showSettings.value = false
}

function loadSettings() {
  settingsForm.value = {
    ...timerStore.settings,
    autoStart: localStorage.getItem('pomodoro-auto-start') === 'true',
    notifications: localStorage.getItem('pomodoro-notifications') !== 'false'
  }
}

// 页面切换处理
function handlePageChange(page: string) {
  currentPage.value = page
  
  switch (page) {
    case 'notes':
      router.push('/notes')
      break
    case 'todos':
      router.push('/todos')
      break
    case 'chat':
      router.push('/chat')
      break
    case 'projects':
      router.push('/projects')
      break
    case 'pomodoro':
      // 已经在番茄钟页面，无需跳转
      break
  }
}

// 生命周期
onMounted(() => {
  timerStore.init()
  loadSettings()
  
  // 随机显示一个技巧
  currentTipIndex.value = Math.floor(Math.random() * focusTips.length)
})
</script>

<style scoped>
.pomodoro-view {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.pomodoro-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  color: white;
  gap: 20px;
}

.header-left {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.header-center {
  display: flex;
  align-items: center;
  flex: 2;
  justify-content: center;
}

.page-toggle {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 4px;
}

.page-toggle :deep(.el-segmented__item) {
  color: rgba(255, 255, 255, 0.8);
  border: none;
  background: transparent;
  transition: all 0.3s ease;
}

.page-toggle :deep(.el-segmented__item.is-selected) {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  font-weight: 600;
}

.page-toggle :deep(.el-segmented__item:hover) {
  color: white;
  background: rgba(255, 255, 255, 0.15);
}

.page-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 32px;
  font-weight: 700;
  margin: 0;
}

.page-subtitle {
  font-size: 16px;
  opacity: 0.8;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
  flex: 1;
  justify-content: flex-end;
}

.stats-btn, .settings-btn {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: white;
  transition: all 0.3s ease;
}

.stats-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: scale(1.05);
}

.settings-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: rotate(90deg);
}

.pomodoro-content {
  display: grid;
  grid-template-columns: 1fr 400px;
  gap: 30px;
  max-width: 1400px;
  margin: 0 auto;
}

.timer-section {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.timer-card {
  background: white;
  border-radius: 20px;
  padding: 0;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}

.quick-tasks {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 16px 0;
  color: #374151;
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background: #f8fafc;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 2px solid transparent;
}

.task-item:hover {
  background: #e2e8f0;
  transform: translateY(-2px);
}

.task-item.active {
  background: #fef3c7;
  border-color: #f59e0b;
}

.task-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.task-title {
  font-weight: 500;
  color: #1f2937;
}

.task-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}

.priority-badge {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.priority-badge.high {
  background: #fee2e2;
  color: #dc2626;
}

.priority-badge.medium {
  background: #fef3c7;
  color: #d97706;
}

.priority-badge.low {
  background: #dcfce7;
  color: #16a34a;
}

.pomodoro-count {
  font-size: 12px;
  color: #6b7280;
}

.info-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stats-card, .tips-card, .history-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 16px 0;
  color: #374151;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.stat-item {
  text-align: center;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
}

.stat-number {
  font-size: 24px;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  color: #6b7280;
}

.tip-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tip-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  line-height: 1.5;
}

.tip-icon {
  color: #10b981;
  margin-top: 2px;
  flex-shrink: 0;
}

.next-tip-btn {
  align-self: flex-start;
  padding: 0;
  font-size: 12px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f1f5f9;
}

.history-item:last-child {
  border-bottom: none;
}

.history-time {
  font-size: 12px;
  color: #6b7280;
}

.history-task {
  flex: 1;
  margin: 0 12px;
  font-size: 14px;
  color: #374151;
}

.history-duration {
  font-size: 12px;
  color: #f59e0b;
  font-weight: 500;
}

.empty-history {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  color: #9ca3af;
  font-size: 14px;
}

.detailed-stats {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.stats-overview {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.overview-item {
  text-align: center;
  padding: 20px;
  background: #f8fafc;
  border-radius: 12px;
}

.overview-number {
  font-size: 32px;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 8px;
}

.overview-label {
  font-size: 14px;
  color: #6b7280;
}

.chart-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px;
  background: #f8fafc;
  border-radius: 12px;
  color: #9ca3af;
}

.settings-content .unit {
  margin-left: 8px;
  color: #6b7280;
  font-size: 14px;
}

.setting-desc {
  margin-left: 12px;
  font-size: 12px;
  color: #6b7280;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .pomodoro-content {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  
  .info-section {
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    display: grid;
  }
}

@media (max-width: 768px) {
  .pomodoro-view {
    padding: 16px;
  }
  
  .page-title {
    font-size: 24px;
  }
  
  .pomodoro-header {
    flex-direction: column;
    gap: 16px;
    text-align: center;
  }
  
  .header-left,
  .header-center,
  .header-actions {
    flex: none;
    width: 100%;
    justify-content: center;
  }
  
  .page-toggle {
    width: 100%;
    max-width: 400px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .stats-overview {
    grid-template-columns: 1fr;
  }
}
</style>