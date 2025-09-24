<template>
  <div class="global-pomodoro-button" v-if="!isOnPomodoroPage">
    <el-button
      @click="goToPomodoro"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
      class="pomodoro-fab"
      :class="{ 'active': timerStore.isRunning }"
      circle
      size="large"
      :title="buttonTitle"
    >
      <div class="fab-content">
        <el-icon class="fab-icon"><Timer /></el-icon>
        <div v-if="timerStore.isRunning" class="timer-indicator">
          <div class="pulse-ring"></div>
          <span class="timer-text">{{ formattedTime }}</span>
        </div>
      </div>
    </el-button>
    
    <!-- 悬停提示卡片 -->
    <transition name="tooltip-fade">
      <div v-if="showTooltip" class="tooltip-card">
        <div class="tooltip-header">
          <el-icon><Timer /></el-icon>
          <span>番茄时钟</span>
        </div>
        <div class="tooltip-content">
          <div v-if="timerStore.isRunning" class="running-info">
            <div class="phase-info">
              <span class="phase-label">{{ timerStore.phaseLabel }}</span>
              <span class="time-remaining">{{ formattedTime }}</span>
            </div>
            <div class="task-info" v-if="timerStore.activeTaskTitle">
              <span class="task-label">当前任务:</span>
              <span class="task-title">{{ timerStore.activeTaskTitle }}</span>
            </div>
            <div class="progress-info">
              <span>已完成 {{ timerStore.pomodorosCompleted }} 个番茄</span>
            </div>
          </div>
          <div v-else class="idle-info">
            <span>点击开始专注计时</span>
          </div>
        </div>
        <div class="tooltip-footer">
          <span class="click-hint">点击进入番茄时钟页面</span>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Timer } from '@element-plus/icons-vue'
import { useTimerStore } from '@/stores/timerStore'

const router = useRouter()
const route = useRoute()
const timerStore = useTimerStore()

// 响应式数据
const showTooltip = ref(false)
let tooltipTimer: NodeJS.Timeout | null = null

// 计算属性
const isOnPomodoroPage = computed(() => {
  return route.path === '/pomodoro'
})

const formattedTime = computed(() => {
  return timerStore.formattedTime
})

const buttonTitle = computed(() => {
  if (timerStore.isRunning) {
    return `${timerStore.phaseLabel} - ${formattedTime.value}`
  }
  return '番茄时钟 - 点击开始专注'
})

// 方法
function goToPomodoro() {
  router.push('/pomodoro')
}

function handleMouseEnter() {
  if (tooltipTimer) {
    clearTimeout(tooltipTimer)
  }
  tooltipTimer = setTimeout(() => {
    showTooltip.value = true
  }, 500) // 延迟500ms显示
}

function handleMouseLeave() {
  if (tooltipTimer) {
    clearTimeout(tooltipTimer)
  }
  showTooltip.value = false
}

// 生命周期
onMounted(() => {
  timerStore.init()
})

onUnmounted(() => {
  if (tooltipTimer) {
    clearTimeout(tooltipTimer)
  }
})
</script>

<style scoped>
.global-pomodoro-button {
  position: fixed;
  bottom: 30px;
  right: 30px;
  z-index: 1000;
}

.pomodoro-fab {
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border: none;
  box-shadow: 0 8px 25px rgba(245, 158, 11, 0.4);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: visible;
}

.pomodoro-fab:hover {
  transform: translateY(-4px) scale(1.05);
  box-shadow: 0 12px 35px rgba(245, 158, 11, 0.6);
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
}

.pomodoro-fab.active {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  box-shadow: 0 8px 25px rgba(16, 185, 129, 0.4);
  animation: pulse-active 2s infinite;
}

.pomodoro-fab.active:hover {
  background: linear-gradient(135deg, #34d399 0%, #10b981 100%);
  box-shadow: 0 12px 35px rgba(16, 185, 129, 0.6);
}

@keyframes pulse-active {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
}

.fab-content {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.fab-icon {
  font-size: 24px;
  color: white;
  z-index: 2;
}

.timer-indicator {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #ef4444;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid white;
  z-index: 3;
}

.pulse-ring {
  position: absolute;
  width: 100%;
  height: 100%;
  border: 2px solid #ef4444;
  border-radius: 50%;
  animation: pulse-ring 1.5s infinite;
}

@keyframes pulse-ring {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  100% {
    transform: scale(2);
    opacity: 0;
  }
}

.timer-text {
  font-size: 8px;
  color: white;
  font-weight: bold;
  z-index: 4;
}

/* 提示卡片样式 */
.tooltip-card {
  position: absolute;
  bottom: 80px;
  right: 0;
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  min-width: 280px;
  max-width: 320px;
  border: 1px solid #e5e7eb;
}

.tooltip-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-weight: 600;
  color: #1f2937;
  font-size: 16px;
}

.tooltip-content {
  margin-bottom: 12px;
}

.running-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.phase-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f3f4f6;
  border-radius: 8px;
}

.phase-label {
  font-weight: 500;
  color: #374151;
}

.time-remaining {
  font-weight: 700;
  color: #f59e0b;
  font-size: 18px;
}

.task-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.task-label {
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
}

.task-title {
  font-weight: 500;
  color: #1f2937;
  word-break: break-word;
}

.progress-info {
  font-size: 14px;
  color: #6b7280;
  text-align: center;
  padding: 4px 0;
}

.idle-info {
  text-align: center;
  color: #6b7280;
  font-size: 14px;
  padding: 8px 0;
}

.tooltip-footer {
  border-top: 1px solid #e5e7eb;
  padding-top: 8px;
  text-align: center;
}

.click-hint {
  font-size: 12px;
  color: #9ca3af;
  font-style: italic;
}

/* 过渡动画 */
.tooltip-fade-enter-active,
.tooltip-fade-leave-active {
  transition: all 0.3s ease;
}

.tooltip-fade-enter-from {
  opacity: 0;
  transform: translateY(10px) scale(0.95);
}

.tooltip-fade-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.95);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .global-pomodoro-button {
    bottom: 20px;
    right: 20px;
  }
  
  .pomodoro-fab {
    width: 56px;
    height: 56px;
  }
  
  .fab-icon {
    font-size: 20px;
  }
  
  .timer-indicator {
    width: 20px;
    height: 20px;
    top: -6px;
    right: -6px;
  }
  
  .timer-text {
    font-size: 7px;
  }
  
  .tooltip-card {
    bottom: 70px;
    right: -20px;
    min-width: 260px;
    max-width: 280px;
  }
}

@media (max-width: 480px) {
  .tooltip-card {
    right: -40px;
    min-width: 240px;
  }
}
</style>