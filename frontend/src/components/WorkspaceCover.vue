<template>
  <header class="cover">
    <div class="cover-copy">
      <div class="edition">LAB MATCH <span>/</span> {{ editions[auth.currentRole] }}</div>
      <h1>{{ title }}<i aria-hidden="true">.</i></h1>
      <div class="context"><slot /></div>
      <div v-if="$slots.actions" class="cover-actions"><slot name="actions" /></div>
    </div>
    <dl v-if="metrics?.length" class="figures">
      <div v-for="item in metrics" :key="item.label">
        <dt>{{ item.label }}</dt>
        <dd>{{ item.value ?? '—' }}<small v-if="item.value != null">{{ item.unit || '人' }}</small></dd>
      </div>
    </dl>
  </header>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'

defineProps<{ title: string; metrics?: { label: string; value?: number; unit?: string }[] }>()
const auth = useAuthStore()
const editions: Record<string, string> = {
  STUDENT: 'STUDENT', LAB_TEACHER: 'TEACHER', LAB_LEADER: 'LAB LEADER', COLLEGE_ADMIN: 'COLLEGE'
}
</script>

<style scoped>
.cover {
  --inset: clamp(24px, 3.7vw, 60px);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border: 1px solid #ebdccc;
  border-radius: var(--px-radius-lg);
  background: radial-gradient(ellipse at 82% 25%, #ffd4b0, transparent 51%),
    linear-gradient(118deg, #fffdf8, #fff1e3 54%, #ffdfd9);
  box-shadow: var(--px-shadow-card);
}
.cover::before, .cover::after { content: ''; position: absolute; inset: 0; z-index: -1; }
.cover::before {
  background: var(--workspace-grid);
  background-size: 48px 48px;
  mask-image: linear-gradient(90deg, #0003, black);
}
.cover::after {
  background: url('/images/campus-line.svg') right bottom / auto 100% no-repeat;
  mask-image: linear-gradient(90deg, transparent 33%, black 62%);
}
.cover:has(.figures)::after { bottom: 92px; }
.cover-copy { padding: 32px var(--inset); width: 62%; }
.edition {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #8c461b;
  font: 700 11px/1.4 var(--font-grotesk);
  letter-spacing: .18em;
}
.edition::before { content: ''; width: 7px; height: 7px; background: #ec600d; transform: rotate(45deg); }
.edition span { opacity: .55; }
.cover h1 {
  margin: 10px 0 12px;
  font: 900 clamp(34px, 3.4vw, 54px)/1.24 var(--font-display);
  color: #17181b;
  letter-spacing: -.04em;
}
.cover i { margin-left: .06em; color: #ed5909; font: 700 1em/1 var(--font-grotesk); }
.context, .cover-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
.context { font-size: 14px; color: #5e5650; line-height: 1.6; overflow-wrap: anywhere; }
.cover-actions { margin-top: 19px; }
.cover-actions :slotted(.cover-link) {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  min-height: 40px;
  padding: 8px 20px;
  border-radius: 24px;
  background: #191b1e;
  color: white;
  font-weight: 600;
}
.cover-actions :slotted(.cover-link:hover) { background: #a83b09; }
.figures {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  background: #fffefa;
  margin: 0;
  padding: 16px 0;
  border-top: 1px solid #ebdccc;
}
.figures div { display: flex; flex-direction: column-reverse; align-items: center; justify-content: center; gap: 4px; min-height: 59px; }
.figures div + div { border-left: 1px solid var(--px-line); }
dt { font-size: 13px; color: var(--px-muted); }
dd { margin: 0; font: 700 30px/1.12 var(--font-grotesk); font-variant-numeric: tabular-nums; }
small { font: 500 12px var(--font-grotesk); margin-left: 5px; color: var(--px-accent); }
@media (max-width: 1100px) {
  .cover::after { background-size: 63% auto; }
  .cover-copy { width: 68%; }
}
@media (max-width: 720px) {
  .cover-copy { padding: 22px 18px; width: 100%; }
  .cover h1 { font-size: clamp(26px, 7.4vw, 36px); }
  .cover::after { background-size: 320px auto; background-position: right -58px top 4px; mask-image: linear-gradient(90deg, transparent 48%, #0009); }
  .context { font-size: 13px; }
  .cover-actions { margin-top: 14px; gap: 8px; }
  .figures { padding: 11px 0; }
  .figures div { min-height: 48px; }
  dd { font-size: 22px; }
  dt { font-size: 12px; }
  small { display: none; }
}
</style>
