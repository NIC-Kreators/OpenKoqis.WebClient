<template>
  <div class="route-map-wrapper" :class="[dark ? 'is-dark-theme' : 'is-light-theme']">
    <div
      ref="mapEl"
      class="route-leaflet-canvas"
      :class="{ 'is-dark-theme': dark }"
    />
    <div v-if="stops.length === 0 && emptyText" class="route-map-empty">
      <span>{{ emptyText }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import type { DriverRouteStopDto } from '~/api/types'

const props = withDefaults(
  defineProps<{
    stops: DriverRouteStopDto[]
    activeBinId?: string | null
    dark?: boolean
    emptyText?: string
    defaultCenter?: [number, number]
    defaultZoom?: number
  }>(),
  {
    activeBinId: null,
    dark: false,
    emptyText: '',
    defaultCenter: () => [43.2389, 76.925],
    defaultZoom: 12
  }
)

const emit = defineEmits<{
  (e: 'select', stop: DriverRouteStopDto, index: number): void
}>()

const mapEl = ref<HTMLDivElement | null>(null)

let L: any = null
let mapInstance: any = null
let markersLayer: any = null
let polylineLayer: any = null

const initMap = () => {
  if (!mapEl.value || !L) return
  mapInstance = L.map(mapEl.value, {
    center: props.defaultCenter,
    zoom: props.defaultZoom,
    zoomControl: false,
    attributionControl: false
  })

  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  })
  tiles.on('tileerror', () => {
    // Keep silent when offline
  })
  tiles.addTo(mapInstance)

  markersLayer = L.layerGroup().addTo(mapInstance)
  renderStops()
}

const renderStops = () => {
  if (!mapInstance || !L || !markersLayer) return

  markersLayer.clearLayers()
  if (polylineLayer) {
    mapInstance.removeLayer(polylineLayer)
    polylineLayer = null
  }

  if (props.stops.length === 0) {
    mapInstance.setView(props.defaultCenter, props.defaultZoom)
    return
  }

  const latLngs: Array<[number, number]> = []
  // Group co-located stops (within ~55 m) so numbered pins never stack on top of each other
  const groups: Array<Array<{ stop: DriverRouteStopDto; index: number }>> = []
  props.stops.forEach((stop, index) => {
    latLngs.push([stop.lat, stop.lon])
    const existing = groups.find(g => {
      const refStop = g[0]!.stop
      return Math.abs(refStop.lat - stop.lat) < 0.0005 && Math.abs(refStop.lon - stop.lon) < 0.0005
    })
    if (existing) {
      existing.push({ stop, index })
    } else {
      groups.push([{ stop, index }])
    }
  })

  groups.forEach(group => {
    if (group.length > 1) {
      const avgLat = group.reduce((s, item) => s + item.stop.lat, 0) / group.length
      const avgLon = group.reduce((s, item) => s + item.stop.lon, 0) / group.length
      L.circleMarker([avgLat, avgLon], {
        radius: 3.5,
        color: props.dark ? '#F2F5F1' : '#111827',
        weight: 1.5,
        fillColor: props.dark ? '#131815' : '#FFFFFF',
        fillOpacity: 1,
        interactive: false
      }).addTo(markersLayer)
    }

    group.forEach(({ stop, index }, gIdx) => {
      const coords: [number, number] = [stop.lat, stop.lon]
      const isCur = props.activeBinId === stop.binId || stop.status === 'Cleaning'
      let cls = 'pin-pending'
      let label = String(index + 1)
      if (stop.status === 'Completed') {
        cls = 'pin-done'
        label = '✓'
      } else if (stop.status === 'Issue') {
        cls = 'pin-issue'
      } else if (isCur) {
        cls = 'pin-active'
      } else if (stop.isManualDetour) {
        cls = 'pin-detour'
      }

      let iconAnchor: [number, number] = [14, 14]
      if (group.length === 2) {
        iconAnchor = gIdx === 0 ? [30, 14] : [-2, 14]
      } else if (group.length > 2) {
        const offset = (gIdx - (group.length - 1) / 2) * 32
        iconAnchor = [14 - offset, 14]
      }

      const icon = L.divIcon({
        className: 'ok-route-pin-wrap',
        html: `
          <div class="ok-route-pin ${cls} ${isCur ? 'is-pulse' : ''}">
            <span>${label}</span>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor
      })

      const marker = L.marker(coords, {
        icon,
        zIndexOffset: isCur ? 500 : 100
      })
      marker.bindTooltip(`${index + 1}. ${stop.address}`, { direction: 'top', offset: [0, -10] })
      marker.on('click', () => emit('select', stop, index))
      markersLayer.addLayer(marker)
    })
  })

  if (latLngs.length > 1) {
    polylineLayer = L.polyline(latLngs, {
      color: '#3B82F6',
      weight: 3.2,
      opacity: 0.85,
      dashArray: '6, 5',
      lineJoin: 'round'
    }).addTo(mapInstance)
  }

  if (latLngs.length === 1) {
    mapInstance.setView(latLngs[0]!, 14)
  } else {
    mapInstance.fitBounds(L.latLngBounds(latLngs), { padding: [36, 36], maxZoom: 15 })
  }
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

watch(
  () => [props.stops, props.activeBinId],
  () => {
    renderStops()
  },
  { deep: true }
)
</script>

<style scoped>
.route-map-wrapper {
  position: relative;
  isolation: isolate;
  z-index: 0;
  width: 100%;
  height: 100%;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--border);
  background-color: var(--bg-surface-2);
  background-image:
    linear-gradient(to right, rgba(148, 163, 184, 0.1) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(148, 163, 184, 0.1) 1px, transparent 1px);
  background-size: 28px 28px;
}

.route-leaflet-canvas {
  width: 100%;
  height: 100%;
  z-index: 1;
}

.route-leaflet-canvas.is-dark-theme :deep(.leaflet-tile-pane) {
  filter: invert(96%) hue-rotate(180deg) brightness(88%) contrast(92%) saturate(75%);
}

.route-map-empty {
  position: absolute;
  inset: 0;
  z-index: 5;
  background: rgba(14, 18, 16, 0.58);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 16px;
  font-size: 13px;
  color: #f2f5f1;
}

.is-light-theme .route-map-empty {
  background: rgba(255, 255, 255, 0.78);
  color: var(--text-2);
}

:deep(.ok-route-pin-wrap) {
  background: transparent;
  border: none;
}

:deep(.ok-route-pin) {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2.5px solid #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-sans);
  font-size: 11.5px;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
}

:deep(.ok-route-pin.pin-done) {
  background: #4cd137;
  color: #092106;
}

:deep(.ok-route-pin.pin-active) {
  background: #3b82f6;
  color: #ffffff;
}

:deep(.ok-route-pin.pin-detour),
:deep(.ok-route-pin.pin-issue) {
  background: #f2a93b;
  color: #2d1800;
}

:deep(.ok-route-pin.pin-pending) {
  background: #e04f40;
  color: #ffffff;
}

:deep(.ok-route-pin.is-pulse) {
  box-shadow: 0 0 0 6px rgba(59, 130, 246, 0.28), 0 2px 8px rgba(0, 0, 0, 0.28);
}
</style>
