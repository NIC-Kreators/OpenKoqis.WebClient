<template>
  <div class="almaty-map-wrapper" :class="[dark ? 'is-dark-theme' : 'is-light-theme']">
    <!-- Clean Minimal Toolbar -->
    <div class="map-toolbar">
      <div class="districts-filter">
        <button
          v-for="dist in districts"
          :key="dist.id"
          type="button"
          class="dist-btn"
          :class="{ 'is-active': isDistrictActive(dist.id) }"
          @click="toggleDistrict(dist.id)"
        >
          {{ dist.name }}
        </button>
      </div>

      <button
        v-if="route"
        type="button"
        class="route-toggle-btn"
        :class="{ 'is-active': showRoutePolyline }"
        @click="toggleRoute"
      >
        <RouteIcon :size="14" />
        <span>{{ t('map.route') }}</span>
      </button>
    </div>

    <!-- Map Canvas -->
    <div
      ref="mapContainerRef"
      class="leaflet-map-element"
      :class="{ 'is-dark-theme': dark }"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { Route as RouteIcon } from 'lucide-vue-next'
import type { Container, WasteRoute } from '~/types/waste'

const props = withDefaults(
  defineProps<{
    containers: Container[]
    route?: WasteRoute | null
    selectedBin?: Container | null
    dark?: boolean
    manualDetourBinIds?: string[]
  }>(),
  {
    route: null,
    selectedBin: null,
    dark: false,
    manualDetourBinIds: () => []
  }
)

const emit = defineEmits<{
  (e: 'select', bin: Container): void
}>()

const { t, locale } = useI18n()

const mapContainerRef = ref<HTMLDivElement | null>(null)
const selectedDistricts = ref<string[]>(['all'])
const showRoutePolyline = ref(true)

let mapInstance: any = null
let L: any = null
let tileLayerInstance: any = null
let markersLayer: any = null
let routePolylineLayer: any = null
let depotMarker: any = null

const districts = computed(() => {
  const unique = Array.from(new Set(props.containers.map(c => c.district))).sort()
  return [
    { id: 'all', name: t('map.allDistricts') },
    ...unique.map(d => ({ id: d, name: d.replace(' район', '') }))
  ]
})

const isDistrictActive = (distId: string) => {
  if (distId === 'all') {
    return selectedDistricts.value.includes('all')
  }
  return selectedDistricts.value.includes(distId)
}

const toggleDistrict = (distId: string) => {
  if (distId === 'all') {
    selectedDistricts.value = ['all']
  } else if (selectedDistricts.value.includes('all')) {
    selectedDistricts.value = [distId]
  } else if (selectedDistricts.value.includes(distId)) {
    const next = selectedDistricts.value.filter(d => d !== distId)
    selectedDistricts.value = next.length > 0 ? next : ['all']
  } else {
    selectedDistricts.value.push(distId)
    const realDistricts = districts.value.filter(d => d.id !== 'all').map(d => d.id)
    if (realDistricts.every(d => selectedDistricts.value.includes(d))) {
      selectedDistricts.value = ['all']
    }
  }

  renderMarkers()
  if (showRoutePolyline.value) {
    drawRoute()
  }
}

const getFillLabel = (pct: number) => {
  if (pct >= 85) return t('dashboard.fillStatus.critical')
  if (pct >= 60) return t('dashboard.fillStatus.warning')
  return t('dashboard.fillStatus.normal')
}

onMounted(async () => {
  if (import.meta.client) {
    L = await import('leaflet')
    initMap()
  }
})

onUnmounted(() => {
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
  }
})

const initMap = () => {
  if (!mapContainerRef.value || !L) return

  mapInstance = L.map(mapContainerRef.value, {
    center: [43.2389, 76.9200],
    zoom: 13,
    zoomControl: false,
    attributionControl: false
  })

  L.control.zoom({ position: 'bottomright' }).addTo(mapInstance)

  tileLayerInstance = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  }).addTo(mapInstance)

  markersLayer = L.layerGroup().addTo(mapInstance)

  addDepotMarker()
  renderMarkers()

  if (showRoutePolyline.value) {
    drawRoute()
  }
}

