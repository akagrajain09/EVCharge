<template>
  <div class="map-page">
    <!-- Header -->
    <div class="map-header">
      <div>
        <h1 class="page-title">Map View</h1>
        <p class="page-sub">All charging stations on the map</p>
      </div>
      <div class="map-controls">
        <select v-model="filterStatus" @change="applyFilter" class="form-select" id="map-filter-status">
          <option value="">All Status</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>
        <select v-model="filterConnector" @change="applyFilter" class="form-select" id="map-filter-connector">
          <option value="">All Connectors</option>
          <option>Type 1</option><option>Type 2</option><option>CCS</option>
          <option>CHAdeMO</option><option>GB/T</option><option>Tesla</option>
        </select>
        <span class="station-count">{{ filteredStations.length }} stations</span>
      </div>
    </div>

    <div class="map-layout">
      <!-- Sidebar list -->
      <div class="map-sidebar">
        <div class="sidebar-inner">
          <div v-if="loading" class="loading-wrap"><div class="spinner"></div></div>
          <div v-else-if="filteredStations.length === 0" class="empty-state">
            <div class="empty-state-icon">🗺️</div>
            <p>No stations found</p>
          </div>
          <div
            v-else
            v-for="s in filteredStations"
            :key="s._id"
            :class="['station-card', { active: selectedStation?._id === s._id }]"
            @click="selectStation(s)"
            :id="`map-card-${s._id}`"
          >
            <div class="sc-header">
              <span class="sc-name">{{ s.name }}</span>
              <span :class="['badge', s.status === 'Active' ? 'badge-active' : 'badge-inactive']">
                <span class="badge-dot"></span>{{ s.status }}
              </span>
            </div>
            <div class="sc-meta">
              <span class="sc-tag">{{ s.connectorType }}</span>
              <span class="sc-power">{{ s.powerOutput }} kW</span>
            </div>
            <div class="sc-location" v-if="s.location.address">📍 {{ s.location.address }}</div>
          </div>
        </div>
      </div>

      <!-- Map container -->
      <div class="map-wrap" id="map-container">
        <!-- Leaflet map renders here -->
      </div>

      <!-- Station detail popup -->
      <transition name="slide-panel">
        <div v-if="selectedStation" class="detail-panel">
          <button class="panel-close" @click="selectedStation = null">✕</button>
          <div class="panel-icon">⚡</div>
          <h2 class="panel-name">{{ selectedStation.name }}</h2>
          <span :class="['badge', selectedStation.status === 'Active' ? 'badge-active' : 'badge-inactive']" style="margin-bottom:1rem">
            <span class="badge-dot"></span>{{ selectedStation.status }}
          </span>
          <div class="panel-details">
            <div class="detail-row">
              <span class="detail-label">📍 Address</span>
              <span>{{ selectedStation.location.address || 'N/A' }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">🌐 Coordinates</span>
              <span>{{ selectedStation.location.latitude.toFixed(5) }}, {{ selectedStation.location.longitude.toFixed(5) }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">⚙️ Connector</span>
              <span class="connector-tag">{{ selectedStation.connectorType }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">⚡ Power</span>
              <span class="power-val">{{ selectedStation.powerOutput }} kW</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">👤 Added by</span>
              <span>{{ selectedStation.createdBy?.name || 'N/A' }}</span>
            </div>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import api from '../api'

const stations = ref([])
const loading = ref(false)
const filterStatus = ref('')
const filterConnector = ref('')
const selectedStation = ref(null)
let map = null
let markersLayer = null

const filteredStations = computed(() => {
  return stations.value.filter(s => {
    if (filterStatus.value && s.status !== filterStatus.value) return false
    if (filterConnector.value && s.connectorType !== filterConnector.value) return false
    return true
  })
})

async function fetchStations() {
  loading.value = true
  try {
    const { data } = await api.get('/stations')
    stations.value = data.data
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

function applyFilter() {
  renderMarkers()
}

function selectStation(s) {
  selectedStation.value = s
  if (map) {
    map.setView([s.location.latitude, s.location.longitude], 14, { animate: true })
  }
}

async function initMap() {
  await nextTick()
  const L = (await import('leaflet')).default
  await import('leaflet/dist/leaflet.css')

  // Fix default marker icon path issue with Vite
  delete L.Icon.Default.prototype._getIconUrl
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  })

  map = L.map('map-container', { zoomControl: true }).setView([20.5937, 78.9629], 5)

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(map)

  markersLayer = L.layerGroup().addTo(map)
  renderMarkers()
}

function renderMarkers() {
  if (!map || !markersLayer) return
  const L = window.L || (typeof L !== 'undefined' ? L : null)

  import('leaflet').then(({ default: L }) => {
    markersLayer.clearLayers()

    filteredStations.value.forEach(s => {
      const isActive = s.status === 'Active'
      const markerHtml = `
        <div style="
          width:32px;height:32px;border-radius:50% 50% 50% 0;
          background:${isActive ? '#34d399' : '#f87171'};
          border:3px solid ${isActive ? '#065f46' : '#7f1d1d'};
          transform:rotate(-45deg);
          display:flex;align-items:center;justify-content:center;
          box-shadow:0 2px 8px rgba(0,0,0,0.4);
        ">
          <span style="transform:rotate(45deg);font-size:12px">⚡</span>
        </div>`

      const icon = L.divIcon({
        html: markerHtml,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -36],
      })

      const marker = L.marker([s.location.latitude, s.location.longitude], { icon })

      const popupContent = `
        <div style="font-family:Inter,sans-serif;min-width:200px">
          <strong style="font-size:14px">${s.name}</strong><br/>
          <span style="display:inline-block;margin:4px 0;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:${isActive ? 'rgba(52,211,153,0.15)' : 'rgba(248,113,113,0.15)'};color:${isActive ? '#34d399' : '#f87171'}">● ${s.status}</span><br/>
          <span style="font-size:12px;color:#8899aa">🔌 ${s.connectorType} &nbsp;·&nbsp; ⚡ ${s.powerOutput} kW</span>
          ${s.location.address ? `<br/><span style="font-size:11px;color:#8899aa">📍 ${s.location.address}</span>` : ''}
        </div>`

      marker.bindPopup(popupContent)
      marker.on('click', () => { selectedStation.value = s })
      markersLayer.addLayer(marker)
    })
  })
}

watch(filteredStations, renderMarkers)

onMounted(async () => {
  await fetchStations()
  await initMap()
})

onBeforeUnmount(() => {
  if (map) { map.remove(); map = null }
})
</script>

<style scoped>
.map-page { height: calc(100vh - var(--nav-height)); display: flex; flex-direction: column; overflow: hidden; }
.map-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 1rem 1.5rem; border-bottom: 1px solid var(--border);
  background: var(--bg-secondary); flex-shrink: 0; flex-wrap: wrap; gap: 0.75rem;
}
.page-title { font-size: 1.4rem; font-weight: 800; }
.page-sub { color: var(--text-secondary); font-size: 0.8rem; }
.map-controls { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
.station-count { font-size: 0.8rem; color: var(--text-secondary); font-weight: 600; white-space: nowrap; }
.map-layout { display: flex; flex: 1; overflow: hidden; position: relative; }
.map-sidebar {
  width: 300px; flex-shrink: 0;
  border-right: 1px solid var(--border);
  background: var(--bg-card); overflow: hidden;
  display: flex; flex-direction: column;
}
.sidebar-inner { overflow-y: auto; flex: 1; padding: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem; }
.map-wrap { flex: 1; position: relative; }
#map-container { width: 100%; height: 100%; }

.station-card {
  padding: 0.875rem; border-radius: var(--radius-sm);
  border: 1px solid var(--border); cursor: pointer;
  transition: var(--transition); background: var(--bg-secondary);
}
.station-card:hover, .station-card.active {
  border-color: var(--accent); background: var(--accent-glow);
}
.sc-header { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.4rem; }
.sc-name { font-size: 0.875rem; font-weight: 600; flex: 1; }
.sc-meta { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.3rem; }
.sc-tag { padding: 0.15rem 0.5rem; background: rgba(99,102,241,0.15); color: #a5b4fc; border-radius: 999px; font-size: 0.7rem; font-weight: 600; }
.sc-power { font-size: 0.75rem; color: var(--accent); font-weight: 700; }
.sc-location { font-size: 0.72rem; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Detail panel */
.detail-panel {
  position: absolute; right: 1rem; top: 1rem; z-index: 500;
  width: 280px; background: var(--bg-card);
  border: 1px solid var(--border); border-radius: var(--radius);
  padding: 1.25rem; box-shadow: var(--shadow), var(--shadow-glow);
}
.panel-close {
  position: absolute; top: 0.75rem; right: 0.75rem;
  width: 28px; height: 28px; border-radius: var(--radius-sm);
  border: 1px solid var(--border); background: transparent;
  color: var(--text-secondary); cursor: pointer; font-size: 0.9rem;
  display: flex; align-items: center; justify-content: center;
  transition: var(--transition);
}
.panel-close:hover { background: var(--red-bg); color: var(--red); }
.panel-icon { font-size: 2rem; margin-bottom: 0.5rem; }
.panel-name { font-size: 1.1rem; font-weight: 700; margin-bottom: 0.5rem; }
.panel-details { display: flex; flex-direction: column; gap: 0.6rem; }
.detail-row { display: flex; flex-direction: column; gap: 0.1rem; font-size: 0.8rem; }
.detail-label { color: var(--text-secondary); font-size: 0.72rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
.connector-tag { padding: 0.15rem 0.5rem; background: rgba(99,102,241,0.15); color: #a5b4fc; border-radius: 999px; font-size: 0.75rem; font-weight: 600; display: inline-block; }
.power-val { color: var(--accent); font-weight: 700; }

/* Transitions */
.slide-panel-enter-active, .slide-panel-leave-active { transition: all 0.25s ease; }
.slide-panel-enter-from, .slide-panel-leave-to { opacity: 0; transform: translateX(20px); }

/* Override Leaflet popup styles */
:global(.leaflet-popup-content-wrapper) {
  background: #111827 !important; border: 1px solid rgba(255,255,255,0.1) !important;
  border-radius: 10px !important; box-shadow: 0 8px 24px rgba(0,0,0,0.5) !important;
  color: #f0f4ff !important;
}
:global(.leaflet-popup-tip) { background: #111827 !important; }
:global(.leaflet-control-zoom a) { background: #111827 !important; color: #f0f4ff !important; border-color: rgba(255,255,255,0.1) !important; }
:global(.leaflet-control-zoom a:hover) { background: #1a2235 !important; }

@media (max-width: 768px) {
  .map-sidebar { display: none; }
  .detail-panel { width: calc(100% - 2rem); }
}
</style>
