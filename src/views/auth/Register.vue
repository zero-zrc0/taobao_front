<template>
  <div class="auth-page">
    <!-- 页面头部 -->
    <div class="auth-header">
      <div class="header-content">
        <div class="back-btn" @click="goToHome">
          <i class="back-icon">←</i>
          <span class="back-text">首页</span>
        </div>
      </div>
    </div>

    <!-- 注册表单 -->
    <div class="auth-container">
      <div class="auth-form">
        <div class="form-header">
          <h2>创建新账号</h2>
          <p>请填写以下信息完成注册</p>
        </div>

        <form @submit.prevent="handleRegister">
          <!-- 用户名输入 -->
          <div class="form-group">
            <label for="username">用户名</label>
            <input
              id="username"
              v-model="registerForm.account"
              type="text"
              placeholder="请输入账号（4-20位字符）"
              required
              @blur="validateAccount"
            />
            <div v-if="usernameError" class="error-message">{{ usernameError }}</div>
          </div>

          <!-- 密码输入 -->
          <div class="form-group">
            <label for="password">密码</label>
            <input
              id="password"
              v-model="registerForm.password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="请输入密码（6-20位字符）"
              required
              @blur="validatePassword"
            />
            <span class="password-toggle" @click="togglePasswordVisibility">
              {{ showPassword ? '隐藏' : '显示' }}
            </span>
            <div v-if="passwordError" class="error-message">{{ passwordError }}</div>
          </div>

          <!-- 确认密码 -->
          <div class="form-group">
            <label for="confirmPassword">确认密码</label>
            <input
              id="confirmPassword"
              v-model="registerForm.confirmPassword"
              :type="showPassword ? 'text' : 'password'"
              placeholder="请再次输入密码"
              required
              @blur="validateConfirmPassword"
            />
            <div v-if="confirmPasswordError" class="error-message">{{ confirmPasswordError }}</div>
          </div>

          <!-- 用户协议 -->
          <div class="agreement" :class="{ required: agreementRequired }">
            <label class="agreement-label">
              <input type="checkbox" v-model="registerForm.agreed" required />
              <span class="agreement-text">我已阅读并同意</span>
            </label>
            <a href="#" class="agreement-link" @click.prevent="showAgreement">《用户协议》</a>
            <span class="agreement-text">和</span>
            <a href="#" class="agreement-link" @click.prevent="showPrivacy">《隐私政策》</a>
          </div>

          <!-- 注册按钮 -->
          <button type="submit" class="submit-btn" :disabled="loading || !registerForm.agreed">
            {{ loading ? '注册中...' : '注册' }}
          </button>
        </form>

        <!-- 登录链接 -->
        <div class="auth-footer">
          <p>已有账号？<a href="#" @click.prevent="goToLogin">立即登录</a></p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { register } from '@/api/modules/user'
import type { RegisterParams } from '@/types/user'

const router = useRouter()

// 注册表单数据
const registerForm = ref({
  account: '',
  password: '',
  confirmPassword: '',
  agreed: false
})

// 错误信息
const usernameError = ref('')
const passwordError = ref('')
const confirmPasswordError = ref('')

const showPassword = ref(false)
const loading = ref(false)
const agreementRequired = ref(false)

// 验证方法
const validateAccount = () => {
  const account = registerForm.value.account.trim()
  if (!account) {
    usernameError.value = '请输入账号'
    return false
  }
  if (account.length < 4 || account.length > 20) {
    usernameError.value = '账号长度应为4-20位字符'
    return false
  }
  if (!/^[a-zA-Z0-9_]+$/.test(account)) {
    usernameError.value = '账号只能包含字母、数字和下划线'
    return false
  }
  usernameError.value = ''
  return true
}

const validatePassword = () => {
  const password = registerForm.value.password
  if (!password) {
    passwordError.value = '请输入密码'
    return false
  }
  if (password.length < 6 || password.length > 20) {
    passwordError.value = '密码长度应为6-20位字符'
    return false
  }
  passwordError.value = ''
  return true
}

const validateConfirmPassword = () => {
  const password = registerForm.value.password
  const confirmPassword = registerForm.value.confirmPassword
  if (!confirmPassword) {
    confirmPasswordError.value = '请确认密码'
    return false
  }
  if (password !== confirmPassword) {
    confirmPasswordError.value = '两次输入的密码不一致'
    return false
  }
  confirmPasswordError.value = ''
  return true
}


const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}



