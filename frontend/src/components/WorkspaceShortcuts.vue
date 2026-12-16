<template>
  <section class="service-panel">
    <h2>{{ title }}</h2>
    <div class="groups">
      <div v-for="group in sections" :key="group.title" class="service-group">
        <h3>{{ group.title }}</h3>
        <nav class="service-list" :aria-label="group.title">
          <RouterLink v-for="item in group.items" :key="item.path" :to="item.path" class="service">
            <el-icon class="service-icon" aria-hidden="true"><component :is="item.icon" /></el-icon>
            <span class="service-text"><strong>{{ item.title }}</strong><small v-if="item.detail">{{ item.detail }}</small></span>
            <el-icon class="service-arrow" aria-hidden="true"><ArrowRight /></el-icon>
          </RouterLink>
        </nav>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { menus, type MenuItem } from '@/router/menus'
import { studentMvp } from '@/api/studentMvp'

type Entry = Omit<MenuItem, 'children'> & { detail?: string }
const props = defineProps<{ title: string; items: Entry[] }>()
const auth = useAuthStore()
const sections = computed(() => {
  const role = auth.currentRole
  const student = role === 'STUDENT'
  const prefixes: Record<string, string> = { LAB_TEACHER: '/teacher', LAB_LEADER: '/leader', COLLEGE_ADMIN: '/college', STUDENT: '/student' }
  const entries = menus[role] || []
  const details = new Map(props.items.map(item => [item.path, item]))
  const groups: { title: string; items: Entry[] }[] = entries.filter(item => item.children).map(group => ({
    title: group.title, items: group.children!.map(item => details.get(item.path) || item)
  }))
  const other: Entry[] = entries.filter(item => !item.children && !item.path.endsWith('/dashboard'))
  if (!student || !studentMvp) other.push({ path: student ? '/student/messages' : '/announcements', title: student ? '消息通知' : '系统公告', icon: 'Bell' })
  other.push({ path: student ? '/student/profile' : '/profile', title: '个人信息', icon: 'User' })
  if (role !== 'COLLEGE_ADMIN') other.push({ path: prefixes[role] + '/help', title: '帮助与说明', icon: 'QuestionFilled' })
  groups.push({ title: '资料与服务', items: other.map(item => details.get(item.path) || item) })
  return groups
})
</script>

<style scoped>
.service-panel { container-type: inline-size; }
.service-panel > h2 { margin: 0 0 16px; font-size: 19px; letter-spacing: -.02em; }
.groups { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(275px, 100%), 1fr)); gap: 16px; }
.service-group {
  min-width: 0;
  padding: 20px 12px 12px;
  border: 1px solid var(--px-line);
  border-radius: var(--px-radius);
  background: var(--px-paper);
  box-shadow: var(--px-shadow-card);
}
.service-group h3 {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 10px 12px;
  font-size: 16px;
  color: var(--px-ink);
}
.service-group h3::before { content: ''; height: 14px; width: 3px; border-radius: 2px; background: #ec660e; }
.service-list .service {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 10px;
  border-radius: 11px;
  color: var(--px-ink);
}
.service-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: #fff0df;
  color: #bb470d;
  font-size: 17px;
}
.service-text { display: grid; gap: 4px; flex: 1; min-width: 0; }
.service-text strong { font-size: 14px; font-weight: 600; }
.service-text small { color: var(--px-muted); font-size: 12px; line-height: 1.5; }
.service-arrow { flex: none; color: #8e8276; font-size: 13px; }
.service:hover, .service:focus-visible { background: #fff4e9; }
.service:hover .service-arrow { transform: translateX(2px); color: var(--px-accent); }
.service:hover .service-icon { color: white; background: var(--px-accent); }
@media (prefers-reduced-motion: no-preference) {
  .service-icon, .service-arrow { transition: color .2s, background-color .2s, transform .2s; }
}
@container (min-width: 580px) and (max-width: 1148px) {
  .groups { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .service-group:last-child:nth-child(odd) { grid-column: 1 / -1; }
  .service-group:last-child:nth-child(odd) nav { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
