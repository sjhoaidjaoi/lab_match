<template>
  <div class="stage-pill">
    <el-icon class="stage-pill-icon"><Clock /></el-icon>
    <span v-if="cycleStore.batch?.status === 'STOPPED'">本次选拔已停止</span>
    <template v-else>
      <span class="stage-pill-name">{{ cycleStore.currentStage?.stageName || (cycleStore.loading ? '读取中' : '暂无阶段') }}</span>
      <el-tag v-if="cycleStore.currentStage" size="small" effect="light" :type="stageTagType">{{ stageStatusLabel }}</el-tag>
      <span v-if="stageCountdown" class="stage-pill-countdown">{{ stageCountdown }}</span>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useCycleStore } from '@/stores/cycle'

const cycleStore = useCycleStore()
const now = ref(Date.now())
let timer: number | undefined
const STATUS_MAP: Record<string, { label: string; tag: 'success' | 'info' | 'warning' }> = {
  NOT_STARTED: { label: '未开始', tag: 'warning' },
  IN_PROGRESS: { label: '进行中', tag: 'success' },
  COMPLETED: { label: '已结束', tag: 'info' },
  PAUSED: { label: '已暂停', tag: 'warning' }
}
const stageStatusLabel = computed(() => STATUS_MAP[cycleStore.currentStage?.stageStatus || 'NOT_STARTED']?.label || '—')
const stageTagType = computed(() => STATUS_MAP[cycleStore.currentStage?.stageStatus || 'NOT_STARTED']?.tag || 'info')
const stageCountdown = computed(() => {
  const end = cycleStore.currentStage?.endTime ? new Date(cycleStore.currentStage.endTime).getTime() : 0
  if (cycleStore.currentStage?.stageStatus !== 'IN_PROGRESS' || !end) return ''
  const diff = end - now.value
  if (diff <= 0) return '等待同步'
  const total = Math.floor(diff / 1000)
  const days = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const hms = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return days > 0 ? `剩余 ${days}天 ${hms}` : `剩余 ${hms}`
})

onMounted(() => { timer = window.setInterval(() => { now.value = Date.now() }, 1000) })
onUnmounted(() => window.clearInterval(timer))
</script>

<style scoped>
.stage-pill {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  min-height: 38px;
  padding: 5px 14px 5px 13px;
  border: 1px solid #ece2d4;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffffff, #fdf8f1);
  font-size: 13px;
  color: var(--workspace-ink);
  box-shadow: 0 1px 2px rgba(66, 45, 28, .05), inset 0 1px 0 #fff;
}
.stage-pill-icon { color: var(--workspace-accent); flex: none; font-size: 14px; }
.stage-pill-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 680; }
.stage-pill-countdown { padding-inline-start: 10px; border-inline-start: 1px solid #eee3d5; color: #b1591c; font: 600 12px var(--workspace-mono); white-space: nowrap; }

.stage-pill { width: fit-content; max-width: 100%; flex-wrap: wrap; }
@media (max-width: 650px) {
  .stage-pill { padding: 4px 0; background: transparent; box-shadow: none; border: none; gap: 6px; }
  .stage-pill-countdown { padding-inline-start: 0; border: 0; }
}
</style>
