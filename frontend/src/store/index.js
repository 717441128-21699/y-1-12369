import { createPinia } from 'pinia'

const pinia = createPinia()

export default pinia

export { useUserStore } from './modules/user'
export { useSocketStore } from './modules/socket'
export { useAppStore } from './modules/app'
