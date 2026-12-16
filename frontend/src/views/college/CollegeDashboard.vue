<template>
  <div class="portal-home page dash">
    <WorkspaceCover title="学院工作台" :metrics="metrics">
      <template v-if="dashboard?.batch">
        {{ dashboard.batch.batchName }} · {{ dashboard.batch.academicYear }} · {{ batchStatusText }}
        <span v-if="stopped">停止原因：{{ dashboard.batch.stopReason || '未填写' }}</span>
      </template>
      <template v-else-if="dashboard">暂无选拔批次，请创建批次后配置八阶段时间。</template>
      <template #actions>
        <RouterLink class="cover-link" to="/college/batches">{{ dashboard?.batch ? '批次管理' : '创建批次' }} <span>↗</span></RouterLink>
        <StageStatus v-if="dashboard?.batch" />
        <el-button text :loading="loading" @click="load()">刷新</el-button>
      </template>
    </WorkspaceCover>

    <!-- 一、待处理事项 -->
    <section class="todo-block" :class="{ 'todo-quiet': dashboard && !todos.length }">
      <div class="block-head">
        <span class="block-title">待处理事项</span>
        <el-tag v-if="todos.length" type="warning" effect="light" round>{{ todos.length }} 项待办</el-tag>
      </div>

      <div v-if="todos.length" class="todo-grid">
        <button
          v-for="item in todos"
          :key="item.key"
          type="button"
          class="todo-card"
          :class="`lv-${item.level}`"
          @click="router.push(item.path)"
        >
          <span class="todo-count">{{ item.count }}</span>
          <span class="todo-body">
            <span class="todo-title">{{ item.title }}</span>
            <span class="todo-desc">{{ item.desc }}</span>
          </span>
          <span class="todo-arrow" aria-hidden="true">→</span>
        </button>
      </div>

      <p v-else-if="!dashboard">{{ loading ? '正在读取待办事项…' : '待办事项加载失败，请点击刷新重试。' }}</p>
      <p v-else class="todo-empty">当前暂无待处理事项</p>
    </section>

    <section class="business-directory" aria-labelledby="college-business">
      <h2 id="college-business" class="block-title">学院业务</h2>
      <div class="module-grid">
        <section v-for="module in collegeModules" :key="module.title" class="business-module">
          <el-icon class="module-icon" aria-hidden="true"><component :is="module.icon" /></el-icon>
          <div>
            <h3>{{ module.title }}</h3>
            <nav class="module-links" :aria-label="module.title">
              <RouterLink v-for="link in module.links" :key="link.path" :to="link.path">{{ link.title }}</RouterLink>
            </nav>
          </div>
        </section>
      </div>
    </section>

    <details class="overview-details">
      <summary>查看八阶段与各实训室进度</summary>

      <!-- 三、八阶段选拔进度（复用登录页机器人） -->
      <section class="panel">
        <div class="panel-head">
          <div>
            <span class="block-title">八阶段选拔进度</span>
            <p class="panel-note">
              <template v-if="currentStage">
                当前处于第 {{ currentStage.stageNumber }} 阶段「{{ currentStage.stageName }}」· {{ stageStatusText(currentStage.stageStatus) }}
                <template v-if="currentStage.endTime">，预计 {{ formatTime(currentStage.endTime) }} 结束</template>
              </template>
              <template v-else>尚未配置阶段时间窗</template>
            </p>
          </div>
          <el-button text type="primary" @click="router.push('/college/stages')">调整阶段时间</el-button>
        </div>
        <StageRobotTrack
          :stages="dashboard?.stages || []"
          :current-stage="dashboard?.currentStage || null"
          :stopped="stopped"
        />
      </section>

      <!-- 四、各实训室选拔进度 -->
      <section class="panel">
        <div class="panel-head">
          <div>
            <span class="block-title">各实训室选拔进度</span>
            <p class="panel-note">按当前批次统计报名、面试、拟录取与最终录取</p>
          </div>
        </div>
        <el-table v-loading="loading" :data="dashboard?.perLab || []" class="lab-table" empty-text="暂无实训室数据">
          <el-table-column prop="laboratoryName" label="实训室" min-width="180" />
          <el-table-column prop="quota" label="计划名额" width="92" align="center" />
          <el-table-column prop="applicationCount" label="报名" width="76" align="center" />
          <el-table-column label="面试 待/完成" width="118" align="center">
            <template #default="{ row }">{{ row.interviewScheduled }} / {{ row.interviewCompleted }}</template>
          </el-table-column>
          <el-table-column prop="intended" label="拟录取" width="86" align="center" />
          <el-table-column prop="alternate" label="递补" width="72" align="center" />
          <el-table-column prop="confirmed" label="已确认" width="86" align="center" />
          <el-table-column prop="rejected" label="放弃" width="72" align="center" />
          <el-table-column prop="admitted" label="最终录取" width="92" align="center" />
          <el-table-column label="剩余名额" width="96" align="center">
            <template #default="{ row }">
              <span class="remain" :class="{ zero: row.remaining === 0 }">{{ row.remaining }}</span>
            </template>
          </el-table-column>
        </el-table>
      </section>
    </details>

    <nav class="utility-links" aria-label="统计与服务">
      <strong>统计与服务</strong>
      <RouterLink v-for="link in collegeTools" :key="link.path" :to="link.path">{{ link.title }}</RouterLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
