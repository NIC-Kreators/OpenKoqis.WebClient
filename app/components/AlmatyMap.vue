<template>
  <div class="almaty-map-wrapper" :class="[dark ? 'is-dark-theme' : 'is-light-theme']">
    <!-- Clean Minimal Toolbar -->
    <div class="map-toolbar">
      <template v-if="operatorMode">
        <div class="op-legend" :aria-label="t('forecastUi.map.legendAria')">
          <span class="op-legend-item">
            <span class="op-legend-dot is-collect" />
            <span>{{ t('forecastUi.status.collect') }}</span>
          </span>
          <span class="op-legend-item">
            <span class="op-legend-dot is-ok" />
            <span>{{ t('forecastUi.status.ok') }}</span>
          </span>
          <span class="op-legend-item">
            <span class="op-legend-dot is-none" />
            <span>{{ t('forecastUi.status.noReading') }}</span>
          </span>
        </div>

        <button
          type="button"
          class="route-toggle-btn"
          @click="fitAllContainers"
        >
          <Maximize2 :size="13" />
          <span>{{ t('forecastUi.map.fitAllBins') }}</span>
        </button>
      </template>

      <template v-else>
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
      </template>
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
import { Maximize2, Route as RouteIcon } from 'lucide-vue-next'
import type { Container, WasteRoute } from '~/types/waste'

const props = withDefaults(
  defineProps<{
    containers: Container[]
    route?: WasteRoute | null
    selectedBin?: Container | null
    dark?: boolean
    manualDetourBinIds?: string[]
    autoFitBounds?: boolean
    operatorMode?: boolean
    collectTodayIds?: string[]
    noReadingIds?: string[]
    forecastByBinId?: Record<string, number | null>
    lastEmptiedByBinId?: Record<string, string>
  }>(),
  {
    route: null,
    selectedBin: null,
    dark: false,
    manualDetourBinIds: () => [],
    autoFitBounds: false,
    operatorMode: false,
    collectTodayIds: () => [],
    noReadingIds: () => [],
    forecastByBinId: () => ({}),
    lastEmptiedByBinId: () => ({})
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
let hasAutoFitted = false
let resizeTimer: ReturnType<typeof setTimeout> | null = null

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
  if (resizeTimer) {
    clearTimeout(resizeTimer)
    resizeTimer = null
  }
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
  }
})

const fitAllContainers = () => {
  if (!mapInstance || !L || props.containers.length === 0) return
  const bounds = L.latLngBounds(props.containers.map(c => [c.lat, c.lon]))
  if (bounds.isValid()) {
    mapInstance.fitBounds(bounds, {
      padding: [52, 52],
      maxZoom: 12,
      animate: hasAutoFitted
    })
    hasAutoFitted = true
  }
}

const initMap = () => {
  if (!mapContainerRef.value || !L) return

  const initialCenter: [number, number] = props.autoFitBounds ? [-34.80, 141.90] : [43.2389, 76.9200]
  const initialZoom = props.autoFitBounds ? 9 : 13

  mapInstance = L.map(mapContainerRef.value, {
    center: initialCenter,
    zoom: initialZoom,
    zoomControl: false,
    attributionControl: false
  })

  L.control.zoom({ position: 'bottomright' }).addTo(mapInstance)

  tileLayerInstance = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  })
  tileLayerInstance.on('tileerror', () => {
    // Keep silent when offline
  })
  tileLayerInstance.addTo(mapInstance)

  markersLayer = L.layerGroup().addTo(mapInstance)

  if (props.operatorMode) {
    mapInstance.on('zoomend', () => {
      renderMarkers()
    })
  }

  addDepotMarker()
  renderMarkers()

  if (props.autoFitBounds && props.containers.length > 0 && !hasAutoFitted) {
    fitAllContainers()
  }

  resizeTimer = setTimeout(() => {
    mapInstance?.invalidateSize()
    if (props.autoFitBounds && props.containers.length > 0 && !hasAutoFitted) {
      fitAllContainers()
    }
  }, 140)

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

