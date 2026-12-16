<template>
  <div class="student-shell workspace-theme" data-role="STUDENT">
    <WorkspaceNav @search="accountMenu?.handleClose()" role="STUDENT">
      <RouterLink v-if="!studentMvp" class="messages" to="/student/messages" aria-label="消息通知">
        <el-icon><Bell /></el-icon>
      </RouterLink>
      <el-dropdown ref="accountMenu" trigger="click" popper-class="workspace-popover" @command="onCommand">
        <button type="button" class="student-menu" aria-label="账号菜单" @keydown.esc="accountMenu?.handleClose()">
          <el-avatar :size="30">{{ name.slice(0, 1) }}</el-avatar>
          <span class="account-name">{{ name }}</span>
          <el-icon><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item disabled>{{ auth.user?.username }} · 学生</el-dropdown-item>
            <el-dropdown-item divided command="profile">个人信息</el-dropdown-item>
            <el-dropdown-item command="help">帮助与说明</el-dropdown-item>
            <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </WorkspaceNav>
    <div class="student-body">
      <main class="student-main" id="student-content">
        <RouterView class="portal-sheet" />
      </main>
    </div>
    <AssistantDock />
  </div>
</template>
<script setup lang="ts">
import type { DropdownInstance } from 'element-plus'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import WorkspaceNav from '@/components/WorkspaceNav.vue'
import { useAuthStore } from '@/stores/auth'
import { studentMvp } from '@/api/studentMvp'
import AssistantDock from '@/components/AssistantDock.vue'
import '@/styles/student.css'
import '@/styles/workspace.css'
/* 质感层必须排在最后：与 workspace.css 有同特异性选择器，靠顺序决胜 */
import '@/styles/premium.css'

const auth = useAuthStore()
const accountMenu = ref<DropdownInstance>()
const router = useRouter()

const name = computed(() => auth.user?.realName || auth.user?.username || '学生')

function onCommand(command: string) {
  if (command !== 'logout') return router.push('/student/' + command)
  auth.logout(true)
  router.replace('/login')
}
</script>

<style scoped>
.messages { display: grid; place-items: center; color: var(--px-ink); font-size: 19px; width: 36px; height: 40px; }
.student-menu { display: flex; align-items: center; gap: 8px; background: transparent; border: 0; font: inherit; font-weight: 600; color: var(--px-ink); cursor: pointer; padding: 5px 0; }
.student-menu .el-avatar { background: linear-gradient(140deg, #f69241, #c84107); }
.account-name { max-width: 110px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
@media (max-width: 650px) { .account-name { display: none; } }
</style>
