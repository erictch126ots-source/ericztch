import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '@/views/MainLayout.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: MainLayout,
      redirect: '/notes',
      children: [
        {
          path: '/notes',
          name: 'notes',
          component: () => import('@/views/NotesView.vue')
        },
        {
          path: '/note/:id',
          name: 'note-editor',
          component: () => import('@/views/NoteEditor.vue')
        },
        {
          path: '/settings',
          name: 'settings',
          component: () => import('@/views/SettingsView.vue')
        },
        {
          path: '/todos',
          name: 'todos',
          component: () => import('@/views/TodosView.vue')
        }
      ]
    },
    {
      path: '/chat',
      name: 'chat',
      component: () => import('@/views/ChatPage.vue')
    },
    {
      path: '/pomodoro',
      name: 'pomodoro',
      component: () => import('@/views/PomodoroView.vue')
    },
    {      path: '/projects',      name: 'projects',      component: () => import('@/views/ProjectManagementPage.vue')    },    {      path: '/projects/:id',      name: 'project-detail',      component: () => import('@/views/ProjectDetailView.vue')    }
  ]
})

export default router