<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/modules/user'
import { login as loginApi } from '@/api/auth'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const loginForm = reactive({
  username: '',
  password: '',
  role: '',
  remember: false
})

const loginRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' }
  ]
}

const roleOptions = [
  { value: 'admin', label: '系统管理员' },
  { value: 'manager', label: '牧场经理' },
  { value: 'operator', label: '操作员' },
  { value: 'milker', label: '挤奶员' },
  { value: 'logistics', label: '物流员' },
  { value: 'accountant', label: '财务员' }
]

const loading = ref(false)
const showPassword = ref(false)
const loginFormRef = ref()

const redirect = route.query.redirect || '/'

const handleLogin = async () => {
  try {
    await loginFormRef.value.validate()
  } catch (error) {
    return
  }
  try {
    loading.value = true
    const data = await loginApi({
      username: loginForm.username,
      password: loginForm.password,
      role: loginForm.role || undefined
    })
    await userStore.login({
      ...loginForm,
      remember: loginForm.remember
    })
    if (loginForm.remember) {
      localStorage.setItem('rememberedUsername', loginForm.username)
    } else {
      localStorage.removeItem('rememberedUsername')
    }
    ElMessage.success('登录成功')
    router.push(redirect)
  } catch (error) {
    console.error('Login error:', error)
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  loginFormRef.value?.resetFields()
}

onMounted(() => {
  const savedUsername = localStorage.getItem('rememberedUsername')
  if (savedUsername) {
    loginForm.username = savedUsername
    loginForm.remember = true
  }
})
</script>

<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-left">
        <div class="brand">
          <svg class="brand-logo" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="55" fill="#409eff" fill-opacity="0.1"/>
            <path d="M60 20L25 40L60 60L95 40L60 20Z" fill="#409eff"/>
            <path d="M25 70L60 90L95 70" stroke="#409eff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M25 55L60 75L95 55" stroke="#409eff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <h1 class="brand-title">奶牛牧场智慧养殖平台</h1>
          <p class="brand-subtitle">智慧养殖 · 质量追溯 · 智能管理</p>
        </div>
        <div class="features">
          <div class="feature-item">
            <el-icon :size="24"><DataLine /></el-icon>
            <span>实时数据监控</span>
          </div>
          <div class="feature-item">
            <el-icon :size="24"><Cpu /></el-icon>
            <span>智能挤奶管理</span>
          </div>
          <div class="feature-item">
            <el-icon :size="24"><Search /></el-icon>
            <span>全链路溯源</span>
          </div>
          <div class="feature-item">
            <el-icon :size="24"><TrendCharts /></el-icon>
            <span>数据分析报表</span>
          </div>
        </div>
      </div>
      <div class="login-right">
        <h2 class="login-title">欢迎登录</h2>
        <p class="login-subtitle">请输入您的账号信息</p>
        <el-form
          ref="loginFormRef"
          :model="loginForm"
          :rules="loginRules"
          class="login-form"
        >
          <el-form-item prop="username">
            <el-input
              v-model="loginForm.username"
              placeholder="请输入用户名"
              size="large"
              :prefix-icon="User"
            />
          </el-form-item>
          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              size="large"
              :prefix-icon="Lock"
              :show-password="showPassword"
              @keyup.enter="handleLogin"
            >
              <template #suffix>
                <el-icon class="password-icon" @click="showPassword = !showPassword">
                  <View v-if="showPassword" />
                  <Hide v-else />
                </el-icon>
              </template>
            </el-input>
          </el-form-item>
          <el-form-item>
            <el-select
              v-model="loginForm.role"
              placeholder="选择角色（可选）"
              size="large"
              clearable
            >
              <el-option
                v-for="role in roleOptions"
                :key="role.value"
                :label="role.label"
                :value="role.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item>
            <div class="login-options">
              <el-checkbox v-model="loginForm.remember">记住密码</el-checkbox>
              <span class="forgot-password" @click="router.push('/forgot-password')">忘记密码？</span>
            </div>
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              size="large"
              class="login-button"
              :loading="loading"
              @click="handleLogin"
            >
              登 录
            </el-button>
          </el-form-item>
        </el-form>
        <div class="login-footer">
          <p>© 2024 奶牛牧场智慧养殖平台 版权所有</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@import '@/styles/variables.scss';

.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-box {
  width: 100%;
  max-width: 900px;
  display: flex;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.login-left {
  width: 50%;
  padding: 60px 40px;
  background: linear-gradient(135deg, #409eff 0%, #667eea 100%);
  color: #fff;
  display: flex;
  flex-direction: column;
  justify-content: space-between;

  .brand {
    text-align: center;

    .brand-logo {
      width: 100px;
      height: 100px;
      margin-bottom: 20px;
    }

    .brand-title {
      font-size: 28px;
      font-weight: 700;
      margin-bottom: 10px;
    }

    .brand-subtitle {
      font-size: 16px;
      opacity: 0.9;
    }
  }

  .features {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    margin-top: 40px;

    .feature-item {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      opacity: 0.9;
    }
  }
}

.login-right {
  width: 50%;
  padding: 60px 50px;
  display: flex;
  flex-direction: column;

  .login-title {
    font-size: 28px;
    font-weight: 700;
    color: #303133;
    margin-bottom: 8px;
  }

  .login-subtitle {
    font-size: 14px;
    color: #909399;
    margin-bottom: 30px;
  }

  .login-form {
    flex: 1;

    :deep(.el-form-item) {
      margin-bottom: 20px;
    }
  }

  .password-icon {
    cursor: pointer;
    color: #909399;

    &:hover {
      color: $primary-color;
    }
  }

  .login-options {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;

    .forgot-password {
      color: $primary-color;
      font-size: 13px;
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  .login-button {
    width: 100%;
    height: 44px;
    font-size: 16px;
    font-weight: 500;
  }

  .login-footer {
    margin-top: 20px;
    text-align: center;
    color: #909399;
    font-size: 12px;
  }
}

@media (max-width: 768px) {
  .login-box {
    flex-direction: column;
    max-width: 450px;
  }

  .login-left,
  .login-right {
    width: 100%;
    padding: 40px 30px;
  }

  .login-left {
    padding: 30px;

    .features {
      display: none;
    }
  }
}
</style>
