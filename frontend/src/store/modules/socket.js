import { defineStore } from 'pinia'
import { io } from 'socket.io-client'
import { useUserStore } from './user'

export const useSocketStore = defineStore('socket', {
  state: () => ({
    socket: null,
    isConnected: false,
    messages: [],
    unreadCount: 0,
    alerts: []
  }),

  actions: {
    connect() {
      const userStore = useUserStore()
      if (!userStore.token) return

      if (this.socket) {
        this.disconnect()
      }

      const socketUrl = import.meta.env.VITE_SOCKET_URL || ''
      this.socket = io(socketUrl, {
        query: {
          token: userStore.token
        },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 3000
      })

      this.socket.on('connect', () => {
        this.isConnected = true
        console.log('Socket connected')
      })

      this.socket.on('disconnect', () => {
        this.isConnected = false
        console.log('Socket disconnected')
      })

      this.socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error)
      })

      this.socket.on('message', (data) => {
        this.onMessage(data)
      })

      this.socket.on('alert', (data) => {
        this.onAlert(data)
      })

      this.socket.on('unreadCount', (count) => {
        this.unreadCount = count
      })
    },

    disconnect() {
      if (this.socket) {
        this.socket.disconnect()
        this.socket = null
        this.isConnected = false
      }
    },

    onMessage(data) {
      this.messages.unshift(data)
      if (!data.read) {
        this.unreadCount++
      }
      if (this.messages.length > 100) {
        this.messages.pop()
      }
    },

    onAlert(data) {
      this.alerts.unshift(data)
      if (this.alerts.length > 50) {
        this.alerts.pop()
      }
    },

    sendMessage(event, data) {
      if (this.socket && this.isConnected) {
        this.socket.emit(event, data)
      }
    },

    joinRoom(room) {
      this.sendMessage('join', room)
    },

    leaveRoom(room) {
      this.sendMessage('leave', room)
    },

    markAsRead(messageId) {
      const message = this.messages.find(m => m.id === messageId)
      if (message && !message.read) {
        message.read = true
        this.unreadCount = Math.max(0, this.unreadCount - 1)
        this.sendMessage('markRead', messageId)
      }
    },

    markAllAsRead() {
      this.messages.forEach(m => {
        m.read = true
      })
      this.unreadCount = 0
      this.sendMessage('markAllRead')
    },

    clearMessages() {
      this.messages = []
      this.unreadCount = 0
    },

    clearAlerts() {
      this.alerts = []
    }
  }
})
