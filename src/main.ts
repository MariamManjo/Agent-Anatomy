import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './design/fonts'
import './design/tokens.css'
import App from './App.vue'

createApp(App).use(createPinia()).mount('#app')