import WorkspaceCover from '@/components/WorkspaceCover.vue'
import StageStatus from '@/components/StageStatus.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { collegeModules, collegeTools } from '@/router/collegeModules'
import StageRobotTrack from '@/components/StageRobotTrack.vue'
import { collegeApi } from '@/api/college'
import type { CollegeDashboard, StageInfo } from '@/types'
import { formatTime } from './shared'

const router = useRouter()
const dashboard = ref<CollegeDashboard | null>(null)
const loading = ref(false)
let refreshing = false
let timer = 0

const stopped = computed(() => dashboard.value?.batch?.status === 'STOPPED')

const batchStatusText = computed(() => {
  const status = dashboard.value?.batch?.status
  const map: Record<string, string> = {
    IN_PROGRESS: '进行中',
    COMPLETED: '已结束',
    STOPPED: '已停止',
    NOT_STARTED: '未开始',
    DRAFT: '草稿'
  }
  return map[status || ''] || '未开始'
})

const currentStage = computed<StageInfo | null>(() => dashboard.value?.currentStage || null)

const todos = computed(() => dashboard.value?.todos || [])

// 只保留三个全院指标，口径：有效学生 / 有效实训室教师 / 有效实训室
const metrics = computed(() => [
  { label: '全院学生', value: dashboard.value?.overview?.students },
  { label: '实训室教师', value: dashboard.value?.overview?.teachers },
  { label: '实训室', value: dashboard.value?.overview?.laboratories, unit: '个' }
])

function stageStatusText(status?: string) {
  const map: Record<string, string> = {
    NOT_STARTED: '未开始',
    IN_PROGRESS: '进行中',
    COMPLETED: '已结束',
    PAUSED: '已暂停'
  }
  return map[status || ''] || '未开始'
}

async function load(silent = false) {
  if (refreshing || (silent && document.hidden)) return
  refreshing = true
  if (!silent) loading.value = true
  try {
    dashboard.value = await collegeApi.dashboard()
  } catch {
    if (!silent) ElMessage.error('总览数据加载失败')
  } finally {
    refreshing = false
    loading.value = false
  }
}

onMounted(() => {
  load()
  // 阶段状态由服务端按时间推导，前端每 30 秒同步一次，保证到点自动变化
  timer = window.setInterval(() => load(true), 30000)
})

onBeforeUnmount(() => window.clearInterval(timer))
</script>

<style scoped>
.dash { display: grid; gap: 22px; }
.block-head, .panel-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 16px; }
.todo-empty, .todo-desc, .panel-note { color: var(--workspace-muted); }
.block-title { font-weight: 700; font-size: 18px; }
.todo-block { border: 1px solid var(--px-line); background: white; padding: 18px 24px; border-radius: var(--px-radius); }
.todo-empty { margin: 8px 0 0; }
.todo-quiet { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.todo-quiet .block-title { font-size: 15px; }
.todo-quiet .todo-empty { margin: 0; font-size: 14px; }
.business-directory h2 { margin: 0 0 15px; }
.module-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.business-module { display: flex; align-items: flex-start; gap: 12px; padding: 20px; border: 1px solid var(--px-line); border-radius: var(--px-radius); background: white; box-shadow: var(--px-shadow-card); }
.module-icon { flex: none; margin-top: 2px; font-size: 21px; color: var(--lm-primary-dark); }
.business-module h3 { margin: 0 0 8px; font-size: 17px; color: var(--workspace-ink); }
.module-links, .utility-links { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 16px; }
.module-links a, .utility-links a { padding-block: 4px; font-size: 14px; line-height: 1.5; color: var(--workspace-muted); text-decoration: underline; text-decoration-color: var(--portal-line); text-underline-offset: 4px; }
.module-links a:hover, .utility-links a:hover { color: var(--lm-primary-dark); text-decoration-color: currentColor; }
.utility-links { border-top: 1px solid var(--portal-line); padding-top: 12px; }
.utility-links strong { font-size: 14px; margin-right: 4px; }
@media (max-width: 1000px) { .module-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 620px) {
  .module-grid { grid-template-columns: 1fr; }
  .business-module { padding-block: 12px; }
  .utility-links strong { flex-basis: 100%; }
}
.todo-grid { margin-top: 8px; }
.todo-card { display: flex; align-items: center; width: 100%; gap: 12px; background: transparent; border: 0; padding: 12px 0; text-align: left; font: inherit; color: inherit; cursor: pointer; }
.todo-card + .todo-card { border-top: 1px solid var(--portal-line); }
.todo-count, .todo-arrow { color: var(--lm-primary-dark); font-weight: 700; }
.todo-card:hover { background: #fff4e9; }
.todo-body { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 12px; }
.todo-title { font-weight: 650; }
.todo-arrow { margin-inline-start: auto; }
.overview-details { min-width: 0; }
.overview-details summary { font-weight: 550; }
.overview-details > section { margin-top: 24px; }
.panel { min-width: 0; padding-top: 16px; border-top: 1px solid var(--portal-line); }
.panel-head { margin-bottom: 12px; }
.panel-note { margin: 6px 0 0; }
.remain { font-weight: 650; color: var(--lm-primary-dark); }
.remain.zero { color: var(--workspace-muted); }
</style>
