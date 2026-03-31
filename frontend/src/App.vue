<template>
  <div id="app-root">
    <nav v-if="auth.isAuthenticated" class="navbar">
      <div class="nav-brand">
        <span class="brand-icon">⚡</span>
        <span class="brand-text">EV<span class="brand-accent">Charge</span></span>
      </div>
      <div class="nav-links">
        <RouterLink to="/stations" class="nav-link" active-class="active">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
          Stations
        </RouterLink>
        <RouterLink to="/map" class="nav-link" active-class="active">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>
          Map View
        </RouterLink>
      </div>
      <div class="nav-user">
        <div class="user-avatar">{{ auth.user?.name?.charAt(0).toUpperCase() }}</div>
        <span class="user-name">{{ auth.user?.name }}</span>
        <button @click="logout" class="btn-logout">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          Logout
        </button>
      </div>
    </nav>
    <main :class="{ 'with-nav': auth.isAuthenticated }">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import { useAuthStore } from './stores/auth'
import { useRouter } from 'vue-router'

const auth = useAuthStore()
const router = useRouter()

function logout() {
  auth.logout()
  router.push('/login')
}
</script>
