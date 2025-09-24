<template>
  <div class="settings-view">
    <div class="settings-container">
      <div class="settings-header">
        <h2>法器配置</h2>
        <p>配置您的修仙录·灵识宝典</p>
      </div>

      <el-form 
        ref="formRef"
        :model="settings"
        :rules="rules"
        label-width="120px"
        class="settings-form"
      >
        <!-- AI配置 -->
        <el-card class="setting-card">
          <template #header>
            <div class="card-header">
              <el-icon><MagicStick /></el-icon>
              <span>灵识配置</span>
            </div>
          </template>
          
          <el-form-item label="灵识密钥" prop="apiKey">
            <el-input
              v-model="settings.apiKey"
              type="password"
              placeholder="请输入您的灵识密钥"
              show-password
              class="api-key-input"
            />
            <div class="form-tip">
              <el-icon><InfoFilled /></el-icon>
              <span>请在 <a href="https://platform.deepseek.com" target="_blank">灵识仙门</a> 获取密钥</span>
            </div>
          </el-form-item>

          <el-form-item label="仙门地址" prop="apiBaseUrl">
            <el-input
              v-model="settings.apiBaseUrl"
              placeholder="https://api.deepseek.com"
            />
          </el-form-item>

          <el-form-item label="仙法选择" prop="model">
            <el-select v-model="settings.model" placeholder="选择仙法类型">
              <el-option label="DeepSeek V3.1" value="deepseek-chat" />
              <el-option label="deepseek-coder" value="deepseek-coder" />
            </el-select>
          </el-form-item>

          <el-form-item label="灵性参数" prop="temperature">
            <el-slider
              v-model="settings.temperature"
              :min="0"
              :max="2"
              :step="0.1"
              show-input
              :input-size="'small'"
            />
            <div class="form-tip">
              <span>控制仙法回复的灵性，0为最稳重，2为最灵动</span>
            </div>
          </el-form-item>
        </el-card>

        <!-- 编辑器配置 -->
        <el-card class="setting-card">
          <template #header>
            <div class="card-header">
              <el-icon><EditPen /></el-icon>
              <span>著述配置</span>
            </div>
          </template>

          <el-form-item label="自动存录" prop="autoSave">
            <el-switch v-model="settings.autoSave" />
            <div class="form-tip">
              <span>著述时自动存录典籍内容</span>
            </div>
          </el-form-item>

          <el-form-item label="存录间隔" prop="saveInterval">
            <el-input-number
              v-model="settings.saveInterval"
              :min="1"
              :max="60"
              :disabled="!settings.autoSave"
            />
            <span class="unit">秒</span>
          </el-form-item>

          <el-form-item label="字体大小" prop="fontSize">
            <el-select v-model="settings.fontSize">
              <el-option label="小 (12px)" value="12px" />
              <el-option label="中 (14px)" value="14px" />
              <el-option label="大 (16px)" value="16px" />
              <el-option label="特大 (18px)" value="18px" />
            </el-select>
          </el-form-item>
        </el-card>

        <!-- 系统配置 -->
        <el-card class="setting-card">
          <template #header>
            <div class="card-header">
              <el-icon><Setting /></el-icon>
              <span>法器配置</span>
            </div>
          </template>

          <el-form-item label="界面风格" prop="theme">
            <el-radio-group v-model="settings.theme">
              <el-radio label="light">明亮仙境</el-radio>
              <el-radio label="dark">幽暗洞府</el-radio>
              <el-radio label="auto">随境而变</el-radio>
            </el-radio-group>
          </el-form-item>

          <el-form-item label="语言设置" prop="language">
            <el-select v-model="settings.language">
              <el-option label="简体中文" value="zh-CN" />
              <el-option label="English" value="en-US" />
            </el-select>
          </el-form-item>
        </el-card>

        <!-- 操作按钮 -->
        <div class="form-actions">
          <el-button @click="resetSettings">重置法器</el-button>
          <el-button @click="testConnection" :loading="testing">测试仙门</el-button>
          <el-button type="primary" @click="saveSettings" :loading="saving">
            存录配置
          </el-button>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MagicStick, EditPen, Setting, InfoFilled } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'
import { useLocalNotesStore } from '@/stores/localNotes'
import { aiApiClient } from '@/services/aiApi'

const notesStore = useLocalNotesStore()

// 表单引用
const formRef = ref<FormInstance>()

// 设置数据（从store获取）
const settings = reactive({
  // AI配置
  apiKey: notesStore.settings.aiApiKey || '',
  apiBaseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
  temperature: notesStore.settings.aiTemperature || 0.7,
  
  // 编辑器配置
  autoSave: notesStore.settings.autoSave ?? true,
  saveInterval: (notesStore.settings.saveInterval || 3000) / 1000,
  fontSize: notesStore.settings.fontSize || 14,
  
  // 系统配置
  theme: notesStore.settings.theme || 'light',
  language: notesStore.settings.language || 'zh-CN'
})

