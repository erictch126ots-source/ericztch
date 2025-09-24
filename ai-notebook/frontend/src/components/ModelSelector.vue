<template>
  <el-dialog
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
    title="选择AI模型"
    width="500px"
    class="model-selector-dialog"
    :close-on-click-modal="false"
  >
    <div class="model-selector">
      <div class="dialog-header">
        <el-icon class="header-icon"><Cpu /></el-icon>
        <div class="header-text">
          <h3 class="dialog-title">选择AI模型</h3>
          <p class="dialog-subtitle">为您的对话选择最适合的AI模型</p>
        </div>
      </div>
      
      <div class="models-grid">
        <div
          v-for="model in availableModels"
          :key="model.id"
          class="model-card"
          :class="{ active: selectedModel?.id === model.id }"
          @click="selectModel(model)"
        >
          <div class="model-header">
            <div class="model-icon">
              <el-icon><Cpu /></el-icon>
            </div>
            <div class="model-info">
              <h4 class="model-name">{{ model.displayName }}</h4>
              <p class="model-id">{{ model.name }}</p>
            </div>
            <div class="model-check" v-if="selectedModel?.id === model.id">
              <el-icon><Check /></el-icon>
            </div>
          </div>
          
          <div class="model-description">
            {{ model.description }}
          </div>
          
          <div class="model-specs">
            <div class="spec-item" v-if="model.maxTokens">
              <el-icon><Document /></el-icon>
              <span>最大 {{ model.maxTokens }} tokens</span>
            </div>
            <div class="spec-item" v-if="model.temperature !== undefined">
              <el-icon><Thermometer /></el-icon>
              <span>温度 {{ model.temperature }}</span>
            </div>
          </div>
          
          <!-- 推荐标签 -->
          <div class="model-tags">
            <el-tag 
              v-if="model.name.includes('chat')"
              type="success"
              size="small"
              class="model-tag"
            >
              通用对话
            </el-tag>
            <el-tag 
              v-if="model.name.includes('coder')"
              type="warning"
              size="small"
              class="model-tag"
            >
              编程专用
            </el-tag>
          </div>
        </div>
      </div>
      
      <!-- 模型对比 -->
      <div class="model-comparison" v-if="selectedModel">
        <div class="comparison-title">
          <el-icon><DataAnalysis /></el-icon>
          <span>已选择：{{ selectedModel.displayName }}</span>
        </div>
        <div class="comparison-content">
          <div class="comparison-item">
            <strong>适用场景：</strong>
            <span v-if="selectedModel.name.includes('chat')">日常对话、问答、创意写作、学习辅导</span>
            <span v-else-if="selectedModel.name.includes('coder')">代码生成、调试、技术问答、算法解释</span>
            <span v-else>通用AI助手</span>
          </div>
          <div class="comparison-item">
            <strong>特点：</strong>
            <span v-if="selectedModel.name.includes('chat')">理解能力强，回答自然流畅</span>
            <span v-else-if="selectedModel.name.includes('coder')">专业编程知识，代码质量高</span>
            <span v-else>平衡性能与效果</span>
          </div>
        </div>
      </div>
    </div>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel">取消</el-button>
        <el-button 
          type="primary" 
          @click="handleConfirm"
          :disabled="!selectedModel"
          class="confirm-btn"
        >
          <el-icon><Check /></el-icon>
          确认选择
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { 
  Cpu, 
  Check, 
  Document, 
  Thermometer, 
  DataAnalysis 
} from '@element-plus/icons-vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import type { AIModel } from '@/types/note'

interface Props {
  modelValue: boolean
}

interface Emits {
  'update:modelValue': [value: boolean]
  confirm: [model: AIModel]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()
const notesStore = useLocalNotesStore()

// 响应式数据
const selectedModel = ref<AIModel | null>(null)

// 计算属性
const availableModels = computed(() => notesStore.getAvailableModels())

// 方法
const selectModel = (model: AIModel) => {
  selectedModel.value = model
}

const handleConfirm = () => {
  if (selectedModel.value) {
    emit('confirm', selectedModel.value)
    emit('update:modelValue', false)
    selectedModel.value = null
  }
}

const handleCancel = () => {
  emit('update:modelValue', false)
  selectedModel.value = null
}

// 默认选择第一个模型
if (availableModels.value.length > 0 && !selectedModel.value) {
  selectedModel.value = availableModels.value[0]
}
</script>

<style scoped>
.model-selector {
  font-family: '楷体', 'KaiTi', serif;
}

.dialog-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(108, 117, 125, 0.2);
}