const handleRegister = async () => {
  // 重置协议高亮状态
  agreementRequired.value = false;
  
  // 验证所有字段
  const validations = [
    validateAccount(),
    validatePassword(),
    validateConfirmPassword()
  ]

  if (validations.some(valid => !valid)) {
    ElMessage.error('请检查表单信息')
    return
  }

  if (!registerForm.value.agreed) {
    ElMessage.error('请同意用户协议和隐私政策')
    // 高亮显示用户协议部分
    agreementRequired.value = true;
    return
  }

  loading.value = true
  
  try {
    // 创建注册参数对象，使用 RegisterParams 类型并设置默认 userType 为 'customer'
    const registerParams: RegisterParams = {
      account: registerForm.value.account,
      password: registerForm.value.password,
      userType: 'customer' // 默认注册为客户类型
    }
    
    // 调用注册API
    const response = await register(registerParams)
    
    // 在控制台打印注册返回的数据
    console.log('注册成功，返回数据:', response)
    
    ElMessage.success('注册成功！')
    
    // 跳转到登录页面
    router.push('/login')
  } catch (error: any) {
    console.error('注册失败:', error)
    ElMessage.error(error.message || '注册失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

const showAgreement = () => {
  ElMessage.info('用户协议页面暂未开放')
}

const showPrivacy = () => {
  ElMessage.info('隐私政策页面暂未开放')
}

const goToLogin = () => {
  router.push('/login')
}

const goToHome = () => {
  router.push('/home')
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  background: #f5f5f5;
}

/* 页面头部样式 */
.auth-header {
  background: transparent;
  padding: 20px 0;
}

/* 页面头部样式 */
.auth-header {
  background: transparent;
  padding: 20px 0;
  position: relative;
  height: 60px;
}

.header-content {
  position: absolute;
  top: 20px;
  left: 40px;
  z-index: 100;
}

.page-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.back-btn {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #333;
  padding: 8px 12px;
  border-radius: 6px;
  transition: all 0.3s;
}

.back-btn:hover {
  background: rgba(0, 0, 0, 0.05);
}

.back-icon {
  font-size: 18px;
  margin-right: 5px;
}

.back-text {
  font-size: 14px;
}

.page-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0;
  margin-left: 20px;
}

/* 注册容器样式 */
.auth-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 100px);
  padding: 20px;
}

.auth-form {
  background: white;
  border-radius: 12px;
  padding: 40px 30px;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.form-header {
  text-align: center;
  margin-bottom: 30px;
}

.form-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  margin: 0 0 8px 0;
}

.form-header p {
  font-size: 14px;
  color: #666;
  margin: 0;
}

/* 表单样式 */
.form-group {
  margin-bottom: 20px;
  position: relative;
}

.form-group label {
  display: block;
  font-size: 14px;
  color: #333;
  margin-bottom: 8px;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  transition: all 0.3s;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #16a085;
  box-shadow: 0 0 0 2px rgba(22, 160, 133, 0.1);
}

.error-message {
  color: #16a085;
  font-size: 12px;
  margin-top: 4px;
}

.password-toggle {
  position: absolute;
  right: 12px;
  top: 38px;
  font-size: 12px;
  color: #666;
  cursor: pointer;
  user-select: none;
}

.password-toggle:hover {
  color: #16a085;
}



/* 用户协议样式 */
.agreement {
  margin-bottom: 30px;
  text-align: center;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.agreement-label {
  display: flex;
  align-items: center;
  font-size: 14px;
  color: #666;
  cursor: pointer;
  white-space: nowrap;
}

.agreement.required {
  color: #16a085;
}

.agreement.required .agreement-label {
  color: #16a085;
}

.agreement.required .agreement-text {
  color: #16a085;
}

.agreement-label input[type="checkbox"] {
  appearance: none;
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  border: 2px solid #ddd;
  border-radius: 3px;
  position: relative;
  cursor: pointer;
  margin-right: 8px;
}

.agreement-label input[type="checkbox"]:checked::before {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(45deg);
  width: 5px;
  height: 10px;
  border: solid #16a085;
  border-width: 0 2px 2px 0;
  display: block;
}

.agreement-text {
  font-size: 14px;
  color: #666;
  white-space: nowrap;
}

.agreement-link {
  color: #16a085;
  text-decoration: none;
  font-size: 14px;
  white-space: nowrap;
}

.agreement-link:hover {
  text-decoration: underline;
}

/* 提交按钮样式 */
.submit-btn {
  width: 100%;
  padding: 14px;
  background: #16a085;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.submit-btn:hover:not(:disabled) {
  background: #12806b;
  transform: translateY(-1px);
}

.submit-btn:disabled {
  background: #ccc;
  cursor: not-allowed;
  transform: none;
}

/* 底部链接样式 */
.auth-footer {
  text-align: center;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #f0f0f0;
}

.auth-footer p {
  font-size: 14px;
  color: #666;
  margin: 0;
}

.auth-footer a {
  color: #16a085;
  text-decoration: none;
  font-weight: 500;
}

.auth-footer a:hover {
  text-decoration: underline;
}
</style>