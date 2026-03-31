<template>
  <div class="stations-page">
    <!-- Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Charging Stations</h1>
        <p class="page-sub">Manage all EV charging stations</p>
      </div>
      <button class="btn btn-primary" @click="openAddModal" id="btn-add-station">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Add Station
      </button>
    </div>

    <!-- Stats row -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon total">⚡</div>
        <div><div class="stat-value">{{ stations.length }}</div><div class="stat-label">Total Stations</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon active">🟢</div>
        <div><div class="stat-value">{{ stations.filter(s => s.status === 'Active').length }}</div><div class="stat-label">Active</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon inactive">🔴</div>
        <div><div class="stat-value">{{ stations.filter(s => s.status === 'Inactive').length }}</div><div class="stat-label">Inactive</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon power">⚙️</div>
        <div><div class="stat-value">{{ avgPower }} kW</div><div class="stat-label">Avg Power</div></div>
      </div>
    </div>

    <!-- Filters -->
    <div class="filters-bar card">
      <div class="filter-group">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="filter-icon"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input v-model="filters.search" @input="fetchStations" type="text" class="filter-input" placeholder="Search stations..." id="filter-search" />
      </div>
      <select v-model="filters.status" @change="fetchStations" class="form-select filter-select" id="filter-status">
        <option value="">All Status</option>
        <option>Active</option>
        <option>Inactive</option>
      </select>
      <select v-model="filters.connectorType" @change="fetchStations" class="form-select filter-select" id="filter-connector">
        <option value="">All Connectors</option>
        <option>Type 1</option><option>Type 2</option><option>CCS</option>
        <option>CHAdeMO</option><option>GB/T</option><option>Tesla</option>
      </select>
      <select v-model="filters.power" @change="fetchStations" class="form-select filter-select" id="filter-power">
        <option value="">Any Power</option>
        <option value="0-50">0–50 kW</option>
        <option value="50-150">50–150 kW</option>
        <option value="150-350">150–350 kW</option>
        <option value="350-999">350+ kW</option>
      </select>
      <button v-if="hasFilters" @click="clearFilters" class="btn btn-secondary btn-sm">✕ Clear</button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="loading-wrap"><div class="spinner"></div></div>

    <!-- Error -->
    <div v-else-if="loadError" class="alert alert-error">{{ loadError }}</div>

    <!-- Table -->
    <div v-else-if="stations.length > 0" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Station Name</th>
            <th>Location</th>
            <th>Status</th>
            <th>Power Output</th>
            <th>Connector</th>
            <th>Added By</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in stations" :key="s._id">
            <td>
              <div class="station-name">{{ s.name }}</div>
              <div class="station-date text-muted text-sm">{{ formatDate(s.createdAt) }}</div>
            </td>
            <td>
              <div class="location-text">{{ s.location.address || '—' }}</div>
              <div class="text-muted text-sm">{{ s.location.latitude.toFixed(4) }}, {{ s.location.longitude.toFixed(4) }}</div>
            </td>
            <td>
              <span :class="['badge', s.status === 'Active' ? 'badge-active' : 'badge-inactive']">
                <span class="badge-dot"></span>{{ s.status }}
              </span>
            </td>
            <td><span class="power-val">{{ s.powerOutput }} kW</span></td>
            <td><span class="connector-tag">{{ s.connectorType }}</span></td>
            <td class="text-muted text-sm">{{ s.createdBy?.name || '—' }}</td>
            <td>
              <div class="action-btns">
                <button class="btn btn-secondary btn-sm" @click="openEditModal(s)" :id="`btn-edit-${s._id}`">✏️ Edit</button>
                <button class="btn btn-danger btn-sm" @click="confirmDelete(s)" :id="`btn-delete-${s._id}`">🗑️ Delete</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Empty state -->
    <div v-else class="empty-state card">
      <div class="empty-state-icon">🔌</div>
      <div class="font-bold">No charging stations found</div>
      <p class="text-muted text-sm" style="margin-top:0.5rem">Add your first station to get started</p>
    </div>

    <!-- Add/Edit Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal">
        <div class="modal-header">
          <h2 class="modal-title">{{ editingStation ? '✏️ Edit Station' : '⚡ Add Station' }}</h2>
          <button class="modal-close" @click="showModal = false">✕</button>
        </div>
        <div class="modal-body">
          <div v-if="formError" class="alert alert-error">{{ formError }}</div>
          <div class="form-group">
            <label class="form-label">Station Name *</label>
            <input v-model="form.name" type="text" class="form-input" placeholder="e.g. Downtown EV Hub" required id="form-name" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Latitude *</label>
              <input v-model.number="form.latitude" type="number" step="0.000001" class="form-input" placeholder="28.6139" id="form-lat" />
            </div>
            <div class="form-group">
              <label class="form-label">Longitude *</label>
              <input v-model.number="form.longitude" type="number" step="0.000001" class="form-input" placeholder="77.2090" id="form-lng" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Address</label>
            <input v-model="form.address" type="text" class="form-input" placeholder="e.g. Connaught Place, New Delhi" id="form-address" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Power Output (kW) *</label>
              <input v-model.number="form.powerOutput" type="number" min="0" step="0.1" class="form-input" placeholder="150" id="form-power" />
            </div>
            <div class="form-group">
              <label class="form-label">Status</label>
              <select v-model="form.status" class="form-select" id="form-status">
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Connector Type *</label>
            <select v-model="form.connectorType" class="form-select" id="form-connector">
              <option value="">Select connector...</option>
              <option>Type 1</option><option>Type 2</option><option>CCS</option>
              <option>CHAdeMO</option><option>GB/T</option><option>Tesla</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showModal = false">Cancel</button>
          <button class="btn btn-primary" @click="saveStation" :disabled="saving" id="btn-save-station">
            <span v-if="saving" class="btn-spinner-sm"></span>
            {{ saving ? 'Saving...' : (editingStation ? 'Update Station' : 'Create Station') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Delete Confirm Modal -->
    <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="showDeleteConfirm = false">
      <div class="modal" style="max-width: 400px;">
        <div class="modal-header">
          <h2 class="modal-title">🗑️ Delete Station</h2>
          <button class="modal-close" @click="showDeleteConfirm = false">✕</button>
        </div>
        <div class="modal-body">
          <p>Are you sure you want to delete <strong>{{ stationToDelete?.name }}</strong>? This action cannot be undone.</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="showDeleteConfirm = false">Cancel</button>
          <button class="btn btn-danger" @click="deleteStation" :disabled="deleting" id="btn-confirm-delete">
            {{ deleting ? 'Deleting...' : 'Delete Station' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import api from '../api'

const stations = ref([])
const loading = ref(false)
const loadError = ref('')
const showModal = ref(false)
const showDeleteConfirm = ref(false)
const editingStation = ref(null)
const stationToDelete = ref(null)
const saving = ref(false)
const deleting = ref(false)
const formError = ref('')

const filters = reactive({ search: '', status: '', connectorType: '', power: '' })
const hasFilters = computed(() => filters.search || filters.status || filters.connectorType || filters.power)
const avgPower = computed(() => {
  if (!stations.value.length) return 0
  return (stations.value.reduce((s, x) => s + x.powerOutput, 0) / stations.value.length).toFixed(1)
})

const defaultForm = () => ({ name: '', latitude: '', longitude: '', address: '', status: 'Active', powerOutput: '', connectorType: '' })
const form = reactive(defaultForm())

async function fetchStations() {
  loading.value = true; loadError.value = ''
  try {
    const params = {}
    if (filters.search) params.search = filters.search
    if (filters.status) params.status = filters.status
    if (filters.connectorType) params.connectorType = filters.connectorType
    if (filters.power) {
      const [min, max] = filters.power.split('-')
      params.minPower = min; params.maxPower = max
    }
    const { data } = await api.get('/stations', { params })
    stations.value = data.data
  } catch (e) {
    loadError.value = e.response?.data?.message || 'Failed to load stations'
  } finally { loading.value = false }
}

function clearFilters() {
  Object.assign(filters, { search: '', status: '', connectorType: '', power: '' })
  fetchStations()
}

function openAddModal() {
  editingStation.value = null
  Object.assign(form, defaultForm())
  formError.value = ''
  showModal.value = true
}

function openEditModal(s) {
  editingStation.value = s
  Object.assign(form, {
    name: s.name, latitude: s.location.latitude,
    longitude: s.location.longitude, address: s.location.address || '',
    status: s.status, powerOutput: s.powerOutput, connectorType: s.connectorType
  })
  formError.value = ''
  showModal.value = true
}

async function saveStation() {
  if (!form.name || !form.latitude || !form.longitude || !form.powerOutput || !form.connectorType) {
    formError.value = 'Please fill all required fields.'; return
  }
  saving.value = true; formError.value = ''
  const payload = {
    name: form.name,
    location: { latitude: form.latitude, longitude: form.longitude, address: form.address },
    status: form.status, powerOutput: form.powerOutput, connectorType: form.connectorType
  }
  try {
    if (editingStation.value) {
      await api.put(`/stations/${editingStation.value._id}`, payload)
    } else {
      await api.post('/stations', payload)
    }
    showModal.value = false
    fetchStations()
  } catch (e) {
    formError.value = e.response?.data?.message || e.response?.data?.errors?.[0]?.msg || 'Failed to save station'
  } finally { saving.value = false }
}

function confirmDelete(s) {
  stationToDelete.value = s
  showDeleteConfirm.value = true
}

async function deleteStation() {
  deleting.value = true
  try {
    await api.delete(`/stations/${stationToDelete.value._id}`)
    showDeleteConfirm.value = false
    fetchStations()
  } catch (e) {
    alert('Failed to delete station')
  } finally { deleting.value = false }
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

onMounted(fetchStations)
</script>

<style scoped>
.stations-page { padding: 2rem; max-width: 1400px; margin: 0 auto; }
.page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem; }
.page-title { font-size: 1.75rem; font-weight: 800; }
.page-sub { color: var(--text-secondary); font-size: 0.875rem; margin-top: 0.2rem; }
.stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1.5rem; }
.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem 1.5rem; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); }
.stat-icon { font-size: 1.75rem; }
.stat-value { font-size: 1.5rem; font-weight: 800; }
.stat-label { font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.04em; }
.filters-bar { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 1.5rem; padding: 1rem 1.25rem; }
.filter-group { display: flex; align-items: center; gap: 0.5rem; flex: 1; min-width: 200px; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 0 0.75rem; }
.filter-icon { width: 16px; height: 16px; color: var(--text-secondary); flex-shrink: 0; }
.filter-input { background: none; border: none; outline: none; color: var(--text-primary); font-family: inherit; font-size: 0.875rem; width: 100%; padding: 0.6rem 0; }
.filter-select { flex-shrink: 0; }
.station-name { font-weight: 600; }
.location-text { font-size: 0.875rem; }
.power-val { font-weight: 600; color: var(--accent); }
.connector-tag { padding: 0.2rem 0.6rem; background: rgba(99,102,241,0.15); color: #a5b4fc; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
.action-btns { display: flex; gap: 0.4rem; }
.btn-spinner-sm { width: 12px; height: 12px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; display: inline-block; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 900px) {
  .stats-row { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 600px) {
  .stats-row { grid-template-columns: 1fr; }
  .stations-page { padding: 1rem; }
}
</style>
