<template>
  <el-container class="main-layout">
    <!-- 顶部导航栏 -->
    <el-header class="header">
      <div class="header-left">
        <h1 class="app-title">
          <el-icon><MagicStick /></el-icon>
          <span class="title-text">修仙录·灵识宝典</span>
          <div class="title-decoration">✦</div>
        </h1>
      </div>
      <div class="header-right">
        <!-- 页面切换按钮 -->
        <el-segmented 
          :model-value="currentPage"
          @change="handlePageChange"
          :options="pageOptions"
          class="page-toggle"
        />
        
        <el-button 
          type="text" 
          @click="$router.push('/settings')"
          :class="{ active: $route.path === '/settings' }"
          class="settings-btn"
        >
          <el-icon><Setting /></el-icon>
          法器配置
        </el-button>
      </div>
    </el-header>

    <el-container>
      <!-- 左侧笔记列表 -->
      <el-aside width="350px" class="sidebar">
        <div class="sidebar-header">
          <el-button 
            type="primary" 
            @click="createNewNote"
            class="new-note-btn"
            :icon="Plus"
          >
            撰写心得
          </el-button>
          <el-input
            v-model="searchQuery"
            placeholder="寻觅典籍..."
            :prefix-icon="Search"
            class="search-input"
            @input="handleSearch"
          />
        </div>
        <NoteList 
          :notes="filteredNotes"
          :selected-note-id="selectedNoteId"
          @select-note="selectNote"
          @delete-note="deleteNote"
        />
      </el-aside>

      <!-- 主内容区域 -->
      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus, Search, EditPen, Setting, MagicStick, List, Document, Connection } from '@element-plus/icons-vue'
import NoteList from '@/components/NoteList.vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import type { Note } from '@/types/note'

const router = useRouter()
const route = useRoute()
const notesStore = useLocalNotesStore()

const searchQuery = ref('')
const selectedNoteId = ref<number | null>(null)

// 页面切换相关
const currentPage = ref('notes')
const pageOptions = [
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
    label: 'AI对话',
    value: 'chat',
    icon: MagicStick
  },
  {
    label: '项目',
    value: 'projects',
    icon: Connection
  }
]

// 监听路由变化更新当前页面
watch(() => route.path, (newPath) => {
  if (newPath.startsWith('/todos')) {
    currentPage.value = 'todos'
  } else if (newPath.startsWith('/chat')) {
    currentPage.value = 'chat'
  } else if (newPath.startsWith('/projects')) {
    currentPage.value = 'projects'
  } else if (newPath.startsWith('/notes') || newPath === '/') {
    currentPage.value = 'notes'
  }
}, { immediate: true })

// 计算属性：过滤后的笔记列表
const filteredNotes = computed(() => {
  return notesStore.searchNotes(searchQuery.value)
})

// 创建新笔记
const createNewNote = async () => {
  try {
    const newNote = await notesStore.createNote({
      title: '新建心得',
      content: ''
    })
    selectedNoteId.value = newNote.id
    searchQuery.value = ''
    ElMessage.success('创建心得成功')
    // 导航到编辑页面
    router.push(`/note/${newNote.id}`)
  } catch (error) {
    ElMessage.error('创建心得失败')
  }
}

// 选择笔记
const selectNote = (note: Note) => {
  selectedNoteId.value = note.id
  notesStore.currentNote = note
  // 导航到笔记详情页
  router.push(`/note/${note.id}`)
}

// 删除笔记
const deleteNote = async (noteId: string) => {
  try {
    await notesStore.deleteNote(noteId)
    if (selectedNoteId.value === noteId) {
      selectedNoteId.value = null
      notesStore.currentNote = null
      // 返回主页
      router.push('/')
    }
    ElMessage.success('删除心得成功')
  } catch (error) {
    ElMessage.error('删除心得失败')
  }
}

