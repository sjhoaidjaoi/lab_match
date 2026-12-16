import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { ElDialog, ElForm, ElFormItem, ElIcon, ElInput, ElLoading } from 'element-plus'
import { Lock, User } from '@element-plus/icons-vue'
import 'element-plus/dist/index.css'
import './styles/index.css'
/* 液态玻璃设计层：必须排在 Element Plus 之后，才能接管组件外观 */
import './styles/liquid-glass.css'
/* 标题字体（@font-face + --font-display / --font-grotesk 变量） */
import './styles/fonts.css'
import App from './App.vue'
import router from './router'

const app = createApp(App)

// 首屏只注册登录表单，共用工作台组件在首次进入业务路由时加载。
for (const [name, component] of Object.entries({ ElDialog, ElForm, ElFormItem, ElIcon, ElInput, Lock, User })) {
  app.component(name, component)
}
let workspaceUi: Promise<void> | undefined
router.beforeResolve(to => {
  if (to.path === '/login') return
  workspaceUi ??= import('./config/workspaceUi').then(components => {
    for (const [name, component] of Object.entries(components)) app.component(name, component)
  }).catch(error => {
    workspaceUi = undefined
    throw error
  })
  return workspaceUi
})

app.use(ElLoading)
app.use(createPinia())
app.use(router)
app.mount('#app')
