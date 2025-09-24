<template>
  <div class="note-list">
    <div 
      v-for="note in notes" 
      :key="note.id"
      class="note-item"
      :class="{ active: selectedNoteId === note.id }"
      @click="$emit('selectNote', note)"
    >
      <div class="note-header">
        <h3 class="note-title">{{ note.title || '无名典籍' }}</h3>
        <el-dropdown trigger="click" @command="handleCommand">
          <el-button 
            type="text" 
            size="small"
            class="note-menu-btn"
            @click.stop
          >
            <el-icon><MoreFilled /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="{ action: 'delete', noteId: note.id }">
                <el-icon><Delete /></el-icon>
                销毁典籍
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
      
      <div class="note-content">
        {{ getPreviewContent(note.content) }}
      </div>
      
      <div class="note-meta">
        <span class="note-date">{{ formatDate(note.updated_at) }}</span>
      </div>
    </div>
    
    <div v-if="notes.length === 0" class="empty-state">
      <el-icon class="empty-icon"><Document /></el-icon>
      <p>典籍空无</p>
      <p class="empty-tip">点击上方按钮撰写首篇典籍</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElMessageBox } from 'element-plus'
import { MoreFilled, Delete, Document } from '@element-plus/icons-vue'
import type { Note } from '@/types/note'

interface Props {
  notes: Note[]
  selectedNoteId: number | null
}

interface Emits {
  selectNote: [note: Note]
  deleteNote: [noteId: number]
}

defineProps<Props>()
const emit = defineEmits<Emits>()

// 获取预览内容
const getPreviewContent = (content: string): string => {
  if (!content) return '暂无内容'
  // 移除HTML标签，只显示纯文本
  const textContent = content.replace(/<[^>]*>/g, '')
  return textContent.length > 100 ? textContent.substring(0, 100) + '...' : textContent
}

// 格式化日期
const formatDate = (dateString: string): string => {
  const date = new Date(dateString)
  const now = new Date()
  const diffTime = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) {
    // 今天
    return date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  } else if (diffDays === 1) {
    // 昨天
    return '昨天'
  } else if (diffDays < 7) {
    // 一周内
    return `${diffDays}天前`
  } else {
    // 超过一周
    return date.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit'
    })
  }
}

// 处理下拉菜单命令
const handleCommand = async (command: { action: string; noteId: number }) => {
  if (command.action === 'delete') {
    try {
      await ElMessageBox.confirm(
        '确定要删除这篇笔记吗？删除后无法恢复。',
        '确认删除',
        {
          confirmButtonText: '删除',
          cancelButtonText: '取消',
          type: 'warning',
          confirmButtonClass: 'el-button--danger'
        }
      )
      emit('deleteNote', command.noteId)
    } catch {
      // 用户取消删除
    }
  }
}
</script>

<style scoped>
.note-list {
  flex: 1;
  overflow-y: auto;
  padding: 0;
}

.note-item {
  padding: 16px 20px;
  border-bottom: 1px solid rgba(108, 117, 125, 0.1);
  cursor: pointer;
  transition: all 0.3s ease;
  background-color: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
  margin: 4px 8px;
  border-radius: 8px;
}

.note-item:hover {
  background-color: rgba(248, 249, 250, 0.9);
  box-shadow: 0 2px 8px rgba(108, 117, 125, 0.1);
  transform: translateY(-1px);
}

.note-item.active {
  background-color: rgba(173, 181, 189, 0.2);
  border-right: 3px solid #6c757d;
  box-shadow: 0 4px 12px rgba(108, 117, 125, 0.15);
}

.note-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.note-title {
  font-size: 16px;
  font-weight: 600;
  color: #495057;
  margin: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-right: 8px;
  font-family: '楷体', 'KaiTi', serif;
}

.note-menu-btn {
  opacity: 0;
  transition: opacity 0.2s;
  padding: 4px;
  min-height: auto;
}

.note-item:hover .note-menu-btn {
  opacity: 1;
}

.note-content {
  font-size: 14px;
  color: #6c757d;
  line-height: 1.5;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  font-family: '楷体', 'KaiTi', serif;
}

.note-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.note-date {
  font-size: 12px;
  color: #adb5bd;
  font-family: '楷体', 'KaiTi', serif;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #adb5bd;
  text-align: center;
  font-family: '楷体', 'KaiTi', serif;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  color: #ced4da;
}

.empty-state p {
  margin: 4px 0;
}

.empty-tip {
  font-size: 12px;
  color: #ced4da;
}
</style>