<template>
  <div class="timer-widget" :class="{ 'timer-active': timerStore.isRunning }">
    <!-- 计时器显示 -->
    <div class="timer-display">
      <div class="timer-circle">
        <svg class="progress-ring" width="120" height="120">
          <circle
            class="progress-ring-background"
            stroke="#374151"
            stroke-width="4"
            fill="transparent"
            r="52"
            cx="60"
            cy="60"
          />
          <circle
            class="progress-ring-progress"
            :stroke="phaseColor"
            stroke-width="4"
            fill="transparent"
            r="52"
            cx="60"
            cy="60"
            :stroke-dasharray="circumference"
            :stroke-dashoffset="strokeDashoffset"
          />
        </svg>
        <div class="timer-content">
          <div class="timer-time">{{ timerStore.formattedTime }}</div>
          <div class="timer-phase">{{ timerStore.phaseLabel }}</div>
        </div>
      </div>
    </div>

    <!-- 任务信息 -->
    <div v-if="timerStore.activeTaskTitle" class="task-info">
      <div class="task-title">{{ timerStore.activeTaskTitle }}</div>
      <div class="pomodoro-count">
        <el-icon><Timer /></el-icon>
        已完成 {{ timerStore.pomodorosCompleted }} 个番茄
      </div>
    </div>

    <!-- 控制按钮 -->
    <div class="timer-controls">
      <el-button
        v-if="!timerStore.isRunning && !timerStore.isPaused"
        type="primary"
        :icon="VideoPlay"
        @click="startTimer"
        :disabled="timerStore.currentPhase === 'idle'"
        class="control-btn"
      >
        开始
      </el-button>
      
      <el-button
        v-if="timerStore.isRunning"
        type="warning"
        :icon="VideoPause"
        @click="pauseTimer"
        class="control-btn"
      >
        暂停
      </el-button>
      
      <el-button
        v-if="timerStore.isPaused"
        type="primary"
        :icon="VideoPlay"
        @click="resumeTimer"
        class="control-btn"
      >
        继续
      </el-button>
      
      <el-button
        v-if="timerStore.isRunning || timerStore.isPaused"
        type="danger"
        :icon="Close"
        @click="stopTimer"
        class="control-btn"
      >
        停止
      </el-button>
      
      <el-button
        v-if="timerStore.currentTime > 0"
        type="info"
        :icon="DArrowRight"
        @click="skipPhase"
        class="control-btn"
      >
        跳过
      </el-button>
    </div>

    <!-- 设置按钮 -->
    <div class="timer-settings">
      <el-button
        :icon="Setting"
        circle
        size="small"
        @click="showSettings = true"
        title="番茄钟设置"
      />
    </div>

    <!-- 设置对话框 -->
    <el-dialog
      v-model="showSettings"
      title="番茄钟设置"
      width="400px"
      :before-close="saveSettings"
    >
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
        
        <el-form-item label="桌面通知">
          <div class="notification-setting">
            <el-switch
              v-model="notificationEnabled"
              @change="handleNotificationToggle"
              :disabled="notificationStatus === 'unsupported'"
            />
            <span class="notification-status">
              {{ notificationStatusText }}
            </span>
            <el-button
              v-if="notificationStatus === 'denied'"
              size="small"
              type="text"
              @click="showNotificationHelp = true"
            >
              如何开启？
            </el-button>
          </div>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showSettings = false">取消</el-button>
        <el-button type="primary" @click="saveSettings">保存</el-button>
      </template>
    </el-dialog>
    
    <!-- 通知帮助对话框 -->
    <el-dialog
      v-model="showNotificationHelp"
      title="如何开启桌面通知"
      width="500px"
    >
      <div class="notification-help">
        <h4>Chrome浏览器：</h4>
        <ol>
          <li>点击地址栏左侧的锁形图标</li>
          <li>找到"通知"选项，选择"允许"</li>
          <li>刷新页面后重新尝试</li>
        </ol>
        
        <h4>Firefox浏览器：</h4>
        <ol>
          <li>点击地址栏左侧的盾牌图标</li>
          <li>点击"通知"旁的下拉菜单</li>
          <li>选择"允许"</li>
        </ol>
        
        <h4>Safari浏览器：</h4>
        <ol>
          <li>打开Safari偏好设置</li>
          <li>选择"网站"标签</li>
          <li>在左侧选择"通知"</li>
          <li>找到本网站，设置为"允许"</li>
        </ol>
        
        <div class="help-note">
          <el-icon><Warning /></el-icon>
          <span>注意：某些浏览器可能需要用户手动交互后才能请求通知权限</span>
        </div>
      </div>
      
      <template #footer>
        <el-button type="primary" @click="showNotificationHelp = false">知道了</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { 
  VideoPlay, 
  VideoPause, 
  Close, 
  DArrowRight, 
  Setting, 
  Timer,
  Warning
} from '@element-plus/icons-vue'
import { useTimerStore } from '@/stores/timerStore'
import type { TimerSettings } from '@/stores/timerStore'

