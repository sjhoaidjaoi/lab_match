<template>
  <section class="portal-home page" v-loading="loading">
    <WorkspaceCover title="组长工作台" :metrics="metrics">
      {{ stats?.lab?.name || (labId ? '实训室选拔' : '未绑定实训室') }}
      <template #actions>
        <StageStatus />
        <el-button v-if="labId" round :loading="loading" @click="load">刷新</el-button>
      </template>
    </WorkspaceCover>
    <el-empty v-if="!labId" description="当前账号未绑定实训室" />
    <WorkspaceShortcuts title="本室选拔办理" :items="shortcuts" />
    <el-alert v-if="labId && failed" type="error" title="实训室统计加载失败" :closable="false">
      <el-button link @click="load">重试</el-button>
    </el-alert>
  </section>
</template>

<script setup lang="ts">
import WorkspaceCover from '@/components/WorkspaceCover.vue'
import StageStatus from '@/components/StageStatus.vue'
import { computed, ref, watch } from 'vue'
import WorkspaceShortcuts from '@/components/WorkspaceShortcuts.vue'
import { labApi, type LabStats } from '@/api/lab'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const labId = computed(() => auth.user?.laboratoryId)
const stats = ref<LabStats>()
const loading = ref(false)
const failed = ref(false)
const metrics = computed(() => [
  { label: '报名学生', value: stats.value?.applicationCount },
  { label: '计划名额', value: stats.value?.quota },
  { label: '最终录取', value: stats.value?.admitted },
  { label: '剩余名额', value: stats.value?.remaining }
])

const shortcuts = computed(() => [
  { path: '/leader/lab-selection', title: '汇总学生与报送名单', icon: 'List', detail: `报名 ${stats.value?.applicationCount ?? '—'} 人 · 最终录取 ${stats.value?.admitted ?? '—'} 人` },
  { path: '/leader/online-interviews', title: '进入线上面试', icon: 'VideoCamera', detail: '查看本室面试场次与安排' },
])

async function load() {
  if (!labId.value || loading.value) return
  loading.value = true
  failed.value = false
  try { stats.value = await labApi.stats(labId.value) }
  catch { stats.value = undefined; failed.value = true }
  finally { loading.value = false }
}

watch(labId, load, { immediate: true })
</script>
