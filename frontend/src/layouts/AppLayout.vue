<template>
  <el-container direction="vertical" class="layout workspace-theme" :data-role="auth.currentRole">

    <WorkspaceNav @search="accountMenu?.handleClose()" :role="auth.currentRole">
      <div class="topbar-right">
        <el-select
          v-if="auth.hasMultipleRoles"
          :model-value="auth.currentRole"
          size="small"
          class="role-select"
          aria-label="切换工作台身份"
          :disabled="switchingRole"
          @change="onRoleChange"
        >
          <el-option
            v-for="role in auth.roles"
            :key="role.roleCode"
            :label="role.roleName"
            :value="role.roleCode"
          />
        </el-select>
        <el-dropdown ref="accountMenu" trigger="click" popper-class="workspace-popover" @command="onCommand">
          <button type="button" class="user workspace-account" aria-label="账号菜单" @keydown.esc="accountMenu?.handleClose()">
            <el-avatar :size="28" class="user-avatar">
              {{ (auth.user?.realName || auth.user?.username || '?').slice(0, 1) }}
            </el-avatar>
            <div class="user-info">
              <span class="user-name">{{ auth.user?.realName || auth.user?.username }}</span>
              <span class="user-role">{{ auth.roleName }}</span>
            </div>
            <el-icon class="user-caret"><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item disabled>{{ auth.roleName }}</el-dropdown-item>
              <el-dropdown-item divided command="profile">个人信息</el-dropdown-item>
              <el-dropdown-item command="announcements">系统公告</el-dropdown-item>
              <el-dropdown-item command="help">帮助与说明</el-dropdown-item>
              <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </WorkspaceNav>

    <el-main class="main">
      <div ref="workspaceContent" class="workspace-content">
        <StageStatus v-if="route.path !== ROLE_HOME[auth.currentRole]" class="stage-summary" />
        <nav v-if="collegeModule" class="module-switch" :aria-label="collegeModule.title">
          <strong>{{ collegeModule.title }}</strong>
          <RouterLink v-for="link in collegeModule.links" :key="link.path" :to="link.path"
            :aria-current="route.path === link.path || route.path.startsWith(link.path + '/') ? 'location' : undefined">
            {{ link.title }}
          </RouterLink>
        </nav>
        <router-view class="portal-sheet" />
      </div>
    </el-main>

    <AssistantDock />
  </el-container>
</template>

<script setup lang="ts">
import type { DropdownInstance } from 'element-plus'
import StageStatus from '@/components/StageStatus.vue'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { collegeModuleFor } from '@/router/collegeModules'
import { ROLE_HOME } from '@/config/stages'
import { useAuthStore } from '@/stores/auth'
import { useCycleStore } from '@/stores/cycle'
import WorkspaceNav from '@/components/WorkspaceNav.vue'
import AssistantDock from '@/components/AssistantDock.vue'
import '@/styles/workspace.css'
/* 质感层必须排在 workspace.css 之后：两者有同特异性选择器，靠顺序决胜 */
import '@/styles/premium.css'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const accountMenu = ref<DropdownInstance>()
const cycleStore = useCycleStore()
const collegeModule = computed(() => auth.currentRole === 'COLLEGE_ADMIN' ? collegeModuleFor(route.path) : undefined)

const workspaceContent = ref<HTMLElement>()
let timer: number | undefined
const switchingRole = ref(false)

watch(() => route.path, () => {
  workspaceContent.value?.parentElement?.scrollTo({ top: 0 })
})

function onCommand(command: string) {
  if (command === 'logout') {
    auth.logout(true)
    router.replace('/login')
    return
  }
  if (command === 'profile') {
    if (auth.currentRole === 'STUDENT') router.push('/student/profile')
    else router.push('/profile')
    return
  }
  if (command === 'announcements') {
    if (auth.currentRole === 'STUDENT') router.push('/student/messages')
    else router.push('/announcements')
    return
  }
  if (command === 'help') {
    const prefix: Record<string, string> = { LAB_TEACHER: '/teacher', LAB_LEADER: '/leader', COLLEGE_ADMIN: '/college' }
    router.push(`${prefix[auth.currentRole] || ''}/help`)
  }
}

async function onRoleChange(value: string | number | boolean | undefined) {
  const roleCode = String(value ?? '')
  if (!roleCode || roleCode === auth.currentRole || switchingRole.value) return
  switchingRole.value = true
  try {
    await auth.switchRole(roleCode)
    await router.replace(ROLE_HOME[roleCode] || '/')
    await cycleStore.load(true)
  } catch {
    // 请求层呈现错误，保留当前页面可继续操作。
  } finally {
    switchingRole.value = false
  }
}

onMounted(() => {
  auth.refresh().catch(() => undefined)
  cycleStore.load(true).catch(() => undefined)
  timer = window.setInterval(() => {
    if (!document.hidden) cycleStore.load(true).catch(() => undefined)
  }, 30000)
})
onUnmounted(() => { if (timer) window.clearInterval(timer) })
</script>

<style scoped>
.module-switch { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; padding: 8px var(--sheet-inset); background: white; border: 1px solid var(--portal-line); border-bottom: 0; border-radius: 18px 18px 0 0; }
.module-switch strong { font-size: 14px; margin-right: 4px; }
.module-switch a { color: var(--workspace-muted); padding: 6px 0; font-size: 14px; }
.module-switch a:hover, .module-switch a[aria-current] { color: var(--lm-primary-dark); }
.module-switch a[aria-current] { text-decoration: underline; text-underline-offset: 5px; font-weight: 650; }
.module-switch + :deep(.portal-sheet), .module-switch + :deep(.portal-sheet > .page-header) { border-top-left-radius: 0; border-top-right-radius: 0; }
.layout { height: 100%; min-width: 0; }

.stage-summary { margin-bottom: 14px; }
.topbar-right { display: flex; align-items: center; gap: 10px; flex: none; }
.role-select { width: 118px; }

.user {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 3px 10px 3px 4px;
  border: 0;
  border-radius: 999px;
  background-color: rgba(255, 255, 255, 0.42);
  background-image: linear-gradient(150deg, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0.08));
  color: var(--workspace-ink);
  cursor: pointer;
  font: inherit;
  text-align: start;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    inset 0 -1px 0 rgba(255, 255, 255, 0.6),
    0 1px 3px rgba(58, 41, 28, 0.05);
  transition: background-color 0.3s var(--lg-ease), box-shadow 0.34s var(--lg-ease);
}
.user:hover,
.user[aria-expanded="true"] {
  background-color: rgba(255, 255, 255, 0.66);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.98),
    inset 0 -1px 0 rgba(255, 255, 255, 0.7),
    0 6px 18px -10px rgba(58, 41, 28, 0.3);
}
.user-avatar {
  background: linear-gradient(150deg, #ffb98d, #f2701f);
  color: #fff;
  font-weight: 680;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5);
}
.user-info { display: grid; line-height: 1.3; }
.user-name { max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 660; }
.user-role { font-size: 10px; color: var(--workspace-muted); }
.user-caret { color: var(--workspace-accent); }

.main { min-width: 0; min-height: 0; padding: clamp(14px, 1.7vw, 25px) var(--workspace-gutter) 20px; overflow: auto; }
.workspace-content {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: var(--portal-width);
  min-width: 0;
  min-height: 100%;
  margin-inline: auto;
}
@media (max-width: 720px) {
  .user-info { display: none; }
  .main { padding-top: 14px; }
  .main :deep(.el-card__body) { padding: 12px; }
}
@media (max-width: 390px) {
  .role-select { width: 104px; }
}
</style>