// 页面切换处理
const handlePageChange = (value: string) => {
  if (value === 'notes') {
    router.push('/notes')
  } else if (value === 'todos') {
    router.push('/todos')
  } else if (value === 'chat') {
    router.push('/chat')
  } else if (value === 'projects') {
    router.push('/projects')
  }
}

// 搜索处理
const handleSearch = () => {
  // 搜索逻辑已在计算属性中处理
}

// 组件挂载时加载笔记列表
onMounted(async () => {
  await notesStore.fetchNotes()
})
</script>

<style scoped>
.main-layout {
  height: 100vh;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid #e6e6e6;
  background-color: #fff;
}

.header-left {
  display: flex;
  align-items: center;
}

.app-title {
  font-size: 24px;
  font-weight: bold;
  color: #495057;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  font-family: '楷体', 'KaiTi', serif;
  text-shadow: 0 1px 3px rgba(108, 117, 125, 0.3);
  position: relative;
}

.title-text {
  background: linear-gradient(45deg, #6c757d, #495057);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.title-decoration {
  color: #6c757d;
  font-size: 16px;
  animation: gentleFloat 3s ease-in-out infinite;
}

@keyframes gentleFloat {
  0%, 100% { opacity: 0.7; transform: translateY(0); }
  50% { opacity: 1; transform: translateY(-2px); }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.page-toggle {
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(108, 117, 125, 0.2);
  border-radius: 8px;
  padding: 2px;
  backdrop-filter: blur(5px);
}

:deep(.page-toggle .el-segmented__item) {
  font-family: '楷体', 'KaiTi', serif;
  font-size: 13px;
  color: #6c757d;
  padding: 6px 12px;
  border-radius: 6px;
  transition: all 0.3s ease;
}

:deep(.page-toggle .el-segmented__item.is-selected) {
  background: linear-gradient(135deg, #6c757d, #5a6268);
  color: white;
  box-shadow: 0 2px 8px rgba(108, 117, 125, 0.3);
}

:deep(.page-toggle .el-segmented__item:hover:not(.is-selected)) {
  background-color: rgba(108, 117, 125, 0.1);
  color: #495057;
}

.settings-btn {
  color: #6c757d;
  font-family: '楷体', 'KaiTi', serif;
  padding: 8px 12px;
  border-radius: 6px;
  transition: all 0.2s;
}

.settings-btn:hover {
  background-color: rgba(108, 117, 125, 0.1);
  color: #495057;
}

.settings-btn.active {
  color: #495057;
  text-shadow: 0 1px 3px rgba(108, 117, 125, 0.4);
  background-color: rgba(108, 117, 125, 0.1);
}

.sidebar {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 249, 250, 0.98) 100%);
  border-right: 1px solid rgba(108, 117, 125, 0.2);
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: 2px 0 15px rgba(108, 117, 125, 0.1);
}

.sidebar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: 
    radial-gradient(circle at 10% 20%, rgba(108, 117, 125, 0.03) 0%, transparent 50%),
    radial-gradient(circle at 90% 80%, rgba(173, 181, 189, 0.03) 0%, transparent 50%);
  pointer-events: none;
}

.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid rgba(108, 117, 125, 0.2);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.8), rgba(248, 249, 250, 0.8));
  position: relative;
  z-index: 1;
  backdrop-filter: blur(10px);
}

.new-note-btn {
  width: 100%;
  margin-bottom: 15px;
  font-family: '楷体', 'KaiTi', serif;
  font-weight: bold;
  box-shadow: 0 2px 10px rgba(108, 117, 125, 0.15);
}

.search-input {
  width: 100%;
}

.main-content {
  padding: 0;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 249, 250, 0.95) 100%);
  position: relative;
  backdrop-filter: blur(15px);
}

.main-content::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: 
    radial-gradient(circle at 30% 40%, rgba(108, 117, 125, 0.02) 0%, transparent 50%),
    radial-gradient(circle at 70% 60%, rgba(173, 181, 189, 0.02) 0%, transparent 50%);
  pointer-events: none;
}
</style>