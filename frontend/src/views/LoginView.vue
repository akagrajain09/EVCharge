<template>
  <div class="login-page">
    <!-- Background glows -->
    <div class="glow glow-1"></div>
    <div class="glow glow-2"></div>

    <div class="login-container">
      <!-- Logo -->
      <div class="logo-wrap">
        <div class="logo-icon">⚡</div>
        <h1 class="logo-title">EV<span>Charge</span></h1>
        <p class="logo-sub">Charging Station Management</p>
      </div>

      <!-- Tab switcher -->
      <div class="tab-switcher">
        <button :class="['tab-btn', { active: mode === 'login' }]" @click="mode = 'login'">Sign In</button>
        <button :class="['tab-btn', { active: mode === 'register' }]" @click="mode = 'register'">Register</button>
      </div>

      <!-- Error alert -->
      <div v-if="error" class="alert alert-error">{{ error }}</div>

      <!-- Login Form -->
      <form v-if="mode === 'login'" @submit.prevent="handleLogin" class="auth-form">
        <div class="form-group">
          <label class="form-label">Email</label>
          <input v-model="loginForm.email" type="email" class="form-input" placeholder="you@example.com" required id="login-email" />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <div class="input-wrap">
            <input v-model="loginForm.password" :type="showPwd ? 'text' : 'password'" class="form-input" placeholder="••••••••" required id="login-password" />
            <button type="button" class="toggle-pwd" @click="showPwd = !showPwd">
              {{ showPwd ? '🙈' : '👁️' }}
            </button>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full" :disabled="loading" id="btn-login">
          <span v-if="loading" class="btn-spinner"></span>
          {{ loading ? 'Signing in...' : 'Sign In' }}
        </button>
      </form>

      <!-- Register Form -->
      <form v-else @submit.prevent="handleRegister" class="auth-form">
        <div class="form-group">
          <label class="form-label">Full Name</label>
          <input v-model="regForm.name" type="text" class="form-input" placeholder="John Doe" required id="reg-name" />
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input v-model="regForm.email" type="email" class="form-input" placeholder="you@example.com" required id="reg-email" />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <div class="input-wrap">
            <input v-model="regForm.password" :type="showPwd ? 'text' : 'password'" class="form-input" placeholder="Min 6 characters" required id="reg-password" />
            <button type="button" class="toggle-pwd" @click="showPwd = !showPwd">{{ showPwd ? '🙈' : '👁️' }}</button>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full" :disabled="loading" id="btn-register">
          <span v-if="loading" class="btn-spinner"></span>
          {{ loading ? 'Creating account...' : 'Create Account' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const mode = ref('login')
const loading = ref(false)
const error = ref('')
const showPwd = ref(false)

const loginForm = reactive({ email: '', password: '' })
const regForm = reactive({ name: '', email: '', password: '' })

async function handleLogin() {
  loading.value = true; error.value = ''
  try {
    await auth.login(loginForm.email, loginForm.password)
    router.push('/stations')
  } catch (e) {
    error.value = e.response?.data?.message || 'Login failed. Please try again.'
  } finally { loading.value = false }
}

async function handleRegister() {
  loading.value = true; error.value = ''
  try {
    await auth.register(regForm.name, regForm.email, regForm.password)
    router.push('/stations')
  } catch (e) {
    error.value = e.response?.data?.message || 'Registration failed. Please try again.'
  } finally { loading.value = false }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex; align-items: center; justify-content: center;
  position: relative; overflow: hidden; padding: 2rem;
}
.glow {
  position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.15; pointer-events: none;
}
.glow-1 { width: 400px; height: 400px; background: #38bdf8; top: -100px; left: -100px; }
.glow-2 { width: 300px; height: 300px; background: #6366f1; bottom: -80px; right: -80px; }
.login-container {
  width: 100%; max-width: 420px;
  background: var(--bg-card); border: 1px solid var(--border);
  border-radius: 16px; padding: 2.5rem;
  box-shadow: 0 20px 60px rgba(0,0,0,0.5), var(--shadow-glow);
  position: relative; z-index: 1;
}
.logo-wrap { text-align: center; margin-bottom: 2rem; }
.logo-icon { font-size: 2.5rem; margin-bottom: 0.5rem; }
.logo-title { font-size: 2rem; font-weight: 800; }
.logo-title span { color: var(--accent); }
.logo-sub { color: var(--text-secondary); font-size: 0.875rem; margin-top: 0.25rem; }
.tab-switcher {
  display: grid; grid-template-columns: 1fr 1fr;
  background: var(--bg-secondary); border-radius: var(--radius-sm);
  padding: 4px; margin-bottom: 1.5rem;
}
.tab-btn {
  padding: 0.5rem; border: none; background: transparent;
  color: var(--text-secondary); font-family: inherit;
  font-size: 0.875rem; font-weight: 600; border-radius: 6px;
  cursor: pointer; transition: var(--transition);
}
.tab-btn.active { background: var(--accent); color: #fff; }
.auth-form { display: flex; flex-direction: column; gap: 1rem; }
.input-wrap { position: relative; }
.input-wrap .form-input { padding-right: 2.5rem; }
.toggle-pwd {
  position: absolute; right: 0.6rem; top: 50%; transform: translateY(-50%);
  background: none; border: none; cursor: pointer; font-size: 1rem; padding: 0;
}
.btn-full { width: 100%; justify-content: center; margin-top: 0.5rem; padding: 0.75rem; font-size: 0.95rem; }
.btn-spinner {
  width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite;
  display: inline-block;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