const renderOperatorMarkers = () => {
  if (!markersLayer || !L) return
  markersLayer.clearLayers()
  if (props.containers.length === 0) return

  const bySite = new Map<string, Container[]>()
  for (const bin of props.containers) {
    const key = bin.siteId ?? bin.address
    const list = bySite.get(key) ?? []
    list.push(bin)
    bySite.set(key, list)
  }

  const collectSet = new Set(props.collectTodayIds)
  const noReadSet = new Set(props.noReadingIds)

  for (const siteBins of bySite.values()) {
    const sorted = [...siteBins].sort((a, b) => (a.binNumber ?? 1) - (b.binNumber ?? 1))

    if (sorted.length > 1) {
      const avgLat = sorted.reduce((acc, b) => acc + b.lat, 0) / sorted.length
      const avgLon = sorted.reduce((acc, b) => acc + b.lon, 0) / sorted.length
      L.circleMarker([avgLat, avgLon], {
        radius: 4,
        color: props.dark ? '#F2F5F1' : '#111827',
        weight: 1.5,
        fillColor: props.dark ? '#131815' : '#FFFFFF',
        fillOpacity: 1,
        interactive: false
      }).addTo(markersLayer)
    }

    sorted.forEach((bin, idx) => {
      const isNoRead = noReadSet.has(bin.id)
      const isCollect = !isNoRead && collectSet.has(bin.id)
      const forecast = props.forecastByBinId[bin.id] ?? null
      const lastEmptied = props.lastEmptiedByBinId[bin.id] ?? '—'
      const isSel = props.selectedBin?.id === bin.id

      let colorClass = 'pin-normal'
      if (isNoRead) colorClass = 'pin-noreading'
      else if (isCollect && forecast !== null && forecast >= 60) colorClass = 'pin-critical'
      else if (isCollect) colorClass = 'pin-warning'

      const shortId = `B${bin.binNumber ?? idx + 1}`
      const valText = isNoRead ? '—' : `${Math.round(bin.fillLevelPct)}%`

      let iconAnchor: [number, number] = [23, 21]
      if (sorted.length === 2) {
        iconAnchor = idx === 0 ? [50, 21] : [-4, 21]
      } else if (sorted.length > 2) {
        const offset = (idx - (sorted.length - 1) / 2) * 52
        iconAnchor = [23 - offset, 21]
      } else if (bin.id === 'mil-bin06' || bin.id === 'mil-bin07') {
        const b6 = props.containers.find(c => c.id === 'mil-bin06')
        const b7 = props.containers.find(c => c.id === 'mil-bin07')
        if (b6 && b7 && mapInstance) {
          const p6 = mapInstance.latLngToContainerPoint([b6.lat, b6.lon])
          const p7 = mapInstance.latLngToContainerPoint([b7.lat, b7.lon])
          const dx = Math.abs(p7.x - p6.x)
          const dy = Math.abs(p7.y - p6.y)
          if (dx < 54 && dy < 42) {
            const extra = Math.ceil((54 - dx) / 2)
            iconAnchor = bin.id === 'mil-bin06' ? [23 + extra, 21] : [23 - extra, 21]
          }
        }
      }

      const iconHtml = `
        <div class="ok-op-pin ${colorClass} ${isSel ? 'is-selected' : ''}" data-bin="${bin.id}">
          <div class="op-pin-core">
            <span class="op-pin-id">${shortId}</span>
            <span class="op-pin-val">${valText}</span>
          </div>
        </div>
      `

      const icon = L.divIcon({
        className: 'custom-bin-div-icon',
        html: iconHtml,
        iconSize: [46, 42],
        iconAnchor
      })

      const marker = L.marker([bin.lat, bin.lon], {
        icon,
        zIndexOffset: isSel ? 900 : isCollect ? 400 : 100
      })

      marker.on('click', () => {
        emit('select', bin)
      })

      const statusText = isNoRead
        ? t('forecastUi.status.noReading')
        : isCollect
          ? t('forecastUi.status.collect')
          : t('forecastUi.status.ok')
      const statusColor = isNoRead ? '#6B7280' : isCollect ? '#B45309' : '#166534'

      const tooltipHtml = isNoRead
        ? `<div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.45;color:#111827;">
            <div style="font-weight:700;">${bin.id} <span style="font-weight:500;color:#6B7280;">· ${bin.address}</span></div>
            <div style="color:#6B7280;font-style:italic;margin-top:2px;">${t('forecastUi.status.noReading')}</div>
          </div>`
        : `<div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.45;color:#111827;">
            <div style="font-weight:700;">${bin.id} <span style="font-weight:500;color:#6B7280;">· ${bin.address}</span></div>
            <div style="font-weight:700;color:${statusColor};margin-bottom:3px;">${statusText}</div>
            <div>${t('forecastUi.fields.currentFill')}: <strong>${Math.round(bin.fillLevelPct)}%</strong></div>
            <div>${t('forecastUi.fields.forecast24h')}: <strong>${forecast !== null ? `${forecast}%` : '—'}</strong></div>
            <div>${t('forecastUi.fields.lastEmptied')}: <strong>${lastEmptied}</strong></div>
          </div>`

      marker.bindTooltip(tooltipHtml, {
        direction: 'top',
        offset: [0, -22],
        opacity: 0.98,
        className: 'ok-op-tooltip'
      })

      markersLayer.addLayer(marker)
    })
  }
}

