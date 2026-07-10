import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
// @ts-ignore
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import { createPinia } from 'pinia'
import { useUserStore } from '@/stores/user'
import './styles/reset.css'
import './styles/element-theme.css'

const currentOssOrigin = 'https://taobao-web.oss-cn-beijing.aliyuncs.com/'
const legacyOssOrigin = 'https://taobao-hqh.oss-cn-beijing.aliyuncs.com/'

window.addEventListener('error', (event) => {
  const image = event.target
  if (!(image instanceof HTMLImageElement) || image.dataset.ossFallbackAttempted === 'true') {
    return
  }

  if (image.currentSrc.startsWith(currentOssOrigin)) {
    image.dataset.ossFallbackAttempted = 'true'
    image.src = legacyOssOrigin + image.currentSrc.substring(currentOssOrigin.length)
  }
}, true)

const app = createApp(App)
const pinia = createPinia()
app.use(ElementPlus)
app.use(pinia)
app.use(router)

// 初始化时从本地存储加载用户状态
const userStore = useUserStore()
userStore.loadFromLocalStorage()

app.mount('#app')
