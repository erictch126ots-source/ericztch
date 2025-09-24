<template>
  <div class="conversation-list">
    <!-- 标题和统计 -->
    <div class="list-header">
      <h2 class="header-title">
        <el-icon><ChatDotRound /></el-icon>
        <span>智慧对话</span>
      </h2>
      <div class="conversation-stats" v-if="stats.total > 0">
        <span class="stat-item">
          <el-icon><ChatLineRound /></el-icon>
          {{ stats.total }} 个对话
        </span>
        <span class="stat-item">
          <el-icon><ChatRound /></el-icon>
          {{ stats.totalMessages }} 条消息
        </span>
      </div>
    </div>
    
    <!-- 新建对话按钮 -->
    <div class="new-conversation">
      <el-button 
        type="primary" 
        @click="handleNewConversation"
        class="new-chat-btn"
        :loading="loading"
      >
        <el-icon><Plus /></el-icon>
        新建对话
      </el-button>
    </div>
    
    <!-- 对话列表 -->
    <div class="conversations">
      <div class="empty-state" v-if="conversations.length === 0">
        <el-icon class="empty-icon"><ChatDotRound /></el-icon>
        <p class="empty-text">暂无对话记录</p>
        <p class="empty-hint">点击上方按钮开始您的第一次对话</p>
      </div>
      
      <div class="conversation-items" v-else>
        <div 
          v-for="conversation in conversations" 
          :key="conversation.id"
          class="conversation-item"
          :class="{ active: currentConversation?.id === conversation.id }"
          @click="selectConversation(conversation)"
        >
          <div class="conversation-content">
            <div class="conversation-header">
              <h4 class="conversation-title">{{ conversation.title }}</h4>
              <div class="conversation-actions">
                <el-dropdown @command="handleAction" trigger="click">
                  <el-button type="text" class="action-trigger">
                    <el-icon><MoreFilled /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{ action: 'rename', id: conversation.id }">
                        <el-icon><EditPen /></el-icon>
                        重命名
                      </el-dropdown-item>
                      <el-dropdown-item 
                        :command="{ action: 'delete', id: conversation.id }"
                        class="delete-item"
                      >
                        <el-icon><Delete /></el-icon>
                        删除
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </div>
            
            <div class="conversation-meta">
              <div class="model-info">
                <el-icon><Cpu /></el-icon>
                <span>{{ getModelDisplayName(conversation.modelName) }}</span>
              </div>
              <div class="message-count" v-if="conversation.messageCount">
                <el-icon><ChatLineRound /></el-icon>
                <span>{{ conversation.messageCount }} 条消息</span>
              </div>
            </div>
            
            <div class="conversation-time">
              {{ formatTime(conversation.updatedAt) }}
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 重命名对话框 -->
    <el-dialog
      v-model="renameDialogVisible"
      title="重命名对话"
      width="400px"
      class="rename-dialog"
    >
      <el-form :model="renameForm">
        <el-form-item label="对话标题">
          <el-input
            v-model="renameForm.title"
            placeholder="请输入新的对话标题"
            maxlength="50"
            show-word-limit
            @keyup.enter="confirmRename"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="renameDialogVisible = false">取消</el-button>
        <el-button 
          type="primary" 
          @click="confirmRename"
          :disabled="!renameForm.title.trim()"
        >
          确认
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ChatDotRound,
  ChatLineRound,
  ChatRound,
  Plus,
  MoreFilled,
  EditPen,
  Delete,
  Cpu
} from '@element-plus/icons-vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import type { Conversation } from '@/types/note'

interface Emits {
  selectConversation: [conversation: Conversation]
  newConversation: []
  deleteConversation: [conversationId: string]
}

const emit = defineEmits<Emits>()
const notesStore = useLocalNotesStore()

// 响应式数据
const loading = ref(false)
const renameDialogVisible = ref(false)
const renameForm = ref({
  id: '',
  title: ''
})

// 计算属性
const conversations = computed(() => notesStore.getAllConversations())
const currentConversation = computed(() => notesStore.currentConversation)
const stats = computed(() => notesStore.getConversationStats())
const availableModels = computed(() => notesStore.getAvailableModels())

// 方法
const selectConversation = (conversation: Conversation) => {
  emit('selectConversation', conversation)
}

const handleNewConversation = () => {
  emit('newConversation')
}

const handleAction = async (command: { action: string, id: string }) => {
  const { action, id } = command
  
  switch (action) {
    case 'rename':
      showRenameDialog(id)
      break
    case 'delete':
      await confirmDelete(id)
      break
  }
}

const showRenameDialog = (conversationId: string) => {
  const conversation = conversations.value.find(c => c.id === conversationId)
  if (conversation) {
    renameForm.value = {
      id: conversationId,
      title: conversation.title
    }
    renameDialogVisible.value = true
  }
}