.header-icon {
  font-size: 32px;
  color: #6c757d;
  background: linear-gradient(135deg, rgba(108, 117, 125, 0.1), rgba(173, 181, 189, 0.1));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 50%;
  padding: 8px;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.header-text {
  flex: 1;
}

.dialog-title {
  font-size: 20px;
  font-weight: 600;
  color: #495057;
  margin: 0 0 4px 0;
  text-shadow: 0 1px 3px rgba(108, 117, 125, 0.2);
}

.dialog-subtitle {
  font-size: 14px;
  color: #6c757d;
  margin: 0;
}

.models-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin-bottom: 24px;
}

.model-card {
  padding: 20px;
  border: 2px solid rgba(108, 117, 125, 0.2);
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(248, 249, 250, 0.9));
  backdrop-filter: blur(10px);
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
}

.model-card:hover {
  border-color: rgba(108, 117, 125, 0.4);
  box-shadow: 0 4px 16px rgba(108, 117, 125, 0.15);
  transform: translateY(-2px);
}

.model-card.active {
  border-color: #6c757d;
  background: linear-gradient(135deg, rgba(108, 117, 125, 0.1), rgba(173, 181, 189, 0.1));
  box-shadow: 0 6px 20px rgba(108, 117, 125, 0.2);
}

.model-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.model-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, rgba(108, 117, 125, 0.1), rgba(173, 181, 189, 0.1));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6c757d;
  font-size: 18px;
}

.model-info {
  flex: 1;
}

.model-name {
  font-size: 16px;
  font-weight: 600;
  color: #495057;
  margin: 0 0 2px 0;
}

.model-id {
  font-size: 12px;
  color: #adb5bd;
  margin: 0;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
}

.model-check {
  width: 24px;
  height: 24px;
  background: #6c757d;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.model-description {
  font-size: 14px;
  color: #6c757d;
  line-height: 1.5;
  margin-bottom: 12px;
}

.model-specs {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
}

.spec-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #6c757d;
}

.model-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.model-tag {
  font-family: '楷体', 'KaiTi', serif;
}

.model-comparison {
  padding: 16px;
  background: linear-gradient(135deg, rgba(108, 117, 125, 0.05), rgba(173, 181, 189, 0.05));
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 8px;
  margin-bottom: 16px;
}

.comparison-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #495057;
  margin-bottom: 12px;
}

.comparison-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.comparison-item {
  font-size: 13px;
  color: #6c757d;
  line-height: 1.4;
}

.comparison-item strong {
  color: #495057;
  margin-right: 8px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.confirm-btn {
  background: linear-gradient(135deg, #6c757d, #5a6268);
  border-color: #6c757d;
  font-family: '楷体', 'KaiTi', serif;
}

.confirm-btn:hover {
  background: linear-gradient(135deg, #5a6268, #495057);
  border-color: #5a6268;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .models-grid {
    gap: 12px;
  }
  
  .model-card {
    padding: 16px;
  }
  
  .dialog-title {
    font-size: 18px;
  }
  
  .model-name {
    font-size: 15px;
  }
  
  .model-description {
    font-size: 13px;
  }
  
  .model-specs {
    gap: 12px;
  }
}

/* 对话框样式 */
:deep(.model-selector-dialog .el-dialog__header) {
  display: none;
}

:deep(.model-selector-dialog .el-dialog__body) {
  padding: 24px;
}

:deep(.model-selector-dialog .el-dialog__footer) {
  padding: 16px 24px 24px;
  border-top: 1px solid rgba(108, 117, 125, 0.2);
}

:deep(.model-selector-dialog .el-dialog) {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(248, 249, 250, 0.95));
  backdrop-filter: blur(10px);
  border: 1px solid rgba(108, 117, 125, 0.2);
}

/* 动画效果 */
.model-card {
  animation: fadeInUp 0.3s ease-out;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.model-card:nth-child(2) {
  animation-delay: 0.1s;
}

.model-card:nth-child(3) {
  animation-delay: 0.2s;
}
</style>