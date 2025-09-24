<template>
  <div id="app">
    <router-view />
    <GlobalPomodoroButton />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useLocalNotesStore } from '@/stores/localNotes'
import GlobalPomodoroButton from '@/components/GlobalPomodoroButton.vue'

// 初始化数据
const notesStore = useLocalNotesStore()

onMounted(() => {
  // 加载本地存储的数据
  notesStore.loadFromStorage()
})
</script>

<style>
#app {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', '微软雅黑', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  height: 100vh;
  margin: 0;
  padding: 0;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 0;
  background-color: #f5f5f5;
}
</style>