const confirmRename = async () => {
  try {
    await notesStore.updateConversation(renameForm.value.id, {
      title: renameForm.value.title.trim()
    })
    renameDialogVisible.value = false
    ElMessage.success('重命名成功')
  } catch (error: any) {
    ElMessage.error(error.message || '重命名失败')
  }
}

const confirmDelete = async (conversationId: string) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这个对话吗？删除后将无法恢复。',
      '确认删除',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    emit('deleteConversation', conversationId)
  } catch {
    // 用户取消
  }
}

const getModelDisplayName = (modelName: string): string => {
  const model = availableModels.value.find(m => m.name === modelName)
  return model?.displayName || modelName
}

const formatTime = (timeString: string): string => {
  const time = new Date(timeString)
  const now = new Date()
  const diffMs = now.getTime() - time.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  
  if (diffMins < 1) {
    return '刚刚'
  } else if (diffMins < 60) {
    return `${diffMins}分钟前`
  } else if (diffHours < 24) {
    return `${diffHours}小时前`
  } else if (diffDays < 7) {
    return `${diffDays}天前`
  } else {
    return time.toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric'
    })
  }
}
</script>

<style scoped>
.conversation-list {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: transparent;
  font-family: '楷体', 'KaiTi', serif;
}

.list-header {
  padding: 20px;
  border-bottom: 1px solid rgba(108, 117, 125, 0.1);
}

.header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px 0;
  font-size: 20px;
  font-weight: 600;
  color: #495057;
  text-shadow: 0 1px 3px rgba(108, 117, 125, 0.2);
}

.conversation-stats {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #6c757d;
}

.new-conversation {
  padding: 16px 20px;
  border-bottom: 1px solid rgba(108, 117, 125, 0.1);
}

.new-chat-btn {
  width: 100%;
  padding: 12px;
  font-size: 14px;
  border-radius: 8px;
  background: linear-gradient(135deg, #6c757d, #5a6268);
  border-color: #6c757d;
  font-family: '楷体', 'KaiTi', serif;
  transition: all 0.3s ease;
}

.new-chat-btn:hover {
  background: linear-gradient(135deg, #5a6268, #495057);
  border-color: #5a6268;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(108, 117, 125, 0.2);
}

.conversations {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.conversations::-webkit-scrollbar {
  width: 6px;
}

.conversations::-webkit-scrollbar-track {
  background: rgba(108, 117, 125, 0.1);
  border-radius: 3px;
}

.conversations::-webkit-scrollbar-thumb {
  background: rgba(108, 117, 125, 0.3);
  border-radius: 3px;
}

.conversations::-webkit-scrollbar-thumb:hover {
  background: rgba(108, 117, 125, 0.5);
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #6c757d;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-text {
  font-size: 16px;
  margin: 0 0 8px 0;
  font-weight: 500;
}

.empty-hint {
  font-size: 12px;
  margin: 0;
  opacity: 0.7;
}

.conversation-item {
  margin: 4px 12px;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.3);
}

.conversation-item:hover {
  background: rgba(255, 255, 255, 0.6);
  border-color: rgba(108, 117, 125, 0.2);
  transform: translateX(2px);
}

.conversation-item.active {
  background: linear-gradient(135deg, rgba(108, 117, 125, 0.1), rgba(173, 181, 189, 0.1));
  border-color: rgba(108, 117, 125, 0.3);
  box-shadow: 0 2px 8px rgba(108, 117, 125, 0.1);
}

.conversation-content {
  width: 100%;
}

.conversation-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.conversation-title {
  font-size: 14px;
  font-weight: 500;
  color: #495057;
  margin: 0;
  line-height: 1.4;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding-right: 8px;
}

.conversation-actions {
  opacity: 0;
  transition: opacity 0.2s;
}

.conversation-item:hover .conversation-actions {
  opacity: 1;
}

.action-trigger {
  padding: 2px;
  color: #6c757d;
  font-size: 12px;
}

.action-trigger:hover {
  color: #495057;
  background-color: rgba(108, 117, 125, 0.1);
}

.conversation-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
}

.model-info,
.message-count {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #6c757d;
}

.conversation-time {
  font-size: 11px;
  color: #adb5bd;
}

:deep(.delete-item) {
  color: #dc3545;
}

:deep(.delete-item:hover) {
  background-color: rgba(220, 53, 69, 0.1);
}

:deep(.rename-dialog .el-dialog__header) {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(248, 249, 250, 0.9));
  border-bottom: 1px solid rgba(108, 117, 125, 0.2);
}

:deep(.rename-dialog .el-dialog__title) {
  font-family: '楷体', 'KaiTi', serif;
  color: #495057;
}
</style>