<template>
  <header class="portal-header">
    <div class="header-inner">
      <RouterLink class="home" :to="ROLE_HOME[role] || '/'" aria-label="软件学院工作台">
        <SchoolBrand />
      </RouterLink>
      <nav class="navbar" aria-label="工作台导航">
        <div class="navbar-scroll">
          <el-menu :default-active="activeMenuPath" router mode="horizontal" menu-trigger="click"
            :ellipsis="false" class="nav-menu">
            <template v-for="item in currentMenus" :key="item.path || item.title">
              <el-sub-menu v-if="item.children && item.children.length" :index="item.title" popper-class="workspace-popover">
                <template #title>
                  <el-icon><component :is="item.icon" /></el-icon>
                  <span>{{ item.title }}</span>
                </template>
                <el-menu-item v-for="child in item.children" :key="child.path" :index="child.path">
                  <el-icon><component :is="child.icon" /></el-icon>
                  <span>{{ child.title }}</span>
                </el-menu-item>
              </el-sub-menu>
              <el-menu-item v-else :index="item.path">
                <el-icon><component :is="item.icon" /></el-icon>
                <span>{{ item.title }}</span>
              </el-menu-item>
            </template>
          </el-menu>
        </div>
      </nav>
      <div class="account-line">
        <button class="finder" type="button" aria-label="查找功能" title="查找功能 (Ctrl / ⌘ + K)" @click="open">
          <el-icon><Search /></el-icon><kbd>{{ modifier }} K</kbd>
        </button>
        <div id="assistant-entry"></div>
        <slot />
      </div>
      <el-dialog v-model="visible" title="查找功能" append-to-body width="520px" @opened="input?.focus()">
        <el-input ref="input" v-model="query" placeholder="输入功能名称" clearable size="large"
          @keydown.enter.prevent="selectFirst" />
        <nav class="results" aria-label="功能列表">
          <RouterLink v-for="item in results" :key="item.path" :to="item.path" @click="visible = false">
            <el-icon><component :is="item.icon" /></el-icon>{{ item.title }}<small>{{ item.group }}</small>
          </RouterLink>
          <p v-if="!results.length">没有匹配的功能，请换个关键词。</p>
        </nav>
      </el-dialog>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { InputInstance } from 'element-plus'
import SchoolBrand from './SchoolBrand.vue'
import { ROLE_HOME } from '@/config/stages'
import { studentMvp } from '@/api/studentMvp'
import { collegeModules, collegeModuleFor } from '@/router/collegeModules'
import { useRoute, useRouter } from 'vue-router'
import { menus } from '@/router/menus'

const emit = defineEmits<{ search: [] }>()
const props = defineProps<{ role: string }>()
const route = useRoute()
const currentMenus = computed(() => menus[props.role] ?? [])
const activeMenuPath = computed(() => {
  if (props.role === 'COLLEGE_ADMIN') {
    const module = collegeModuleFor(route.path)
    if (module) return module.links[0].path
  }
  const items = currentMenus.value.flatMap(item => item.children || [item])
  const exact = items.find(item => item.path === route.fullPath)
  if (exact) return exact.path
  return items.sort((a, b) => b.path.length - a.path.length).find(item => route.path === item.path || route.path.startsWith(item.path + '/'))?.path ?? ''
})

const modifier = /Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'
const router = useRouter()
const input = ref<InputInstance>()
const visible = ref(false)
const query = ref('')
const results = computed(() => {
  const items = currentMenus.value.flatMap(group => (group.children || [group]).map(item => ({ ...item, group: group.children ? group.title : '' })))
  if (props.role === 'COLLEGE_ADMIN') {
    for (const module of collegeModules) {
      for (const link of module.links) items.push({ ...link, group: module.title, icon: module.icon })
    }
  } else {
    const student = props.role === 'STUDENT'
    const prefix = student ? '/student' : ''
    const group = '资料与服务'
    if (!student || !studentMvp) items.push({ path: student ? '/student/messages' : '/announcements', title: student ? '消息通知' : '系统公告', icon: 'Bell', group })
    items.push({ path: prefix + '/profile', title: '个人信息', icon: 'User', group },
      { path: ROLE_HOME[props.role].replace('/dashboard', '/help'), title: '帮助与说明', icon: 'QuestionFilled', group })
  }
  const term = query.value.trim().toLowerCase()
  return [...new Map(items.map(item => [item.path, item])).values()]
    .filter(item => (item.group + item.title).toLowerCase().includes(term))
})
function open() {
  emit('search')
  query.value = ''
  visible.value = true
}
function selectFirst(event: KeyboardEvent) {
  if (event.isComposing || !results.value.length) return
  visible.value = false
  router.push(results.value[0].path)
}
function shortcut(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !event.isComposing) {
    if (Array.from(document.querySelectorAll('[aria-modal=true]')).some(dialog => dialog.getClientRects().length)) return
    event.preventDefault()
    open()
  }
}
onMounted(() => window.addEventListener('keydown', shortcut))
onUnmounted(() => window.removeEventListener('keydown', shortcut))
</script>

