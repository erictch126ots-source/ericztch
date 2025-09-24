<template>
  <div class="note-editor">
    <div class="editor-header">
        <el-button @click="goBack" class="back-btn">
          <el-icon><ArrowLeft /></el-icon>
          返回
        </el-button>
        
        <el-button 
          type="primary" 
          @click="saveNote" 
          :loading="saving"
          class="save-btn"
        >
          <el-icon><DocumentAdd /></el-icon>
          存录心得
        </el-button>
      </div>

    <div class="editor-content" v-if="note">
      <el-input
        v-model="note.title"
        placeholder="请输入心得标题..."
        class="title-input"
        @input="markAsChanged"
      />
      
      <el-input
          v-model="note.content"
          type="textarea"
          placeholder="在此记录您的修行心得..."
          class="content-textarea"
          :rows="20"
          @input="markAsChanged"
        />
    </div>

    <div class="loading-state" v-else-if="loading">
      <el-icon class="loading-icon"><Loading /></el-icon>
      <p>正在加载心得...</p>
    </div>

    <div class="error-state" v-else-if="error">
      <el-icon class="error-icon"><Warning /></el-icon>
      <p>{{ error }}</p>
      <el-button @click="loadNote">重新加载</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, DocumentAdd, Loading, Warning } from '@element-plus/icons-vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import type { Note } from '@/types/note'

const route = useRoute()
const router = useRouter()
const notesStore = useLocalNotesStore()

const note = ref<Note | null>(null)
const loading = ref(false)
const saving = ref(false)
const error = ref<string | null>(null)
const hasChanges = ref(false)
const originalNote = ref<Note | null>(null)



// 标记为已修改
const markAsChanged = () => {
  if (originalNote.value && note.value) {
    hasChanges.value = 
      note.value.title !== originalNote.value.title ||
      note.value.content !== originalNote.value.content
  }
}

// 加载笔记
const loadNote = async () => {
  const noteId = parseInt(route.params.id as string)
  if (!noteId) {
    error.value = '无效的心得ID'
    return
  }

  loading.value = true
  error.value = null
  
  try {
    await notesStore.fetchNote(noteId)
    const loadedNote = notesStore.currentNote
    if (loadedNote) {
      note.value = { ...loadedNote }
      originalNote.value = { ...loadedNote }
      hasChanges.value = false
    } else {
      error.value = '心得不存在'
    }
  } catch (err) {
    error.value = '加载心得失败'
  } finally {
    loading.value = false
  }
}

// 保存笔记
const saveNote = async () => {
  if (!note.value || !hasChanges.value) return

  saving.value = true
  
  try {
    await notesStore.updateNote(note.value.id, {
      title: note.value.title,
      content: note.value.content
    })
    
    // 更新本地数据
    originalNote.value = { ...note.value }
    hasChanges.value = false
    
    ElMessage.success('心得保存成功')
  } catch (err) {
    ElMessage.error('保存心得失败')
  } finally {
    saving.value = false
  }
}

// 返回上一页
const goBack = () => {
  if (hasChanges.value) {
    ElMessage.warning('您有未保存的修改，请先保存')
    return
  }
  router.push('/')
}

// 监听路由变化
watch(() => route.params.id, () => {
  if (route.params.id) {
    loadNote()
  }
})

// 组件挂载时加载笔记
onMounted(() => {
  loadNote()
})
</script>

<style scoped>
.note-editor {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(15px);
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(108, 117, 125, 0.2);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(248, 249, 250, 0.9));
  backdrop-filter: blur(10px);
}



.back-btn {
  color: #6c757d;
  font-family: '楷体', 'KaiTi', serif;
}

.back-btn:hover {
  color: #495057;
}



.editor-actions {
  display: flex;
  gap: 12px;
}

.editor-content {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.title-input {
  font-size: 24px;
  font-weight: bold;
}

.title-input :deep(.el-input__inner) {
  font-size: 24px;
  font-weight: bold;
  font-family: '楷体', 'KaiTi', serif;
  border: none;
  background: transparent;
  color: #495057;
}

.title-input :deep(.el-input__inner):focus {
  border-bottom: 2px solid #6c757d;
}

.content-textarea {
  flex: 1;
}

.content-textarea :deep(.el-textarea__inner) {
  font-family: '楷体', 'KaiTi', serif;
  font-size: 16px;
  line-height: 1.8;
  border: none;
  background: transparent;
  color: #495057;
  resize: none;
}

.content-textarea :deep(.el-textarea__inner):focus {
  border: 1px solid #6c757d;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.9);
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  color: #6c757d;
  font-family: '楷体', 'KaiTi', serif;
}

.loading-icon,
.error-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.loading-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.error-icon {
  color: #dc3545;
}
</style>