const renderMarkers = () => {
  if (!markersLayer || !L) return

  if (props.operatorMode) {
    renderOperatorMarkers()
    return
  }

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
  newContainers => {
    renderMarkers()
    if (props.autoFitBounds && newContainers.length > 0 && !hasAutoFitted) {
      fitAllContainers()
    }
    if (showRoutePolyline.value) drawRoute()
  },
  { deep: true }
)

watch(
  () => [props.collectTodayIds, props.noReadingIds, props.forecastByBinId, props.lastEmptiedByBinId],
  () => {
    if (props.operatorMode) {
      renderMarkers()
    }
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

.ok-op-pin {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 42px;
  cursor: pointer;
  transition: transform 0.14s ease;
}

.ok-op-pin:hover,
.ok-op-pin.is-selected {
  transform: scale(1.12);
}

.op-pin-core {
  width: 44px;
  height: 40px;
  border-radius: 11px;
  border: 2.5px solid #FFFFFF;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1.05;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.28);
  font-family: 'Inter', system-ui, sans-serif;
}

.almaty-map-wrapper.is-dark-theme .op-pin-core {
  border-color: #0E1210;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);
}

.op-pin-id {
  font-size: 9px;
  font-weight: 700;
  opacity: 0.9;
}

.op-pin-val {
  font-size: 12px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.ok-op-pin.pin-critical .op-pin-core {
  background: #E04F40;
  color: #FFFFFF;
}

.ok-op-pin.pin-warning .op-pin-core {
  background: #F2A93B;
  color: #1F1604;
}

.ok-op-pin.pin-normal .op-pin-core {
  background: #4CD137;
  color: #0F290A;
}

.ok-op-pin.pin-noreading .op-pin-core {
  background: rgba(243, 244, 246, 0.92);
  color: #6B7280;
  border-style: dashed;
  border-color: #9CA3AF;
}

.almaty-map-wrapper.is-dark-theme .ok-op-pin.pin-noreading .op-pin-core {
  background: rgba(23, 29, 25, 0.92);
  color: #8F9990;
  border-style: dashed;
  border-color: #667067;
}

.ok-op-pin.is-selected .op-pin-core {
  box-shadow: 0 0 0 3px #111827, 0 5px 14px rgba(15, 23, 42, 0.36);
}

.almaty-map-wrapper.is-dark-theme .ok-op-pin.is-selected .op-pin-core {
  box-shadow: 0 0 0 3px #F2F5F1, 0 5px 14px rgba(0, 0, 0, 0.65);
}

.ok-op-tooltip {
  border-radius: 9px !important;
  border: 1px solid #E2E5EC !important;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.16) !important;
  padding: 8px 10px !important;
}
</style>

<style scoped>
.almaty-map-wrapper {
  position: relative;
  isolation: isolate;
  z-index: 0;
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
  background-color: var(--bg-surface-2);
  background-image:
    linear-gradient(to right, rgba(148, 163, 184, 0.1) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(148, 163, 184, 0.1) 1px, transparent 1px);
  background-size: 28px 28px;
}

.op-legend {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.op-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-2);
  white-space: nowrap;
}

.op-legend-dot {
  width: 9px;
  height: 9px;
  border-radius: 3px;
  flex: none;
}

.op-legend-dot.is-collect {
  background: #F2A93B;
}

.op-legend-dot.is-ok {
  background: #4CD137;
}

.op-legend-dot.is-none {
  background: transparent;
  border: 1.5px dashed var(--text-4);
}
</style>
