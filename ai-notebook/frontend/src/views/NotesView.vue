<template>
  <div class="notes-view">
    <!-- 笔记编辑器 -->
    <div v-if="currentNote" class="note-editor">
      <div class="editor-header">
        <el-input
          v-model="noteTitle"
          placeholder="请输入典籍标题"
          class="title-input"
          @blur="saveNote"
          @keyup.enter="saveNote"
        />
        <div class="editor-actions">
          <el-button 
            type="text" 
            @click="showAIPanel = !showAIPanel"
            :class="{ active: showAIPanel }"
          >
            <el-icon><MagicStick /></el-icon>
            灵识仙法
          </el-button>
        </div>
      </div>
      
      <div class="editor-content">
        <el-input
          v-model="noteContent"
          type="textarea"
          placeholder="挥毫泼墨，著述典籍..."
          class="content-textarea"
          :autosize="{ minRows: 20 }"
          @blur="saveNote"
        />
      </div>
    </div>
    
    <!-- 空状态 -->
    <div v-else class="empty-editor">
      <el-icon class="empty-icon"><EditPen /></el-icon>
      <h3>择选典籍开始著述</h3>
      <p>从左侧列表择选典籍，或撰写新典籍</p>
    </div>
    
    <!-- AI助手面板 -->
    <AIPanel 
      v-if="showAIPanel && currentNote"
      :visible="showAIPanel"
      :selected-text="selectedText"
      @close="showAIPanel = false"
      @apply-result="applyAIResult"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { MagicStick, EditPen } from '@element-plus/icons-vue'
import AIPanel from '@/components/AIPanel.vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import { debounce } from '@/utils/debounce'

const notesStore = useLocalNotesStore()

// 响应式数据
const showAIPanel = ref(false)
const selectedText = ref('')
const noteTitle = ref('')
const noteContent = ref('')
const isSaving = ref(false)

// 计算属性
const currentNote = computed(() => notesStore.currentNote)

// 监听当前笔记变化
watch(
  currentNote,
  (newNote) => {
    if (newNote) {
      noteTitle.value = newNote.title
      noteContent.value = newNote.content
    } else {
      noteTitle.value = ''
      noteContent.value = ''
    }
  },
  { immediate: true }
)

// 防抖保存函数
const debouncedSave = debounce(async () => {
  if (!currentNote.value || isSaving.value) return
  
  // 检查是否有变化
  if (
    noteTitle.value === currentNote.value.title &&
    noteContent.value === currentNote.value.content
  ) {
    return
  }
  
  isSaving.value = true
  try {
    await notesStore.updateNote(currentNote.value.id, {
      title: noteTitle.value || '无标题',
      content: noteContent.value
    })
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    isSaving.value = false
  }
}, 1000)

// 保存笔记
const saveNote = () => {
  debouncedSave()
}

// 监听内容变化自动保存
watch([noteTitle, noteContent], () => {
  if (currentNote.value) {
    debouncedSave()
  }
})

// 应用AI结果
const applyAIResult = (result: string, replaceSelection: boolean = false) => {
  if (replaceSelection && selectedText.value) {
    // 替换选中文本
    noteContent.value = noteContent.value.replace(selectedText.value, result)
  } else {
    // 追加到内容末尾
    if (noteContent.value) {
      noteContent.value += '\n\n' + result
    } else {
      noteContent.value = result
    }
  }
  
  // 清除选中文本
  selectedText.value = ''
  
  // 自动保存
  nextTick(() => {
    saveNote()
  })
}

// 处理文本选择（用于AI功能）
const handleTextSelection = () => {
  const selection = window.getSelection()
  if (selection && selection.toString().trim()) {
    selectedText.value = selection.toString().trim()
  }
}

// 监听文本选择事件
document.addEventListener('mouseup', handleTextSelection)
document.addEventListener('keyup', handleTextSelection)
</script>

<style scoped>
.notes-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
}

.note-editor {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #e6e6e6;
  background-color: #fafafa;
}

.title-input {
  flex: 1;
  margin-right: 20px;
}

.title-input :deep(.el-input__inner) {
  font-size: 18px;
  font-weight: 600;
  border: none;
  background: transparent;
  padding: 8px 0;
}

.title-input :deep(.el-input__inner):focus {
  border-bottom: 2px solid #409eff;
}

.editor-actions {
  display: flex;
  gap: 10px;
}

.editor-actions .el-button {
  color: #606266;
}

.editor-actions .el-button.active {
  color: #409eff;
  background-color: #e6f7ff;
}

.editor-content {
  flex: 1;
  padding: 20px;
  overflow: hidden;
}

.content-textarea {
  height: 100%;
}

.content-textarea :deep(.el-textarea__inner) {
  border: none;
  padding: 0;
  font-size: 14px;
  line-height: 1.6;
  resize: none;
  background: transparent;
}

.content-textarea :deep(.el-textarea__inner):focus {
  box-shadow: none;
}

.empty-editor {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #909399;
  text-align: center;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
  color: #c0c4cc;
}

.empty-editor h3 {
  margin: 0 0 10px 0;
  font-size: 18px;
  font-weight: 500;
}

.empty-editor p {
  margin: 0;
  font-size: 14px;
  color: #c0c4cc;
}
</style>