const addDepotMarker = () => {
  if (!mapInstance || !L) return
  if (depotMarker) {
    mapInstance.removeLayer(depotMarker)
    depotMarker = null
  }

  const depot = props.route?.truck.depot
  if (!depot) return

  const depotCoords: [number, number] = [depot.lat, depot.lon]
  const depotIcon = L.divIcon({
    className: 'custom-depot-icon',
    html: `
      <div class="depot-marker-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
          <path d="M15 18H9"/>
          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
          <circle cx="17" cy="18" r="2"/>
          <circle cx="7" cy="18" r="2"/>
        </svg>
        <span>${t('map.depot')}</span>
      </div>
    `,
    iconSize: [104, 32],
    iconAnchor: [52, 16]
  })

  depotMarker = L.marker(depotCoords, { icon: depotIcon })
    .bindPopup(`<strong>${depot.name}</strong><br><span style="color:#6B7280">${t('map.depotPopupSub')}</span>`)
    .addTo(mapInstance)
}

const renderMarkers = () => {
  if (!markersLayer || !L) return

  markersLayer.clearLayers()

  const filtered = selectedDistricts.value.includes('all')
    ? props.containers
    : props.containers.filter(c => selectedDistricts.value.includes(c.district))

  filtered.forEach(bin => {
    let colorClass = 'pin-normal'
    if (bin.fillLevelPct >= 85) colorClass = 'pin-critical'
    else if (bin.fillLevelPct >= 60) colorClass = 'pin-warning'

    const isSel = props.selectedBin?.id === bin.id
    const isDetour = props.manualDetourBinIds?.includes(bin.id)

    const iconHtml = `
      <div class="ok-bin-pin ${colorClass} ${isSel ? 'is-selected' : ''} ${isDetour ? 'is-detour-stop' : ''}">
        <div class="pin-core">
          <span class="pin-val">${bin.fillLevelPct}%</span>
        </div>
      </div>
    `

    const icon = L.divIcon({
      className: 'custom-bin-div-icon',
      html: iconHtml,
      iconSize: [38, 38],
      iconAnchor: [19, 19]
    })

    const marker = L.marker([bin.lat, bin.lon], { icon })

    marker.on('click', () => {
      emit('select', bin)
    })

    const pctColor = bin.fillLevelPct >= 85 ? '#E04F40' : bin.fillLevelPct >= 60 ? '#B45309' : '#166534'

    marker.bindPopup(`
      <div style="font-family: Inter, sans-serif; font-size: 13px; color: #111827; line-height: 1.45;">
        <div style="font-weight: 600; margin-bottom: 2px;">${bin.address}</div>
        <div style="font-size: 12px; color: #6B7280; margin-bottom: 6px;">${bin.district}</div>
        <div style="font-weight: 600;">
          ${t('map.fillLabel')}: <span style="color: ${pctColor}">${bin.fillLevelPct}%</span>
        </div>
        <div style="font-size: 12px; color: #4B5563;">${getFillLabel(bin.fillLevelPct)}</div>
      </div>
    `)

    markersLayer.addLayer(marker)
  })
}

const drawRoute = () => {
  if (!mapInstance || !L) return

  if (routePolylineLayer) {
    mapInstance.removeLayer(routePolylineLayer)
    routePolylineLayer = null
  }

  if (!props.route || props.route.stops.length === 0) return

  const visibleStops = selectedDistricts.value.includes('all')
    ? props.route.stops
    : props.route.stops.filter(s => selectedDistricts.value.includes(s.district))

  if (visibleStops.length === 0) return

  const depot = props.route.truck.depot
  const depotCoords: [number, number] = [depot.lat, depot.lon]

  const latLngs: Array<[number, number]> = [
    depotCoords,
    ...visibleStops.map(s => [s.lat, s.lon] as [number, number]),
    depotCoords
  ]

  const routeColor = props.dark ? '#4CD137' : '#2E9B24'

  routePolylineLayer = L.polyline(latLngs, {
    color: routeColor,
    weight: 3.5,
    opacity: 0.85,
    dashArray: '7, 7',
    lineJoin: 'round'
  }).addTo(mapInstance)

  routePolylineLayer.bindTooltip(
    `<strong>${t('map.currentRoute')}</strong><br>${t('map.routeTooltipMeta', { count: visibleStops.length, distance: props.route.distanceKm })}`,
    { sticky: true }
  )
}

const toggleRoute = () => {
  showRoutePolyline.value = !showRoutePolyline.value
  if (showRoutePolyline.value) {
    drawRoute()
  } else if (routePolylineLayer && mapInstance) {
    mapInstance.removeLayer(routePolylineLayer)
    routePolylineLayer = null
  }
}