<style scoped>
.portal-header {
  position: sticky;
  top: 0;
  z-index: 20;
  flex: none;
  background: #fffcf7ed;
  backdrop-filter: blur(18px);
  border-bottom: 1px solid var(--px-line);
}
.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: min(var(--portal-width), calc(100% - 2 * var(--workspace-gutter)));
  min-height: 76px;
  margin-inline: auto;
  gap: 8px;
}
#assistant-entry:empty { display: none; }
.home, .account-line, .finder { display: flex; align-items: center; }
.account-line { gap: 12px; }
.finder { background: transparent; color: #353432; border: 1px solid var(--px-line); border-radius: 20px; padding: 0 12px; height: 36px; gap: 8px; font-size: 17px; cursor: pointer; }
.finder:hover { background: #fff; border-color: var(--px-accent-2); }
kbd { font: 600 11px var(--font-grotesk); color: var(--px-muted); }
.results { margin-top: 12px; overflow: auto; max-height: min(48dvh, 400px); }
.results a { display: flex; align-items: center; gap: 12px; padding: 12px; color: #262729; border-radius: 10px; }
.results a:hover, .results a:focus-visible, .results:not(:has(:hover,:focus-visible)) a:first-child { background: #fff3e8; }
.results small { margin-left: auto; color: #71655d; }
.results .el-icon { color: #bf420b; }
.nav-menu {
  --el-menu-bg-color: transparent;
  --el-menu-active-color: #fff;
  --el-menu-hover-bg-color: #fff6ec;
  --el-menu-horizontal-height: 46px;
  gap: 2px;
}
.navbar .nav-menu { border: 0; }
.nav-menu > :deep(.el-menu-item),
.nav-menu > :deep(.el-sub-menu > .el-sub-menu__title) {
  height: 38px;
  margin-block: 4px;
  padding-inline: 14px;
  border: 0;
  border-radius: 999px;
  color: #5f6167;
  font-weight: 560;
  font-size: 14px;
}
.nav-menu > :deep(.el-menu-item:hover),
.nav-menu > :deep(.el-sub-menu > .el-sub-menu__title:hover) { background: #fff6ec; color: #a8440d; }
.nav-menu > :deep(.el-menu-item.is-active),
.nav-menu > :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
  border-color: transparent;
  background: #191b1e;
  color: white;
  font-weight: 600;
}
.nav-menu > :deep(.el-menu-item.is-active .el-icon),
.nav-menu > :deep(.el-sub-menu.is-active .el-icon:first-child) { color: #ffa468; }
.nav-menu :deep(.el-icon) { width: 1em; margin-right: 7px; font-size: 15px; }
.nav-menu :deep(.el-sub-menu__icon-arrow) { position: static; width: 1em; flex: none; margin: 0 0 0 5px; }
@media (max-width: 1180px) {
  kbd { display: none; }
  .finder { padding: 0 9px; }
  .account-line { gap: 6px; }
  .navbar { min-width: 0; }
  .navbar-scroll { overflow-x: auto; }
  .nav-menu > :deep(.el-menu-item),
  .nav-menu > :deep(.el-sub-menu > .el-sub-menu__title) { padding-inline: 9px; }
}
@media (max-width: 1060px) {
  .header-inner { flex-wrap: wrap; padding-block: 8px 4px; row-gap: 2px; }
  .navbar { order: 3; width: 100%; }
  .navbar-scroll { overflow-x: auto; scrollbar-width: thin; }
  .nav-menu { width: max-content; }
}
@media (max-width: 570px) {
  .nav-menu > :deep(.el-menu-item),
  .nav-menu > :deep(.el-sub-menu > .el-sub-menu__title) { font-size: 13px; padding-inline: 8px; height: 34px; }
  .nav-menu :deep(.el-icon:not(.el-sub-menu__icon-arrow)) { display: none; }
  .nav-menu :deep(.el-sub-menu__icon-arrow) { font-size: 12px; margin-left: 2px; }
  .nav-menu { --el-menu-horizontal-height: 42px; }
  .header-inner { min-height: 0; }
}
@media (max-width: 520px) {
  .header-inner:has(.role-select) .home :deep(.school-brand__type) { display: none; }
}
@media (max-width: 380px) {
  .header-inner:has(#assistant-entry:not(:empty)) .home :deep(.school-brand__type) { display: none; }
  .account-line { gap: 3px; }
}
</style>
