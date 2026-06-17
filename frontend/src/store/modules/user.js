import { defineStore } from 'pinia'
import { login, logout, getCurrentUser } from '../../api/auth'
import Cookies from 'js-cookie'

const TOKEN_KEY = 'DairyFarm-Token'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: '',
    userInfo: null,
    roles: [],
    permissions: []
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    username: (state) => state.userInfo?.username || '',
    nickname: (state) => state.userInfo?.nickname || '',
    avatar: (state) => state.userInfo?.avatar || '',
    isAdmin: (state) => state.roles.includes('admin')
  },

  actions: {
    restoreToken() {
      const token = Cookies.get(TOKEN_KEY)
      if (token) {
        this.token = token
      }
    },

    async login(loginForm) {
      try {
        const data = await login(loginForm)
        this.token = data.token
        Cookies.set(TOKEN_KEY, data.token, { expires: 7 })
        if (data.userInfo) {
          this.userInfo = data.userInfo
          this.roles = data.roles || []
          this.permissions = data.permissions || []
        }
        return data
      } catch (error) {
        throw error
      }
    },

    async getUserInfo() {
      try {
        const data = await getCurrentUser()
        this.userInfo = data.userInfo
        this.roles = data.roles || []
        this.permissions = data.permissions || []
        return data
      } catch (error) {
        throw error
      }
    },

    async logout() {
      try {
        await logout()
      } catch (error) {
        console.error('Logout error:', error)
      } finally {
        this.token = ''
        this.userInfo = null
        this.roles = []
        this.permissions = []
        Cookies.remove(TOKEN_KEY)
      }
    },

    hasPermission(permission) {
      if (!permission) return true
      if (this.permissions.includes('*')) return true
      return this.permissions.includes(permission)
    },

    hasRole(role) {
      if (!role) return true
      if (this.roles.includes('admin')) return true
      return this.roles.includes(role)
    },

    hasAnyRole(targetRoles) {
      if (!targetRoles || targetRoles.length === 0) return true
      if (this.roles.includes('admin')) return true
      return targetRoles.some(r => this.roles.includes(r))
    },

    updateUserInfo(userInfo) {
      this.userInfo = { ...this.userInfo, ...userInfo }
    }
  }
})