// 状态
const saving = ref(false)
const testing = ref(false)

// 表单验证规则
const rules: FormRules = {
  apiKey: [
    { required: true, message: '请输入API Key', trigger: 'blur' },
    { min: 10, message: 'API Key长度不能少于10位', trigger: 'blur' }
  ],
  apiBaseUrl: [
    { required: true, message: '请输入API基础地址', trigger: 'blur' },
    { type: 'url', message: '请输入有效的URL地址', trigger: 'blur' }
  ],
  model: [
    { required: true, message: '请选择AI模型', trigger: 'change' }
  ],
  saveInterval: [
    { required: true, message: '请设置保存间隔', trigger: 'blur' },
    { type: 'number', min: 1, max: 60, message: '保存间隔必须在1-60秒之间', trigger: 'blur' }
  ]
}

// 加载设置（已通过reactive初始化从store获取）
const loadSettings = () => {
  // 设置已在reactive初始化时从store加载
}

// 保存设置
const saveSettings = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    saving.value = true
    
    // 更新store中的设置
    notesStore.updateSettings({
      aiApiKey: settings.apiKey,
      aiTemperature: settings.temperature,
      autoSave: settings.autoSave,
      saveInterval: settings.saveInterval * 1000, // 转换为毫秒
      fontSize: settings.fontSize,
      theme: settings.theme,
      language: settings.language
    })
    
    ElMessage.success('设置保存成功')
  } catch (error) {
    ElMessage.error('请检查表单输入')
  } finally {
    saving.value = false
  }
}

// 重置设置
const resetSettings = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要重置所有设置吗？此操作不可撤销。',
      '确认重置',
      {
        confirmButtonText: '重置',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // 重置store中的设置
    notesStore.updateSettings({
      aiApiKey: '',
      aiTemperature: 0.7,
      autoSave: true,
      saveInterval: 3000,
      fontSize: 14,
      theme: 'light',
      language: 'zh-CN'
    })
    
    // 重置表单数据
    Object.assign(settings, {
      apiKey: '',
      apiBaseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      temperature: 0.7,
      autoSave: true,
      saveInterval: 3,
      fontSize: 14,
      theme: 'light',
      language: 'zh-CN'
    })
    
    ElMessage.success('设置已重置')
  } catch {
    // 用户取消
  }
}

// 测试连接
const testConnection = async () => {
  if (!settings.apiKey) {
    ElMessage.warning('请先输入API Key')
    return
  }
  
  testing.value = true
  try {
    // 使用AI API客户端测试连接
    aiApiClient.setApiKey(settings.apiKey)
    const isConnected = await aiApiClient.testConnection()
    
    if (isConnected) {
      ElMessage.success('连接测试成功')
    } else {
      ElMessage.error('连接测试失败，请检查API Key')
    }
  } catch (error: any) {
    ElMessage.error(error.message || '连接测试失败，请检查API Key和网络连接')
  } finally {
    testing.value = false
  }
}

// 组件挂载时加载设置
onMounted(async () => {
  // 确保store数据已加载
  await notesStore.loadFromStorage()
  
  // 重新从store获取最新设置
  Object.assign(settings, {
    apiKey: notesStore.settings.aiApiKey || '',
    apiBaseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    temperature: notesStore.settings.aiTemperature || 0.7,
    autoSave: notesStore.settings.autoSave ?? true,
    saveInterval: (notesStore.settings.saveInterval || 3000) / 1000,
    fontSize: notesStore.settings.fontSize || 14,
    theme: notesStore.settings.theme || 'light',
    language: notesStore.settings.language || 'zh-CN'
  })
  
  console.log('设置页面加载完成，当前API Key长度:', settings.apiKey?.length || 0)
})
</script>

<style scoped>
.settings-view {
  height: 100%;
  overflow-y: auto;
  background-color: #f5f5f5;
}

.settings-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.settings-header {
  text-align: center;
  margin-bottom: 30px;
}

.settings-header h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  color: #303133;
}

.settings-header p {
  margin: 0;
  color: #606266;
  font-size: 14px;
}

.settings-form {
  background: transparent;
}

.setting-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.api-key-input {
  width: 100%;
}

.form-tip {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}

.form-tip a {
  color: #409eff;
  text-decoration: none;
}

.form-tip a:hover {
  text-decoration: underline;
}

.unit {
  margin-left: 8px;
  color: #909399;
  font-size: 14px;
}

.form-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 30px;
  padding: 20px;
  background-color: #fff;
  border-radius: 6px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

:deep(.el-card__body) {
  padding: 20px;
}

:deep(.el-form-item__label) {
  font-weight: 500;
}

:deep(.el-slider) {
  margin-right: 20px;
}
</style>