const timerStore = useTimerStore()
const showSettings = ref(false)
const showNotificationHelp = ref(false)
const notificationEnabled = ref(false)
const notificationStatus = ref<'granted' | 'denied' | 'default' | 'unsupported'>('default')

// 设置表单
const settingsForm = ref<TimerSettings>({
  workDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  longBreakInterval: 4
})

// 进度环相关计算
const circumference = 2 * Math.PI * 52
const strokeDashoffset = computed(() => {
  const progress = timerStore.progress
  return circumference - (progress / 100) * circumference
})

// 阶段颜色
const phaseColor = computed(() => {
  switch (timerStore.currentPhase) {
    case 'work': return '#10a37f'
    case 'short_break': return '#f59e0b'
    case 'long_break': return '#3b82f6'
    default: return '#6b7280'
  }
})

// 通知状态文本
const notificationStatusText = computed(() => {
  switch (notificationStatus.value) {
    case 'granted': return '已开启'
    case 'denied': return '已拒绝'
    case 'default': return '未设置'
    case 'unsupported': return '不支持'
    default: return '未知'
  }
})

// 控制方法
function startTimer() {
  timerStore.startTimer()
}

function pauseTimer() {
  timerStore.pauseTimer()
}

function resumeTimer() {
  timerStore.resumeTimer()
}

function stopTimer() {
  timerStore.stopTimer()
}

function skipPhase() {
  timerStore.skipPhase()
}

// 设置相关
function saveSettings() {
  timerStore.updateSettings(settingsForm.value)
  showSettings.value = false
}

function loadSettings() {
  settingsForm.value = { ...timerStore.settings }
}

// 通知相关方法
async function handleNotificationToggle(enabled: boolean) {
  if (enabled) {
    const granted = await timerStore.requestNotificationPermission()
    if (!granted) {
      notificationEnabled.value = false
    }
  }
  updateNotificationStatus()
}

function updateNotificationStatus() {
  if ('Notification' in window) {
    notificationStatus.value = Notification.permission as any
    notificationEnabled.value = Notification.permission === 'granted'
  } else {
    notificationStatus.value = 'unsupported'
    notificationEnabled.value = false
  }
}

// 生命周期
onMounted(() => {
  timerStore.init()
  loadSettings()
  updateNotificationStatus()
})

onUnmounted(() => {
  // 清理定时器（如果需要）
})
</script>

<style scoped>
.timer-widget {
  background: #1f2937;
  border-radius: 16px;
  padding: 24px;
  color: white;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  position: relative;
  min-width: 280px;
}

.timer-widget.timer-active {
  box-shadow: 0 0 20px rgba(16, 163, 127, 0.3);
}

.timer-display {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
}

.timer-circle {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.progress-ring {
  transform: rotate(-90deg);
}

.progress-ring-progress {
  transition: stroke-dashoffset 0.3s ease;
  stroke-linecap: round;
}

.timer-content {
  position: absolute;
  text-align: center;
}

.timer-time {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 4px;
}

.timer-phase {
  font-size: 12px;
  color: #9ca3af;
}

.task-info {
  text-align: center;
  margin-bottom: 20px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
}

.task-title {
  font-weight: 500;
  margin-bottom: 8px;
  color: #e5e7eb;
}

.pomodoro-count {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 14px;
  color: #9ca3af;
}

.timer-controls {
  display: flex;
  gap: 8px;
  justify-content: center;
  flex-wrap: wrap;
}

.control-btn {
  min-width: 80px;
}

.timer-settings {
  position: absolute;
  top: 16px;
  right: 16px;
}

.unit {
  margin-left: 8px;
  color: #6b7280;
  font-size: 14px;
}

.notification-setting {
  display: flex;
  align-items: center;
  gap: 12px;
}

.notification-status {
  font-size: 14px;
  color: #6b7280;
}

.notification-help {
  line-height: 1.6;
}

.notification-help h4 {
  margin: 16px 0 8px 0;
  color: #374151;
  font-weight: 600;
}

.notification-help ol {
  margin: 8px 0 16px 20px;
  padding: 0;
}

.notification-help li {
  margin: 4px 0;
  color: #4b5563;
}

.help-note {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background: #fef3c7;
  border: 1px solid #f59e0b;
  border-radius: 6px;
  margin-top: 16px;
  font-size: 14px;
  color: #92400e;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .timer-widget {
    padding: 16px;
    min-width: 240px;
  }
  
  .timer-time {
    font-size: 20px;
  }
  
  .control-btn {
    min-width: 60px;
    font-size: 12px;
  }
  
  .notification-setting {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>