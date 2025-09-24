import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface TimerSettings {
  workDuration: number // 专注时长（分钟）
  shortBreakDuration: number // 短休息时长（分钟）
  longBreakDuration: number // 长休息时长（分钟）
  longBreakInterval: number // 长休息间隔（多少个番茄后）
}

export type TimerPhase = 'work' | 'short_break' | 'long_break' | 'idle'

export const useTimerStore = defineStore('timer', () => {
  // 状态
  const currentTime = ref(0) // 当前剩余时间（秒）
  const isRunning = ref(false) // 是否正在运行
  const isPaused = ref(false) // 是否暂停
  const currentPhase = ref<TimerPhase>('idle') // 当前阶段
  const pomodorosCompleted = ref(0) // 已完成的番茄数
  const activeTaskId = ref<string | null>(null) // 当前关联的任务ID
  const activeTaskTitle = ref<string>('') // 当前关联的任务标题
  const cycleCount = ref(0) // 当前周期计数
  
  // 设置
  const settings = ref<TimerSettings>({
    workDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    longBreakInterval: 4
  })
  
  // 定时器ID
  let timerId: NodeJS.Timeout | null = null
  
  // 计算属性
  const formattedTime = computed(() => {
    const minutes = Math.floor(currentTime.value / 60)
    const seconds = currentTime.value % 60
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  })
  
  const phaseLabel = computed(() => {
    switch (currentPhase.value) {
      case 'work': return '专注时间'
      case 'short_break': return '短休息'
      case 'long_break': return '长休息'
      default: return '待机'
    }
  })
  
  const progress = computed(() => {
    const totalTime = getPhaseDuration(currentPhase.value)
    if (totalTime === 0) return 0
    return ((totalTime - currentTime.value) / totalTime) * 100
  })
  
  // 获取阶段时长
  function getPhaseDuration(phase: TimerPhase): number {
    switch (phase) {
      case 'work': return settings.value.workDuration * 60
      case 'short_break': return settings.value.shortBreakDuration * 60
      case 'long_break': return settings.value.longBreakDuration * 60
      default: return 0
    }
  }
  
  // 开始计时器
  function startTimer() {
    if (timerId) clearInterval(timerId)
    
    isRunning.value = true
    isPaused.value = false
    
    timerId = setInterval(() => {
      if (currentTime.value > 0) {
        currentTime.value--
        updateDocumentTitle()
      } else {
        finishPhase()
      }
    }, 1000)
  }
  
  // 暂停计时器
  function pauseTimer() {
    if (timerId) {
      clearInterval(timerId)
      timerId = null
    }
    isRunning.value = false
    isPaused.value = true
    updateDocumentTitle()
  }
  
  // 恢复计时器
  function resumeTimer() {
    if (isPaused.value && currentTime.value > 0) {
      startTimer()
    }
  }
  
  // 停止计时器
  function stopTimer() {
    if (timerId) {
      clearInterval(timerId)
      timerId = null
    }
    isRunning.value = false
    isPaused.value = false
    currentPhase.value = 'idle'
    activeTaskId.value = null
    activeTaskTitle.value = ''
    updateDocumentTitle()
  }
  
  // 重置计时器
  function resetTimer() {
    stopTimer()
    currentTime.value = 0
    pomodorosCompleted.value = 0
    cycleCount.value = 0
  }
  
  // 为任务启动计时器
  function startTimerForTask(taskId: string, taskTitle: string) {
    activeTaskId.value = taskId
    activeTaskTitle.value = taskTitle
    currentPhase.value = 'work'
    currentTime.value = getPhaseDuration('work')
    startTimer()
  }
  
  // 跳过当前阶段
  function skipPhase() {
    currentTime.value = 0
    finishPhase()
  }
  
  // 完成阶段
  function finishPhase() {
    if (timerId) {
      clearInterval(timerId)
      timerId = null
    }
    
    // 播放提示音
    playNotificationSound()
    
    // 发送桌面通知
    sendDesktopNotification()
    
    // 处理阶段切换逻辑
    if (currentPhase.value === 'work') {
      // 完成一个番茄钟
      pomodorosCompleted.value++
      cycleCount.value++
      
      // 更新任务的番茄数（这里可以调用API）
      if (activeTaskId.value) {
        updateTaskPomodoros(activeTaskId.value)
      }
      
      // 决定下一个阶段
      if (cycleCount.value % settings.value.longBreakInterval === 0) {
        // 长休息
        currentPhase.value = 'long_break'
        currentTime.value = getPhaseDuration('long_break')
      } else {
        // 短休息
        currentPhase.value = 'short_break'
        currentTime.value = getPhaseDuration('short_break')
      }
    } else {
      // 休息结束，回到工作
      currentPhase.value = 'work'
      currentTime.value = getPhaseDuration('work')
    }
    
    // 自动开始下一阶段（可选，也可以让用户手动开始）
    startTimer()
  }
  
  // 播放提示音
  function playNotificationSound() {
    try {
      // 创建音频上下文
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      
      // 播放不同阶段的提示音
      if (currentPhase.value === 'work') {
        // 工作结束 - 播放成功音效
        playSuccessSound(audioContext)
      } else {
        // 休息结束 - 播放提醒音效
        playReminderSound(audioContext)
      }
    } catch (error) {
      console.warn('无法播放提示音:', error)
      // 降级方案：使用系统默认提示音
      try {
        const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT')
        audio.play()
      } catch {
        // 如果都失败了，至少在控制台提示
        console.log('🍅 番茄钟提醒：阶段已完成！')
      }
    }
  }
  
  // 播放成功音效（工作完成）
  function playSuccessSound(audioContext: AudioContext) {
    const notes = [523.25, 659.25, 783.99] // C5, E5, G5
    
    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime + index * 0.15)
      oscillator.type = 'sine'
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime + index * 0.15)
      gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + index * 0.15 + 0.05)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.15 + 0.3)
      
      oscillator.start(audioContext.currentTime + index * 0.15)
      oscillator.stop(audioContext.currentTime + index * 0.15 + 0.3)
    })
  }
  
  // 播放提醒音效（休息结束）
  function playReminderSound(audioContext: AudioContext) {
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    // 双音调提醒
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
    oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.2)
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.4)
    
    gainNode.gain.setValueAtTime(0.4, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.6)
    
    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.6)
  }
  
  // 发送桌面通知
  function sendDesktopNotification() {
    if ('Notification' in window && Notification.permission === 'granted') {
      let title: string
      let body: string
      let icon = '/favicon.ico'
      
      if (currentPhase.value === 'work') {
        // 工作阶段结束
        title = '🍅 专注时间完成！'
        body = `恭喜完成第 ${pomodorosCompleted.value} 个番茄钟！\n任务：${activeTaskTitle.value || '未指定任务'}\n即将开始${cycleCount.value % settings.value.longBreakInterval === 0 ? '长' : '短'}休息`
      } else if (currentPhase.value === 'short_break') {
        // 短休息结束
        title = '⏰ 短休息结束'
        body = `休息时间到！准备开始下一个专注时间\n目标：继续专注于 ${activeTaskTitle.value || '当前任务'}`
      } else if (currentPhase.value === 'long_break') {
        // 长休息结束
        title = '🎉 长休息结束'
        body = `恢复精力了！已完成 ${pomodorosCompleted.value} 个番茄钟\n准备开始新的专注周期`
      } else {
        return // 其他状态不发送通知
      }
      
      const notification = new Notification(title, {
        body,
        icon,
        badge: '/favicon.ico',
        tag: 'pomodoro-timer', // 防止重复通知
        requireInteraction: true, // 需要用户交互才消失
        silent: false // 允许系统声音
      })
      
      // 点击通知时聚焦到应用
      notification.onclick = () => {
        window.focus()
        notification.close()
      }
      
      // 5秒后自动关闭
      setTimeout(() => {
        notification.close()
      }, 5000)
    } else if ('Notification' in window && Notification.permission === 'default') {
      // 如果权限是默认状态，再次请求权限
      requestNotificationPermission()
    }
  }
  
  // 请求通知权限
  async function requestNotificationPermission() {
    if (!('Notification' in window)) {
      console.warn('此浏览器不支持桌面通知')
      return false
    }
    
    if (Notification.permission === 'granted') {
      return true
    }
    
    if (Notification.permission === 'denied') {
      console.warn('桌面通知权限已被拒绝，请在浏览器设置中手动开启')
      return false
    }
    
    try {
      const permission = await Notification.requestPermission()
      if (permission === 'granted') {
        console.log('桌面通知权限已获取')
        // 发送测试通知
        const testNotification = new Notification('🍅 番茄钟通知已开启', {
          body: '您将在每个专注/休息阶段结束时收到提醒',
          icon: '/favicon.ico',
          tag: 'pomodoro-test'
        })
        
        setTimeout(() => {
          testNotification.close()
        }, 3000)
        
        return true
      } else {
        console.warn('用户拒绝了桌面通知权限')
        return false
      }
    } catch (error) {
      console.error('请求通知权限时出错:', error)
      return false
    }
  }
  
  // 检查通知权限状态
  function getNotificationPermissionStatus() {
    if (!('Notification' in window)) {
      return 'unsupported'
    }
    return Notification.permission
  }
  
  // 更新浏览器标题
  function updateDocumentTitle() {
    if (isRunning.value && currentTime.value > 0) {
      document.title = `${formattedTime.value} - ${phaseLabel.value} | AI记事本`
    } else {
      document.title = 'AI记事本'
    }
  }
  
  // 更新任务番茄数（调用后端API）
  async function updateTaskPomodoros(taskId: string) {
    try {
      const response = await fetch(`/api/todos/${taskId}/increment-pomodoro`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      
      if (response.ok) {
        const result = await response.json()
        console.log(`✅ 任务 ${taskId} 番茄钟已更新:`, result.message)
      } else {
        const error = await response.json()
        console.error('❌ 更新番茄钟失败:', error.error)
      }
    } catch (error) {
      console.error('❌ 网络错误，无法更新番茄钟:', error)
      // 网络错误时仍然在本地记录
      console.log(`📝 本地记录: 任务 ${taskId} 完成一个番茄钟，总计: ${pomodorosCompleted.value}`)
    }
  }
  
  // 更新设置
  function updateSettings(newSettings: Partial<TimerSettings>) {
    settings.value = { ...settings.value, ...newSettings }
    // 保存到localStorage
    localStorage.setItem('pomodoro-settings', JSON.stringify(settings.value))
  }
  
  // 加载设置
  function loadSettings() {
    const saved = localStorage.getItem('pomodoro-settings')
    if (saved) {
      try {
        settings.value = { ...settings.value, ...JSON.parse(saved) }
      } catch (error) {
        console.warn('加载番茄钟设置失败:', error)
      }
    }
  }
  
  // 初始化
  function init() {
    loadSettings()
    requestNotificationPermission()
  }
  
  return {
    // 状态
    currentTime,
    isRunning,
    isPaused,
    currentPhase,
    pomodorosCompleted,
    activeTaskId,
    activeTaskTitle,
    settings,
    
    // 计算属性
    formattedTime,
    phaseLabel,
    progress,
    
    // 方法
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    resetTimer,
    startTimerForTask,
    skipPhase,
    updateSettings,
    requestNotificationPermission,
    getNotificationPermissionStatus,
    init
  }
})