import { defineStore } from 'pinia'
import Cookies from 'js-cookie'

const SIDEBAR_STATUS_KEY = 'DairyFarm-Sidebar'
const THEME_KEY = 'DairyFarm-Theme'
const LANGUAGE_KEY = 'DairyFarm-Language'

export const useAppStore = defineStore('app', {
  state: () => ({
    sidebar: {
      collapsed: Cookies.get(SIDEBAR_STATUS_KEY) === 'false' ? false : true,
      withoutAnimation: false
    },
    theme: Cookies.get(THEME_KEY) || 'light',
    language: Cookies.get(LANGUAGE_KEY) || 'zh-cn',
    size: Cookies.get('DairyFarm-Size') || 'default',
    loading: false
  }),

  getters: {
    isDark: (state) => state.theme === 'dark'
  },

  actions: {
    toggleSidebar() {
      this.sidebar.collapsed = !this.sidebar.collapsed
      this.sidebar.withoutAnimation = false
      Cookies.set(SIDEBAR_STATUS_KEY, this.sidebar.collapsed)
    },

    closeSidebar(withoutAnimation) {
      this.sidebar.collapsed = true
      this.sidebar.withoutAnimation = withoutAnimation
      Cookies.set(SIDEBAR_STATUS_KEY, true)
    },

    openSidebar() {
      this.sidebar.collapsed = false
      this.sidebar.withoutAnimation = false
      Cookies.set(SIDEBAR_STATUS_KEY, false)
    },

    toggleTheme() {
      this.theme = this.theme === 'light' ? 'dark' : 'light'
      Cookies.set(THEME_KEY, this.theme)
      this.applyTheme()
    },

    setTheme(theme) {
      this.theme = theme
      Cookies.set(THEME_KEY, theme)
      this.applyTheme()
    },

    applyTheme() {
      if (this.theme === 'dark') {
        document.documentElement.classList.add('dark')
      } else {
        document.documentElement.classList.remove('dark')
      }
    },

    setLanguage(language) {
      this.language = language
      Cookies.set(LANGUAGE_KEY, language)
    },

    setSize(size) {
      this.size = size
      Cookies.set('DairyFarm-Size', size)
    },

    setLoading(loading) {
      this.loading = loading
    },

    restoreSettings() {
      const sidebarStatus = Cookies.get(SIDEBAR_STATUS_KEY)
      if (sidebarStatus !== undefined) {
        this.sidebar.collapsed = sidebarStatus === 'true'
      }
      const theme = Cookies.get(THEME_KEY)
      if (theme) {
        this.theme = theme
        this.applyTheme()
      }
      const language = Cookies.get(LANGUAGE_KEY)
      if (language) {
        this.language = language
      }
      const size = Cookies.get('DairyFarm-Size')
      if (size) {
        this.size = size
      }
    }
  }
})