watch(
  () => props.containers,
  () => {
    renderMarkers()
    if (showRoutePolyline.value) drawRoute()
  },
  { deep: true }
)

watch(
  () => props.selectedBin,
  newBin => {
    renderMarkers()
    if (newBin && mapInstance) {
      mapInstance.panTo([newBin.lat, newBin.lon], { animate: true, duration: 0.5 })
    }
  }
)

watch(
  () => props.dark,
  () => {
    if (showRoutePolyline.value) {
      drawRoute()
    }
  }
)

watch(
  () => props.route,
  () => {
    addDepotMarker()
    if (showRoutePolyline.value) {
      drawRoute()
    }
  },
  { deep: true }
)

watch(
  () => props.manualDetourBinIds,
  () => {
    renderMarkers()
    if (showRoutePolyline.value) {
      drawRoute()
    }
  },
  { deep: true }
)

watch(locale, () => {
  addDepotMarker()
  renderMarkers()
  if (showRoutePolyline.value) {
    drawRoute()
  }
})
</script>

<style>
.custom-bin-div-icon,
.custom-depot-icon {
  background: transparent;
  border: none;
}

.leaflet-control-attribution {
  display: none !important;
}

.leaflet-map-element.is-dark-theme .leaflet-tile-pane {
  filter: invert(100%) hue-rotate(180deg) brightness(86%) contrast(92%);
}

.leaflet-tile-pane {
  transition: filter 0.25s ease;
}

.ok-bin-pin {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.16s ease;
}

.ok-bin-pin:hover,
.ok-bin-pin.is-selected {
  transform: scale(1.18);
  z-index: 1000 !important;
}

.ok-bin-pin .pin-core {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 2.5px solid #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.28);
  font-family: 'Inter', system-ui, sans-serif;
  font-weight: 700;
  font-size: 11px;
  letter-spacing: -0.02em;
}

.almaty-map-wrapper.is-dark-theme .ok-bin-pin .pin-core {
  border-color: #0E1210;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);
}

.ok-bin-pin.is-selected .pin-core {
  box-shadow: 0 0 0 3px #111827, 0 4px 14px rgba(15, 23, 42, 0.35);
}

.almaty-map-wrapper.is-dark-theme .ok-bin-pin.is-selected .pin-core {
  box-shadow: 0 0 0 3px #F2F5F1, 0 4px 14px rgba(0, 0, 0, 0.65);
}

.ok-bin-pin.pin-critical .pin-core {
  background: #E04F40;
  color: #FFFFFF;
}

.ok-bin-pin.pin-warning .pin-core {
  background: #F2A93B;
  color: #1F1604;
}

.ok-bin-pin.pin-normal .pin-core {
  background: #4CD137;
  color: #0F290A;
}

.ok-bin-pin.is-detour-stop .pin-core {
  box-shadow: 0 0 0 3px #3B82F6, 0 4px 12px rgba(15, 23, 42, 0.3);
}

.depot-marker-box {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 8px;
  background: #FFFFFF;
  border: 1.5px solid #2E9B24;
  color: #166534;
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.16);
  white-space: nowrap;
}

.almaty-map-wrapper.is-dark-theme .depot-marker-box {
  background: #131815;
  border-color: #4CD137;
  color: #7FE06C;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
}
</style>

<style scoped>
.almaty-map-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 480px;
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--bg-surface);
  border: 1px solid var(--border);
}

.map-toolbar {
  padding: 10px 14px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  z-index: 400;
}

.districts-filter {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.dist-btn {
  padding: 5px 11px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-3);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}

.dist-btn:hover {
  color: var(--text-1);
  border-color: var(--border-strong);
}

.dist-btn.is-active {
  background: var(--bg-nav-active);
  border-color: transparent;
  color: var(--text-nav-active);
  font-weight: 600;
}

.route-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-2);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}

.route-toggle-btn:hover {
  color: var(--text-1);
  border-color: var(--border-strong);
}

.route-toggle-btn.is-active {
  background: var(--bg-nav-active);
  border-color: transparent;
  color: var(--text-nav-active);
  font-weight: 600;
}

.leaflet-map-element {
  flex: 1;
  width: 100%;
  min-height: 430px;
  background: var(--bg-surface-2);
}
</style>
