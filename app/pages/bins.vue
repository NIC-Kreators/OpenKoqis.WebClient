<template>
  <div class="bins-page-root">
    <Transition name="ok-fade" mode="out-in">
      <!-- MILDURA CONTAINERS (Mock Mode) -->
      <div v-if="isMockMode && !mildura.hasLoaded.value" key="m-bins-loading" class="page-loader">
        <AppLoader size="md" />
      </div>

      <div v-else-if="isMockMode" key="m-bins-ready" class="bins-page">
        <div class="page-header">
          <div>
            <h1 class="page-title">{{ t('binsPage.title') }}</h1>
            <p class="page-subtitle">
              {{ t('forecastUi.bins.subtitle', { sites: mildura.siteGroups.value.length, bins: mildura.bins.value.length }) }}
            </p>
          </div>
        </div>

        <div class="toolbar">
          <div class="search-box">
            <Search :size="15" class="search-ico" />
            <input
              v-model="searchQuery"
              type="text"
              class="search-input"
              :placeholder="t('forecastUi.bins.searchPlaceholder')"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="search-clear"
              :aria-label="t('common.close')"
              @click="searchQuery = ''"
            >
              <X :size="14" />
            </button>
          </div>

          <div class="quick-pills">
            <button
              type="button"
              class="q-pill"
              :class="{ active: milduraFilter === 'all' }"
              @click="milduraFilter = 'all'"
            >
              {{ t('forecastUi.bins.filterAll', { count: mildura.siteGroups.value.length }) }}
            </button>
            <button
              type="button"
              class="q-pill"
              :class="{ active: milduraFilter === 'collect' }"
              @click="milduraFilter = 'collect'"
            >
              <span class="q-dot is-amber" />
              <span>{{ t('forecastUi.bins.filterCollect', { count: milduraCollectSitesCount }) }}</span>
            </button>
          </div>
        </div>

        <div v-if="filteredMilduraGroups.length > 0" class="group-list">
          <div
            v-for="group in filteredMilduraGroups"
            :key="group.siteId"
            class="group-card"
            :class="group.collectToday ? 'sev-warn' : 'sev-ok'"
          >
            <div
              class="group-head"
              role="button"
              tabindex="0"
              @click="toggleExpand(group.siteId)"
              @keydown.enter.prevent="toggleExpand(group.siteId)"
            >
              <div class="total-ring-wrap">
                <svg viewBox="0 0 64 64" width="64" height="64">
                  <circle cx="32" cy="32" r="25" fill="none" stroke="var(--border)" stroke-width="5.5" />
                  <circle
                    v-if="group.avgFillPct !== null"
                    cx="32"
                    cy="32"
                    r="25"
                    fill="none"
                    :stroke="fillColor(group.avgFillPct)"
                    stroke-width="5.5"
                    stroke-linecap="round"
                    :stroke-dasharray="GROUP_RING_CIRC"
                    :stroke-dashoffset="GROUP_RING_CIRC * (1 - group.avgFillPct / 100)"
                    transform="rotate(-90 32 32)"
                  />
                </svg>
                <div class="total-ring-inner">
                  <span
                    class="total-ring-pct tabular-nums"
                    :style="{ color: group.avgFillPct !== null ? fillColor(group.avgFillPct) : 'var(--text-3)' }"
                  >
                    {{ group.avgFillPct !== null ? `${group.avgFillPct}%` : '—' }}
                  </span>
                  <span class="total-ring-lbl">{{ t('forecastUi.fields.avgShort') }}</span>
                </div>
              </div>

              <div class="group-info">
                <div class="g-addr">{{ group.siteLabel }}</div>
                <div class="g-sub">
                  <span>Mildura RRC</span>
                  <span>·</span>
                  <span>
                    {{ group.bins.length === 1 ? t('forecastUi.bins.singleBin') : t('forecastUi.bins.multiBins', { count: group.bins.length }) }}
                  </span>
                  <template v-if="group.maxForecast24hPct !== null">
                    <span>·</span>
                    <span>{{ t('forecastUi.bins.peak24h', { pct: group.maxForecast24hPct }) }}</span>
                  </template>
                </div>
              </div>

              <div class="bin-tiles">
                <button
                  v-for="bin in group.bins"
                  :key="bin.binId"
                  type="button"
                  class="bin-tile"
                  :class="{ selected: selectedMilduraBinId === bin.binId }"
                  :data-bin-tile="bin.binId"
                  :title="`${bin.binId} · ${t('forecastUi.fields.currentFill')} ${bin.currentFillPct ?? '—'}%`"
                  @click.stop="openMilduraPopover(bin.binId, $event)"
                >
                  <div
                    v-if="bin.currentFillPct !== null"
                    class="bin-tile-level"
                    :style="{
                      height: `${bin.currentFillPct}%`,
                      background: fillColor(bin.currentFillPct)
                    }"
                  />
                  <div
                    class="bin-tile-bar"
                    :style="{ background: bin.currentFillPct !== null ? fillColor(bin.currentFillPct) : 'var(--border-strong)' }"
                  />
                  <span
                    class="bin-tile-pct tabular-nums"
                    :style="{ color: bin.currentFillPct !== null ? fillColor(bin.currentFillPct) : 'var(--text-3)' }"
                  >
                    {{ bin.currentFillPct !== null ? `${bin.currentFillPct}%` : '—' }}
                  </span>
                  <span class="bin-tile-idx">B{{ bin.binNumber }}</span>
                </button>
              </div>

              <div class="group-right">
                <span class="pill" :class="group.collectToday ? 'amber' : 'green'">
                  {{ group.collectToday ? t('forecastUi.status.collect') : t('forecastUi.status.ok') }}
                </span>
                <ChevronDown
                  :size="16"
                  class="expand-chevron"
                  :class="{ open: expandedSites.has(group.siteId) }"
                />
              </div>
            </div>

            <div v-if="expandedSites.has(group.siteId)" class="group-bins">
              <div
                v-for="bin in group.bins"
                :key="bin.binId"
                class="m-gbin-row"
                :class="{ selected: selectedMilduraBinId === bin.binId }"
                role="button"
                tabindex="0"
                @click="openMilduraPopover(bin.binId, $event)"
                @keydown.enter.prevent="openMilduraPopover(bin.binId, $event)"
              >
                <strong class="gbin-name">{{ bin.binId }}</strong>
                <div class="m-gbin-cell tabular-nums">
                  <span class="m-gbin-lbl">{{ t('forecastUi.fields.currentFill') }}</span>
                  <strong :style="{ color: bin.currentFillPct !== null ? fillColor(bin.currentFillPct) : 'var(--text-3)' }">
                    {{ bin.currentFillPct !== null ? `${bin.currentFillPct}%` : t('forecastUi.fields.noReadingShort') }}
                  </strong>
                </div>
                <div class="m-gbin-cell tabular-nums">
                  <span class="m-gbin-lbl">{{ t('forecastUi.fields.forecast24h') }}</span>
                  <strong :style="{ color: bin.forecast24hPct !== null ? (bin.collectToday ? 'var(--amber)' : fillColor(bin.forecast24hPct)) : 'var(--text-3)' }">
                    {{ bin.forecast24hPct !== null ? `${bin.forecast24hPct}%` : '—' }}
                  </strong>
                </div>
                <div class="m-gbin-cell">
                  <span class="m-gbin-lbl">{{ t('forecastUi.fields.lastEmptied') }}</span>
                  <strong>{{ bin.lastEmptiedLabel }}</strong>
                </div>
                <span class="pill" :class="bin.statusKey === 'collect' ? 'amber' : bin.statusKey === 'ok' ? 'green' : 'muted'">
                  {{ bin.statusLabel }}
                </span>
                <ChevronRight :size="15" class="row-arrow" />
              </div>
            </div>
          </div>
        </div>

        <div v-else class="empty-card">
          <Trash2 :size="26" class="empty-ico" />
          <div class="empty-title">{{ t('forecastUi.bins.emptyTitle') }}</div>
          <p class="empty-desc">{{ t('forecastUi.bins.emptyDesc') }}</p>
        </div>
      </div>

      <!-- LIVE API CONTAINERS (Non-Mock Mode) -->
      <div v-else-if="!hasLoaded" key="bins-loading" class="page-loader">
        <AppLoader size="md" />
      </div>

      <div v-else key="bins-ready" class="bins-page">
        <!-- Page Header -->
        <div class="page-header">
          <div>
            <h1 class="page-title">{{ t('binsPage.title') }}</h1>
            <p class="page-subtitle">
              {{ t('binsPage.subtitle', { sites: allGroups.length, bins: bins.length }) }}
            </p>
          </div>

          <div class="header-actions">
            <button
              type="button"
              class="btn btn-secondary"
              :disabled="isLoading"
              @click="loadBins()"
            >
              <RefreshCw :size="15" :class="{ 'is-spinning': isLoading }" />
              <span>{{ t('binsPage.refresh') }}</span>
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="isAddingBin"
              @click="handleAddBin"
            >
              <Plus :size="15" />
              <span>{{ isAddingBin ? t('binsPage.addingBin') : t('binsPage.addBin') }}</span>
            </button>
          </div>
        </div>

        <!-- Toolbar -->
        <div class="toolbar">
          <div class="search-box">
            <Search :size="15" class="search-ico" />
            <input
              v-model="searchQuery"
              type="text"
              class="search-input"
              :placeholder="t('binsPage.searchPlaceholder')"
              @input="page = 1"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="search-clear"
              :aria-label="t('common.close')"
              @click="searchQuery = ''; page = 1"
            >
              <X :size="14" />
            </button>
          </div>

          <select
            v-model="districtFilter"
            class="select-ctrl"
            :aria-label="t('binsPage.allDistricts')"
            @change="page = 1"
          >
            <option value="all">{{ t('binsPage.allDistricts') }}</option>
            <option v-for="dist in districts" :key="dist" :value="dist">
              {{ dist }}
            </option>
          </select>

          <div class="quick-pills">
            <button
              type="button"
              class="q-pill"
              :class="{ active: quickFilter === 'all' }"
              @click="setQuickFilter('all')"
            >
              {{ t('binsPage.pills.all', { count: allGroups.length }) }}
            </button>
            <button
              type="button"
              class="q-pill"
              :class="{ active: quickFilter === 'route' }"
              @click="setQuickFilter('route')"
            >
              <span class="q-dot is-danger" />
              <span>{{ t('binsPage.pills.route', { count: routeReadyCount }) }}</span>
            </button>
            <button
              type="button"
              class="q-pill"
              :class="{ active: quickFilter === 'sensor' }"
              @click="setQuickFilter('sensor')"
            >
              <span class="q-dot is-amber" />
              <span>{{ t('binsPage.pills.sensor', { count: sensorIssueCount }) }}</span>
            </button>
          </div>
        </div>

        <!-- Grouped Site Cards -->
        <div v-if="pagedGroups.length > 0" class="group-list">
          <div
            v-for="group in pagedGroups"
            :key="group.siteId"
            class="group-card"
            :class="group.severity"
          >
            <div
              class="group-head"
              role="button"
              tabindex="0"
              @click="toggleExpand(group.siteId)"
              @keydown.enter.prevent="toggleExpand(group.siteId)"
            >
              <!-- Total Group Fullness Ring -->
              <div class="total-ring-wrap">
                <svg viewBox="0 0 64 64" width="64" height="64">
                  <circle
                    cx="32"
                    cy="32"
                    r="25"
                    fill="none"
                    stroke="var(--border)"
                    stroke-width="5.5"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="25"
                    fill="none"
                    :stroke="fillColor(group.totalFill)"
                    stroke-width="5.5"
                    stroke-linecap="round"
                    :stroke-dasharray="GROUP_RING_CIRC"
                    :stroke-dashoffset="GROUP_RING_CIRC * (1 - group.totalFill / 100)"
                    transform="rotate(-90 32 32)"
                  />
                </svg>
                <div class="total-ring-inner">
                  <span
                    class="total-ring-pct tabular-nums"
                    :style="{ color: fillColor(group.totalFill) }"
                  >
                    {{ group.totalFill }}%
                  </span>
                  <span class="total-ring-lbl">{{ t('binsPage.totalLabel') }}</span>
                </div>
              </div>

              <!-- Address & Site Meta -->
              <div class="group-info">
                <div class="g-addr">{{ group.address }}</div>
                <div class="g-sub">
                  <span>{{ group.district }}</span>
                  <span>·</span>
                  <span>
                    {{
                      group.bins.length === 1
                        ? t('binsPage.singleBin')
                        : t('binsPage.groupBins', { count: group.bins.length })
                    }}
                  </span>
                </div>
              </div>

              <!-- Individual Bin Mini Tiles -->
              <div class="bin-tiles">
                <button
                  v-for="bin in group.bins"
                  :key="bin.id"
                  type="button"
                  class="bin-tile"
                  :class="{ selected: selectedBinId === bin.id }"
                  :data-bin-tile="bin.id"
                  :title="`${t('binsPage.binFull', { num: bin.binNumber ?? 1 })} · ${Math.round(bin.fillLevelPct)}% · ${bin.sensor.barcode ?? ''}`"
                  @click.stop="openPopover(bin.id, $event)"
                >
                  <div
                    class="bin-tile-level"
                    :style="{
                      height: `${bin.fillLevelPct}%`,
                      background: fillColor(bin.fillLevelPct)
                    }"
                  />
                  <div
                    class="bin-tile-bar"
                    :style="{ background: fillColor(bin.fillLevelPct) }"
                  />
                  <span
                    v-if="hasSensorWarning(bin)"
                    class="bin-tile-flag"
                    :style="{ background: bin.sensor.isOnline === false ? 'var(--danger)' : 'var(--amber)' }"
                  />
                  <span
                    class="bin-tile-pct tabular-nums"
                    :style="{ color: fillColor(bin.fillLevelPct) }"
                  >
                    {{ Math.round(bin.fillLevelPct) }}%
                  </span>
                  <span class="bin-tile-idx">
                    {{ t('binsPage.binShort', { num: bin.binNumber ?? 1 }) }}
                  </span>
                </button>
              </div>

              <!-- Group Status & Expand Chevron -->
              <div class="group-right">
                <span
                  v-if="group.hasSmokeAlarm"
                  class="pill danger is-pulsing"
                >
                  <Flame :size="12" />
                  <span>{{ t('sensorTelemetry.smokeBadgeShort') }}</span>
                </span>
                <span class="pill" :class="group.statusPill.cls">
                  {{ group.statusPill.label }}
                </span>
                <ChevronDown
                  :size="16"
                  class="expand-chevron"
                  :class="{ open: expandedSites.has(group.siteId) }"
                />
              </div>
            </div>

            <!-- Expanded Bin Rows -->
            <div v-if="expandedSites.has(group.siteId)" class="group-bins">
              <div
                v-for="bin in group.bins"
                :key="bin.id"
                class="gbin-row"
                :class="{ selected: selectedBinId === bin.id }"
                role="button"
                tabindex="0"
                @click="openPopover(bin.id, $event)"
                @keydown.enter.prevent="openPopover(bin.id, $event)"
              >
                <strong class="gbin-name">
                  {{ t('binsPage.binFull', { num: bin.binNumber ?? 1 }) }}
                </strong>

                <div class="gbin-bar-wrap">
                  <div class="bar-track">
                    <div
                      class="bar-fill"
                      :style="{
                        width: `${bin.fillLevelPct}%`,
                        background: fillColor(bin.fillLevelPct)
                      }"
                    />
                  </div>
                  <strong
                    class="gbin-pct tabular-nums"
                    :style="{ color: fillColor(bin.fillLevelPct) }"
                  >
                    {{ Math.round(bin.fillLevelPct) }}%
                  </strong>
                </div>

                <div class="gbin-badges">
                  <span class="pill" :class="binStatusMeta(bin.status).cls">
                    {{ binStatusMeta(bin.status).label }}
                  </span>
                  <span
                    v-if="bin.lastTelemetry.smokeState === 'alarm' || bin.isSmokeDetected"
                    class="pill danger is-pulsing"
                  >
                    <Flame :size="11" />
                    <span>{{ t('sensorTelemetry.smokeBadgeShort') }}</span>
                  </span>
                  <span
                    v-else-if="bin.lastTelemetry.smokeState === 'warn'"
                    class="pill amber"
                  >
                    {{ t('sensorTelemetry.smokeState.warn') }}
                  </span>
                  <span
                    v-else-if="bin.lastTelemetry.smokeState === 'warmup'"
                    class="pill muted"
                  >
                    {{ t('sensorTelemetry.smokeState.warmup') }}
                  </span>
                </div>

                <div>
                  <span class="barcode-chip" :title="t('binsPage.barcodeTitle')">
                    <span class="dev-dot" :style="{ background: sensorDotColor(bin) }" />
                    <Barcode :size="13" />
                    <span>{{ bin.sensor.barcode || '—' }}</span>
                  </span>
                </div>

                <ChevronRight :size="15" class="row-arrow" />
              </div>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="empty-card">
          <Trash2 :size="26" class="empty-ico" />
          <div class="empty-title">{{ t('binsPage.emptyTitle') }}</div>
          <p class="empty-desc">{{ t('binsPage.emptyDesc') }}</p>
          <button
            v-if="bins.length === 0"
            type="button"
            class="btn btn-primary empty-cta"
            :disabled="isAddingBin"
            @click="handleAddBin"
          >
            <Plus :size="15" />
            <span>{{ isAddingBin ? t('binsPage.addingBin') : t('binsPage.addBin') }}</span>
          </button>
        </div>

        <!-- Pagination -->
        <div v-if="filteredGroups.length > 0" class="pagination-bar">
          <div class="tabular-nums">
            {{ t('binsPage.pagination.shown', { from: shownFrom, to: shownTo, total: filteredGroups.length }) }}
          </div>
          <div class="pg-controls">
            <select
              v-model.number="pageSize"
              class="select-ctrl select-sm"
              @change="page = 1"
            >
              <option :value="4">{{ t('binsPage.pagination.perPage', { count: 4 }) }}</option>
              <option :value="6">{{ t('binsPage.pagination.perPage', { count: 6 }) }}</option>
              <option :value="10">{{ t('binsPage.pagination.perPage', { count: 10 }) }}</option>
            </select>
            <button
              type="button"
              class="pg-btn"
              :disabled="page <= 1"
              @click="page--"
            >
              <ChevronLeft :size="15" />
            </button>
            <button
              v-for="p in totalPages"
              :key="p"
              type="button"
              class="pg-btn tabular-nums"
              :class="{ active: p === page }"
              @click="page = p"
            >
              {{ p }}
            </button>
            <button
              type="button"
              class="pg-btn"
              :disabled="page >= totalPages"
              @click="page++"
            >
              <ChevronRight :size="15" />
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Anchored Popover from Bin Button -->
    <div
      v-if="(isMockMode && selectedMilduraBin) || (selectedBin && selectedGroup)"
      class="popover-clickaway"
      @click="closePopover"
    />

    <!-- Mildura Bin Detail Popover (Mock Mode) -->
    <Transition name="bin-pop">
      <aside
        v-if="isMockMode && selectedMilduraBin"
        :key="`mpop-${selectedMilduraBin.binId}`"
        class="bin-popover"
        :class="popoverLayout.placement === 'top' ? 'is-top' : 'is-bottom'"
        :style="popoverStyle"
        role="dialog"
        aria-modal="false"
      >
        <span
          v-if="popoverLayout.showArrow"
          class="pop-arrow"
          :style="{ left: `${popoverLayout.arrowLeft}px` }"
          aria-hidden="true"
        />

        <div class="pop-head">
          <div class="pop-head-title-wrap">
            <h3 class="drawer-title">
              {{ selectedMilduraBin.binId }} · {{ selectedMilduraBin.siteLabel }}
            </h3>
            <p class="drawer-sub">
              {{ t('forecastUi.bins.depthMeta', { mm: Math.round(selectedMilduraBin.estimatedDepthMm) }) }}
            </p>
          </div>
          <button
            type="button"
            class="icon-close-btn"
            :aria-label="t('common.close')"
            @click="closePopover"
          >
            <X :size="17" />
          </button>
        </div>

        <div class="pop-body">
          <div v-if="selectedMilduraBin.hasReading" class="m-pop-stats">
            <div class="m-pop-stat">
              <span class="m-pop-lbl">{{ t('forecastUi.fields.currentFill') }}</span>
              <span class="m-pop-val tabular-nums">{{ selectedMilduraBin.currentFillPct }}%</span>
            </div>
            <div class="m-pop-stat">
              <span class="m-pop-lbl">{{ t('forecastUi.fields.forecast24h') }}</span>
              <span class="m-pop-val tabular-nums">{{ selectedMilduraBin.forecast24hPct }}%</span>
            </div>
            <div class="m-pop-stat">
              <span class="m-pop-lbl">{{ t('forecastUi.fields.lastEmptied') }}</span>
              <span class="m-pop-val is-sm">{{ selectedMilduraBin.lastEmptiedLabel }}</span>
            </div>
            <div class="m-pop-stat is-center">
              <span class="pill" :class="selectedMilduraBin.collectToday ? 'amber' : 'green'">
                {{ selectedMilduraBin.statusLabel }}
              </span>
            </div>
          </div>
          <div v-else class="m-pop-empty">
            {{ t('forecastUi.bins.noRecentForBin', { bin: selectedMilduraBin.binId }) }}
          </div>

          <BinForecastChart
            v-if="selectedMilduraHistory"
            :data="selectedMilduraHistory"
          />

          <div v-if="selectedMilduraHistory && selectedMilduraHistory.recentRows.length > 0">
            <div class="sec-lbl">{{ t('forecastUi.bins.historyTableTitle') }}</div>
            <table class="m-hist-table">
              <thead>
                <tr>
                  <th>{{ t('forecastUi.fields.time') }}</th>
                  <th class="is-num">{{ t('forecastUi.fields.fill') }}</th>
                  <th>{{ t('forecastUi.fields.lastEmptied') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(row, idx) in selectedMilduraHistory.recentRows"
                  :key="`hrow-${idx}`"
                  :class="{ 'is-forecast-row': row.isForecast }"
                >
                  <td>
                    <span class="m-h-main">{{ row.label }}</span>
                    <span v-if="row.isForecast" class="pill m-h-pill" :class="row.statusKey === 'collect' ? 'amber' : 'green'">
                      {{ row.statusLabel }}
                    </span>
                  </td>
                  <td class="is-num tabular-nums"><strong>{{ row.fillPct }}%</strong></td>
                  <td>{{ row.lastEmptied }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </aside>
    </Transition>

    <Transition name="bin-pop">
      <aside
        v-if="!isMockMode && selectedBin && selectedGroup"
        :key="`pop-${selectedBin.id}`"
        class="bin-popover"
        :class="popoverLayout.placement === 'top' ? 'is-top' : 'is-bottom'"
        :style="popoverStyle"
        role="dialog"
        aria-modal="false"
      >
        <span
          v-if="popoverLayout.showArrow"
          class="pop-arrow"
          :style="{ left: `${popoverLayout.arrowLeft}px` }"
          aria-hidden="true"
        />

        <div class="pop-head">
          <div class="pop-head-title-wrap">
            <h3 class="drawer-title">
              {{ selectedGroup.address }} · {{ t('binsPage.binFull', { num: selectedBin.binNumber ?? 1 }) }}
            </h3>
            <p class="drawer-sub">
              {{ selectedGroup.district }}
              <template v-if="selectedGroup.bins.length > 1">
                · {{ t('binsPage.drawer.groupTotal', { pct: selectedGroup.totalFill }) }}
              </template>
            </p>
          </div>
          <button
            type="button"
            class="icon-close-btn"
            :aria-label="t('common.close')"
            @click="closePopover"
          >
            <X :size="17" />
          </button>
        </div>

        <div class="pop-body">
          <!-- Hero Gauge -->
          <div class="hero-gauge is-compact">
            <div class="ring-wrap is-sm">
              <svg viewBox="0 0 64 64" width="60" height="60">
                <circle
                  cx="32"
                  cy="32"
                  r="25"
                  fill="none"
                  stroke="var(--border)"
                  stroke-width="6"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="25"
                  fill="none"
                  :stroke="fillColor(selectedBin.fillLevelPct)"
                  stroke-width="6"
                  stroke-linecap="round"
                  :stroke-dasharray="GROUP_RING_CIRC"
                  :stroke-dashoffset="GROUP_RING_CIRC * (1 - selectedBin.fillLevelPct / 100)"
                  transform="rotate(-90 32 32)"
                />
              </svg>
              <div
                class="ring-txt is-sm tabular-nums"
                :style="{ color: fillColor(selectedBin.fillLevelPct) }"
              >
                {{ Math.round(selectedBin.fillLevelPct) }}%
              </div>
            </div>
            <div class="hero-meta">
              <div>
                <span class="pill" :class="binStatusMeta(selectedBin.status).cls">
                  {{ binStatusMeta(selectedBin.status).label }}
                </span>
              </div>
              <div class="hero-desc">
                {{
                  t('binsPage.drawer.volumeAndRoute', {
                    vol: selectedBin.volumeM3,
                    hint: selectedGroup.totalFill >= 85
                      ? t('binsPage.drawer.includedInRoute')
                      : t('binsPage.drawer.spaceAvailable')
                  })
                }}
              </div>
            </div>
          </div>

          <!-- Microcontroller Sensor Readings -->
          <div>
            <div class="sec-lbl">{{ t('sensorTelemetry.sectionTitle') }}</div>
            <BinSensorTelemetryCard
              :telemetry="selectedBin.lastTelemetry"
              compact
            />
          </div>

          <!-- 1:1 Sensor Card -->
          <div>
            <div class="sec-lbl">{{ t('binsPage.drawer.sensorSection') }}</div>
            <div class="link-1to1">
              <div class="sensor-info">
                <span
                  class="dev-dot is-lg"
                  :style="{ background: sensorDotColor(selectedBin) }"
                />
                <div>
                  <div class="sensor-barcode">
                    <Barcode :size="14" />
                    <span>{{ selectedBin.sensor.barcode || '—' }}</span>
                  </div>
                  <div class="sensor-sub">
                    {{
                      selectedBin.sensor.isOnline === false
                        ? t('binsPage.drawer.sensorOffline')
                        : t('binsPage.drawer.sensorOnline', { pct: selectedBin.sensor.batteryPct ?? 85 })
                    }}
                  </div>
                </div>
              </div>
              <NuxtLink
                :to="{ path: '/devices', query: selectedBin.sensor.barcode ? { search: selectedBin.sensor.barcode } : undefined }"
                class="btn btn-secondary btn-xs"
              >
                <span>{{ t('binsPage.drawer.openDevice') }}</span>
                <ArrowRight :size="13" />
              </NuxtLink>
            </div>
          </div>

          <!-- 24h Sparkline -->
          <div>
            <div class="sec-lbl">{{ t('binsPage.drawer.historySection') }}</div>
            <div class="spark-box">
              <svg viewBox="0 0 340 62" width="100%" height="58">
                <line
                  x1="0"
                  y1="15"
                  x2="340"
                  y2="15"
                  stroke="var(--danger)"
                  stroke-dasharray="4 4"
                  opacity="0.45"
                />
                <polyline
                  v-if="sparklinePoints"
                  fill="none"
                  :stroke="fillColor(selectedBin.fillLevelPct)"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  :points="sparklinePoints"
                />
              </svg>
            </div>
          </div>

          <!-- Status Controls -->
          <div>
            <div class="sec-lbl">{{ t('binsPage.drawer.statusSection') }}</div>
            <div v-if="selectedBin.status === 'Cleaning'" class="cleaning-notice">
              <p class="cleaning-notice-text">{{ t('binsPage.drawer.cleaningNotice') }}</p>
              <NuxtLink to="/driver-mode" class="btn btn-secondary btn-xs">
                <span>{{ t('binsPage.drawer.openDriverMode') }}</span>
                <ArrowRight :size="13" />
              </NuxtLink>
            </div>
            <div v-else class="status-btns">
              <button
                v-for="st in editableStatuses"
                :key="st"
                type="button"
                class="status-choice"
                :class="{ active: selectedBin.status === st }"
                :disabled="!canEditBins || isUpdatingStatus"
                @click="changeBinStatus(selectedBin.id, st)"
              >
                {{ t(`binsPage.binStatus.${st}`) }}
              </button>
            </div>
          </div>

          <div class="pop-danger-zone">
            <button
              type="button"
              class="btn btn-danger-ghost btn-xs"
              @click="openDeleteModal(selectedBin)"
            >
              <Trash2 :size="13" />
              <span>{{ t('binsPage.drawer.deleteBin') }}</span>
            </button>
          </div>
        </div>
      </aside>
    </Transition>

    <UsersConfirmActionModal
      :open="Boolean(binPendingDelete)"
      :dark="isDark"
      tone="danger"
      :title="t('binsPage.drawer.deleteTitle')"
      :description="t('binsPage.drawer.deleteDesc', { name: binPendingDelete?.name || binPendingDelete?.address || '' })"
      :confirm-label="t('binsPage.drawer.deleteConfirm')"
      :loading-label="t('binsPage.drawer.deleting')"
      :loading="isDeletingBin"
      :error="deleteError"
      @close="closeDeleteModal"
      @confirm="confirmDeleteBin"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowRight,
  Barcode,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X
} from 'lucide-vue-next'
import type { BinDto, BinStatus, BinTelemetryDto } from '~/api/types'
import { useApi } from '~/composables/useApi'
import { useAuth } from '~/composables/useAuth'
import { isMilduraMockMode, useMilduraData } from '~/composables/useMilduraData'
import { useTheme } from '~/composables/useTheme'
import { useToast } from '~/composables/useToast'

definePageMeta({
  breadcrumbKeys: ['nav.sections.operations', 'nav.items.bins']
})

interface SiteGroup {
  siteId: string
  address: string
  district: string
  bins: BinDto[]
  totalFill: number
  hasSmokeAlarm: boolean
  severity: 'sev-danger' | 'sev-warn' | 'sev-ok'
  statusPill: { label: string; cls: string }
}

const GROUP_RING_CIRC = 2 * Math.PI * 25
const editableStatuses: BinStatus[] = ['Working', 'Maintenance', 'Inactive']

const { t } = useI18n()
const route = useRoute()
const api = useApi()
const { hasAccess } = useAuth()
const { isDark } = useTheme()
const toast = useToast()
const isMockMode = isMilduraMockMode()
const mildura = useMilduraData()
const milduraFilter = ref<'all' | 'collect'>('all')
const selectedMilduraBinId = ref<string | null>(null)

const milduraCollectSitesCount = computed(
  () => mildura.siteGroups.value.filter(g => g.collectToday).length
)

const filteredMilduraGroups = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return mildura.siteGroups.value.filter(g => {
    if (milduraFilter.value === 'collect' && !g.collectToday) return false
    if (q) {
      const hitSite = g.siteLabel.toLowerCase().includes(q)
      const hitBin = g.bins.some(b => b.binId.toLowerCase().includes(q))
      if (!hitSite && !hitBin) return false
    }
    return true
  })
})

const selectedMilduraBin = computed(() => {
  if (!selectedMilduraBinId.value) return null
  return mildura.bins.value.find(b => b.binId === selectedMilduraBinId.value) ?? null
})

const selectedMilduraHistory = computed(() => {
  if (!selectedMilduraBinId.value) return null
  return mildura.getBinHistoryForecast(selectedMilduraBinId.value)
})

const openMilduraPopover = async (binId: string, event?: Event) => {
  if (selectedMilduraBinId.value === binId) {
    closePopover()
    return
  }
  const trigger = (event?.currentTarget as HTMLElement | null) ?? null
  if (trigger) {
    anchorEl.value = trigger
  } else if (import.meta.client) {
    await nextTick()
    anchorEl.value = document.querySelector<HTMLElement>(`[data-bin-tile="${binId}"]`)
  }
  selectedMilduraBinId.value = binId
  updatePopoverPosition()
}

const bins = ref<BinDto[]>([])
const hasLoaded = ref(false)
const isLoading = ref(false)
const isAddingBin = ref(false)
const isUpdatingStatus = ref(false)
const binPendingDelete = ref<BinDto | null>(null)
const isDeletingBin = ref(false)
const deleteError = ref<string | null>(null)
let pollTimer: ReturnType<typeof setInterval> | null = null

const searchQuery = ref('')
const districtFilter = ref('all')
const quickFilter = ref<'all' | 'route' | 'sensor'>('all')
const page = ref(1)
const pageSize = ref(4)
const expandedSites = ref<Set<string>>(new Set())
const selectedBinId = ref<string | null>(null)
const telemetryHistory = ref<BinTelemetryDto[]>([])

const anchorEl = ref<HTMLElement | null>(null)
const popoverLayout = ref<{
  placement: 'bottom' | 'top'
  left: number
  top: number | null
  bottom: number | null
  width: number
  maxHeight: number
  arrowLeft: number
  showArrow: boolean
}>({
  placement: 'bottom',
  left: 16,
  top: 80,
  bottom: null,
  width: 440,
  maxHeight: 520,
  arrowLeft: 220,
  showArrow: false
})

const popoverStyle = computed(() => {
  const l = popoverLayout.value
  const originY = l.placement === 'bottom' ? 'top' : 'bottom'
  return {
    left: `${l.left}px`,
    top: l.top !== null ? `${l.top}px` : undefined,
    bottom: l.bottom !== null ? `${l.bottom}px` : undefined,
    width: `${l.width}px`,
    maxHeight: `${l.maxHeight}px`,
    transformOrigin: `${l.arrowLeft}px ${originY}`
  }
})

const canEditBins = computed(() => hasAccess('bins', 'edit'))

const fillColor = (pct: number) => {
  if (pct >= 85) return 'var(--danger)'
  if (pct >= 65) return 'var(--amber)'
  return 'var(--green)'
}

const hasSensorWarning = (bin: BinDto) =>
  bin.sensor.isOnline === false || (bin.sensor.batteryPct ?? 100) <= 25

const sensorDotColor = (bin: BinDto) => {
  if (bin.sensor.isOnline === false) return 'var(--danger)'
  if ((bin.sensor.batteryPct ?? 100) <= 25) return 'var(--amber)'
  return 'var(--green)'
}

const binStatusMeta = (status: BinStatus) => {
  const clsMap: Record<BinStatus, string> = {
    Working: 'green',
    Cleaning: 'blue',
    Maintenance: 'amber',
    Inactive: 'muted'
  }
  return {
    label: t(`binsPage.binStatus.${status}`),
    cls: clsMap[status]
  }
}

const allGroups = computed<SiteGroup[]>(() => {
  const map = new Map<string, BinDto[]>()
  for (const bin of bins.value) {
    const key = bin.siteId ?? bin.address
    const list = map.get(key) ?? []
    list.push(bin)
    map.set(key, list)
  }

  return Array.from(map.entries()).map(([siteId, list]) => {
    const sorted = [...list].sort((a, b) => (a.binNumber ?? 1) - (b.binNumber ?? 1))
    const active = sorted.filter(b => b.status !== 'Inactive')
    const totalFill = active.length
      ? Math.round(active.reduce((s, b) => s + b.fillLevelPct, 0) / active.length)
      : 0

    let severity: SiteGroup['severity'] = 'sev-ok'
    if (sorted.some(b => b.isSmokeDetected) || totalFill >= 85) {
      severity = 'sev-danger'
    } else if (
      totalFill >= 65 ||
      sorted.some(b => b.status === 'Maintenance' || b.sensor.isOnline === false)
    ) {
      severity = 'sev-warn'
    }

    let statusPill = { label: t('binsPage.groupStatus.ok'), cls: 'green' }
    if (sorted.some(b => b.status === 'Cleaning')) {
      statusPill = { label: t('binsPage.groupStatus.cleaning'), cls: 'blue' }
    } else if (totalFill >= 85) {
      statusPill = { label: t('binsPage.groupStatus.route'), cls: 'danger' }
    } else if (sorted.some(b => b.status === 'Maintenance')) {
      statusPill = { label: t('binsPage.groupStatus.maintenance'), cls: 'amber' }
    } else if (totalFill >= 65) {
      statusPill = { label: t('binsPage.groupStatus.filling'), cls: 'amber' }
    }

    const first = sorted[0]!
    const hasSmokeAlarm = sorted.some(
      b => b.isSmokeDetected || b.lastTelemetry.smokeState === 'alarm'
    )
    return {
      siteId,
      address: first.address,
      district: first.district,
      bins: sorted,
      totalFill,
      hasSmokeAlarm,
      severity,
      statusPill
    }
  })
})

const districts = computed(() =>
  Array.from(new Set(allGroups.value.map(g => g.district))).sort()
)

const routeReadyCount = computed(
  () => allGroups.value.filter(g => g.totalFill >= 85).length
)

const sensorIssueCount = computed(
  () => allGroups.value.filter(g => g.bins.some(hasSensorWarning)).length
)

const filteredGroups = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return allGroups.value.filter(g => {
    if (q) {
      const hitAddr =
        g.address.toLowerCase().includes(q) || g.district.toLowerCase().includes(q)
      const hitBc = g.bins.some(b => (b.sensor.barcode ?? '').toLowerCase().includes(q))
      if (!hitAddr && !hitBc) return false
    }
    if (districtFilter.value !== 'all' && g.district !== districtFilter.value) {
      return false
    }
    if (quickFilter.value === 'route' && g.totalFill < 85) return false
    if (quickFilter.value === 'sensor' && !g.bins.some(hasSensorWarning)) return false
    return true
  })
})

const totalPages = computed(() =>
  Math.max(1, Math.ceil(filteredGroups.value.length / pageSize.value))
)

const pagedGroups = computed(() => {
  const safePage = Math.min(page.value, totalPages.value)
  const start = (safePage - 1) * pageSize.value
  return filteredGroups.value.slice(start, start + pageSize.value)
})

const shownFrom = computed(() => {
  if (filteredGroups.value.length === 0) return 0
  return (Math.min(page.value, totalPages.value) - 1) * pageSize.value + 1
})

const shownTo = computed(() =>
  Math.min(filteredGroups.value.length, Math.min(page.value, totalPages.value) * pageSize.value)
)

const selectedBin = computed(() =>
  selectedBinId.value ? bins.value.find(b => b.id === selectedBinId.value) ?? null : null
)

const selectedGroup = computed(() => {
  if (!selectedBin.value) return null
  const key = selectedBin.value.siteId ?? selectedBin.value.address
  return allGroups.value.find(g => g.siteId === key) ?? null
})

const sparklinePoints = computed(() => {
  const ordered = [...telemetryHistory.value].reverse()
  if (ordered.length < 2) {
    const val = selectedBin.value?.fillLevelPct ?? 0
    return `0,${56 - (val / 100) * 48} 340,${56 - (val / 100) * 48}`
  }
  return ordered
    .map((pt, i) => {
      const x = (i / (ordered.length - 1)) * 340
      const y = 56 - (pt.fillLevelPct / 100) * 48
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
})

const setQuickFilter = (mode: 'all' | 'route' | 'sensor') => {
  quickFilter.value = mode
  page.value = 1
}

const toggleExpand = (siteId: string) => {
  const next = new Set(expandedSites.value)
  if (next.has(siteId)) next.delete(siteId)
  else next.add(siteId)
  expandedSites.value = next
}

const updatePopoverPosition = () => {
  if (!import.meta.client) return
  const vw = window.innerWidth
  const vh = window.innerHeight
  const width = Math.min(440, vw - 24)
  const gap = 10

  const el = anchorEl.value
  if (!el || !el.isConnected) {
    popoverLayout.value = {
      placement: 'bottom',
      left: Math.max(12, Math.round((vw - width) / 2)),
      top: Math.max(24, Math.round(vh * 0.14)),
      bottom: null,
      width,
      maxHeight: Math.max(260, vh - 80),
      arrowLeft: Math.round(width / 2),
      showArrow: false
    }
    return
  }

  const rect = el.getBoundingClientRect()
  // If scrolled completely off screen, close cleanly
  if (rect.bottom < 0 || rect.top > vh) {
    closePopover()
    return
  }

  const spaceBelow = vh - rect.bottom - gap - 14
  const spaceAbove = rect.top - gap - 14
  const placement: 'bottom' | 'top' =
    spaceBelow >= 360 || spaceBelow >= spaceAbove ? 'bottom' : 'top'

  const centerX = rect.left + rect.width / 2
  const left = Math.max(12, Math.min(vw - width - 12, Math.round(centerX - width / 2)))
  const arrowLeft = Math.max(22, Math.min(width - 22, Math.round(centerX - left)))

  if (placement === 'bottom') {
    const top = Math.round(rect.bottom + gap)
    popoverLayout.value = {
      placement: 'bottom',
      left,
      top,
      bottom: null,
      width,
      maxHeight: Math.max(240, Math.min(580, vh - top - 14)),
      arrowLeft,
      showArrow: true
    }
  } else {
    const bottom = Math.round(vh - rect.top + gap)
    popoverLayout.value = {
      placement: 'top',
      left,
      top: null,
      bottom,
      width,
      maxHeight: Math.max(240, Math.min(580, rect.top - gap - 14)),
      arrowLeft,
      showArrow: true
    }
  }
}

const openPopover = async (binId: string, event?: Event) => {
  // Toggle closed when clicking the same bin button again
  if (selectedBinId.value === binId) {
    closePopover()
    return
  }

  const trigger = (event?.currentTarget as HTMLElement | null) ?? null
  if (trigger) {
    anchorEl.value = trigger
  } else if (import.meta.client) {
    await nextTick()
    anchorEl.value = document.querySelector<HTMLElement>(`[data-bin-tile="${binId}"]`)
  }

  selectedBinId.value = binId
  updatePopoverPosition()

  try {
    telemetryHistory.value = await api.bins.getTelemetryHistory(binId)
  } catch {
    telemetryHistory.value = []
  }
}

const closePopover = () => {
  selectedBinId.value = null
  selectedMilduraBinId.value = null
  anchorEl.value = null
}

const handleViewportChange = () => {
  if (selectedBinId.value || selectedMilduraBinId.value) {
    updatePopoverPosition()
  }
}

const changeBinStatus = async (binId: string, status: BinStatus) => {
  if (!canEditBins.value || isUpdatingStatus.value) return
  isUpdatingStatus.value = true
  try {
    await api.bins.updateStatus(binId, status)
    await loadBins()
    toast.push({
      tone: 'green',
      title: t('binsPage.drawer.statusUpdated', { status: t(`binsPage.binStatus.${status}`) }),
      autoHideMs: 3200
    })
  } catch {
    toast.push({
      tone: 'danger',
      title: t('binsPage.drawer.statusFailed'),
      autoHideMs: 3500
    })
  } finally {
    isUpdatingStatus.value = false
  }
}

const loadBins = async (options?: { silent?: boolean }) => {
  if (!options?.silent) {
    isLoading.value = true
  }
  try {
    bins.value = await api.bins.getAll()
    if (!hasLoaded.value && allGroups.value.length > 0) {
      expandedSites.value = new Set([allGroups.value[0]!.siteId])
    }
    if (selectedBinId.value) {
      if (bins.value.some(b => b.id === selectedBinId.value)) {
        try {
          telemetryHistory.value = await api.bins.getTelemetryHistory(selectedBinId.value)
        } catch {
          // Keep last telemetry snapshot during background refresh
        }
      } else {
        closePopover()
      }
    }
  } catch {
    if (!options?.silent) {
      toast.push({
        tone: 'danger',
        title: t('binsPage.loadFailed'),
        autoHideMs: 3500
      })
    }
  } finally {
    if (!options?.silent) {
      isLoading.value = false
    }
    hasLoaded.value = true
  }
}

const handleAddBin = async () => {
  if (isAddingBin.value) return
  isAddingBin.value = true
  try {
    const created = await api.demo.createIituBin()
    await loadBins({ silent: true })
    const siteKey = created.address || created.id
    const next = new Set(expandedSites.value)
    next.add(siteKey)
    expandedSites.value = next
    toast.push({
      tone: 'green',
      title: t('binsPage.binAdded', { name: created.name || created.address }),
      autoHideMs: 3500
    })
  } catch {
    toast.push({
      tone: 'danger',
      title: t('binsPage.binAddFailed'),
      autoHideMs: 3500
    })
  } finally {
    isAddingBin.value = false
  }
}

const openDeleteModal = (bin: BinDto) => {
  deleteError.value = null
  binPendingDelete.value = bin
}

const closeDeleteModal = () => {
  if (isDeletingBin.value) return
  binPendingDelete.value = null
  deleteError.value = null
}

const confirmDeleteBin = async () => {
  const target = binPendingDelete.value
  if (!target || isDeletingBin.value) return
  isDeletingBin.value = true
  deleteError.value = null
  try {
    await api.demo.deleteBin(target.id)
    binPendingDelete.value = null
    if (selectedBinId.value === target.id) {
      closePopover()
    }
    await loadBins({ silent: true })
    toast.push({
      tone: 'green',
      title: t('binsPage.drawer.binDeleted'),
      autoHideMs: 3200
    })
  } catch (err: unknown) {
    deleteError.value = err instanceof Error ? err.message : t('binsPage.drawer.deleteFailed')
  } finally {
    isDeletingBin.value = false
  }
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && (selectedBinId.value || selectedMilduraBinId.value)) {
    closePopover()
  }
}

onMounted(async () => {
  if (import.meta.client) {
    document.addEventListener('keydown', handleKeydown)
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)
  }
  if (isMockMode) {
    await mildura.loadMilduraData()
    if (mildura.siteGroups.value.length > 0) {
      expandedSites.value = new Set(mildura.siteGroups.value.map(g => g.siteId))
    }
    if (typeof route.query.binId === 'string' && route.query.binId) {
      void openMilduraPopover(route.query.binId)
    }
    return
  }
  await loadBins()
  if (typeof route.query.binId === 'string' && route.query.binId) {
    void openPopover(route.query.binId)
  }
  if (import.meta.client) {
    pollTimer = setInterval(() => {
      void loadBins({ silent: true })
    }, 5000)
  }
})

onUnmounted(() => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  if (import.meta.client) {
    document.removeEventListener('keydown', handleKeydown)
    window.removeEventListener('resize', handleViewportChange)
    window.removeEventListener('scroll', handleViewportChange, true)
  }
})
</script>

<style scoped>
.bins-page-root {
  width: 100%;
}

.page-loader {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 140px);
}

.bins-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.page-title {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-1);
}

.page-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--text-3);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 36px;
  padding: 0 14px;
  border-radius: 9px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
  text-decoration: none;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  white-space: nowrap;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: var(--bg-surface);
  color: var(--text-2);
  border-color: var(--border-strong);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-1);
}

.btn-primary {
  background: var(--green);
  color: #fff;
  border-color: var(--green);
}

.btn-primary:hover:not(:disabled) {
  filter: brightness(1.06);
}

.btn-danger-ghost {
  background: transparent;
  color: var(--danger);
  border-color: var(--border);
}

.btn-danger-ghost:hover:not(:disabled) {
  background: var(--badge-danger-bg);
  border-color: var(--danger);
}

.empty-cta {
  margin-top: 12px;
}

.pop-danger-zone {
  padding-top: 6px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
}

.btn-xs {
  height: 30px;
  padding: 0 10px;
  font-size: 12px;
}

.is-spinning {
  animation: okSpin 0.9s linear infinite;
}

/* Toolbar */
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.search-box {
  flex: 1;
  min-width: 240px;
  position: relative;
  display: flex;
  align-items: center;
}

.search-ico {
  position: absolute;
  left: 11px;
  color: var(--text-4);
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 36px;
  padding: 0 32px 0 34px;
  border-radius: 9px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-1);
  font-family: inherit;
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s ease;
}

.search-input:focus {
  border-color: var(--green);
}

.search-clear {
  position: absolute;
  right: 8px;
  border: none;
  background: transparent;
  color: var(--text-3);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 6px;
}

.search-clear:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.select-ctrl {
  height: 36px;
  padding: 0 12px;
  border-radius: 9px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-1);
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
}

.select-sm {
  height: 32px;
  font-size: 12px;
}

.quick-pills {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.q-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-2);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
}

.q-pill:hover {
  border-color: var(--border-strong);
}

.q-pill.active {
  border-color: var(--green);
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
}

.q-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
}

.q-dot.is-danger {
  background: var(--danger);
}

.q-dot.is-amber {
  background: var(--amber);
}

/* Grouped Site Cards */
.group-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.group-card {
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--bg-surface);
  overflow: hidden;
  transition: border-color 0.15s ease;
}

.group-card.sev-danger {
  border-left: 4px solid var(--danger);
}

.group-card.sev-warn {
  border-left: 4px solid var(--amber);
}

.group-card.sev-ok {
  border-left: 4px solid var(--green);
}

.group-head {
  padding: 15px 18px;
  display: grid;
  grid-template-columns: 70px minmax(190px, 1fr) minmax(240px, 1.35fr) auto;
  align-items: center;
  gap: 16px;
  cursor: pointer;
  transition: background 0.14s ease;
}

.group-head:hover {
  background: var(--bg-hover);
}

.total-ring-wrap {
  position: relative;
  width: 64px;
  height: 64px;
  flex: none;
}

.total-ring-inner {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.total-ring-pct {
  font-size: 16px;
  font-weight: 800;
  color: var(--text-1);
}

.total-ring-lbl {
  font-size: 9px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-4);
  margin-top: 2px;
}

.group-info {
  min-width: 0;
}

.g-addr {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-1);
}

.g-sub {
  font-size: 12.5px;
  color: var(--text-3);
  margin-top: 3px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.bin-tiles {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.bin-tile {
  position: relative;
  width: 60px;
  height: 48px;
  border-radius: 9px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface-2);
  overflow: hidden;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-family: inherit;
  transition: transform 0.12s ease, border-color 0.12s ease;
}

.bin-tile:hover {
  transform: translateY(-2px);
  border-color: var(--text-2);
}

.bin-tile.selected {
  border-color: var(--blue);
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.25);
}

.bin-tile-level {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  opacity: 0.18;
  pointer-events: none;
}

.bin-tile-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3.5px;
  pointer-events: none;
}

.bin-tile-pct {
  position: relative;
  z-index: 2;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  color: var(--text-1);
}

.bin-tile-idx {
  position: relative;
  z-index: 2;
  font-size: 9.5px;
  font-weight: 600;
  color: var(--text-3);
  margin-top: 3px;
}

.bin-tile-flag {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  z-index: 3;
}

.group-right {
  display: flex;
  align-items: center;
  gap: 10px;
  justify-content: flex-end;
}

.expand-chevron {
  color: var(--text-4);
  transition: transform 0.18s ease;
}

.expand-chevron.open {
  transform: rotate(180deg);
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  white-space: nowrap;
}

.pill.green {
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
}

.pill.amber {
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
}

.pill.danger {
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
}

.pill.blue {
  background: var(--badge-blue-bg);
  color: var(--badge-blue-ink);
}

.pill.muted {
  background: var(--badge-muted-bg);
  color: var(--badge-muted-ink);
}

.pill.is-pulsing {
  animation: okBlink 1.1s ease-in-out infinite;
}

.gbin-badges {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

/* Expanded Bins */
.group-bins {
  border-top: 1px solid var(--border);
  background: var(--bg-surface-2);
  padding: 10px 18px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.gbin-row {
  display: grid;
  grid-template-columns: 78px minmax(140px, 1fr) minmax(140px, auto) 180px 20px;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  border-radius: 9px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.gbin-row:hover {
  border-color: var(--border-strong);
}

.gbin-row.selected {
  border-color: var(--blue);
  background: var(--badge-blue-bg);
}

.gbin-name {
  font-size: 13px;
  color: var(--text-1);
}

.gbin-bar-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

.bar-track {
  height: 7px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
  flex: 1;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
}

.gbin-pct {
  width: 38px;
  text-align: right;
  font-size: 13px;
}

.barcode-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 7px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  color: var(--text-2);
}

.dev-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}

.dev-dot.is-lg {
  width: 10px;
  height: 10px;
}

.row-arrow {
  color: var(--text-4);
}

/* Empty & Pagination */
.empty-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 44px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.empty-ico {
  color: var(--text-4);
}

.empty-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-1);
}

.empty-desc {
  margin: 0;
  font-size: 13px;
  color: var(--text-3);
}

.pagination-bar {
  margin-top: 4px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--text-3);
}

.pg-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pg-btn {
  min-width: 32px;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-2);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.pg-btn:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-1);
}

.pg-btn.active {
  background: var(--bg-nav-active);
  color: var(--text-nav-active);
  border-color: transparent;
}

.pg-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Anchored Bin Popover */
.popover-clickaway {
  position: fixed;
  inset: 0;
  background: transparent;
  z-index: 80;
}

.bin-popover {
  position: fixed;
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  border-radius: 16px;
  box-shadow: var(--shadow-pop);
  z-index: 90;
  display: flex;
  flex-direction: column;
}

.pop-arrow {
  position: absolute;
  width: 12px;
  height: 12px;
  background: var(--bg-surface);
  border-left: 1px solid var(--border-strong);
  border-top: 1px solid var(--border-strong);
  transform: translateX(-50%) rotate(45deg);
  pointer-events: none;
  z-index: 2;
}

.bin-popover.is-bottom .pop-arrow {
  top: -7px;
}

.bin-popover.is-top .pop-arrow {
  bottom: -7px;
  transform: translateX(-50%) rotate(225deg);
}

.bin-pop-enter-active,
.bin-pop-leave-active {
  transition:
    opacity 0.18s cubic-bezier(0.2, 0.9, 0.3, 1),
    transform 0.2s cubic-bezier(0.2, 0.9, 0.3, 1);
}

.bin-pop-enter-from,
.bin-pop-leave-to {
  opacity: 0;
  transform: scale(0.92);
}

.pop-head {
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.pop-head-title-wrap {
  min-width: 0;
}

.drawer-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--text-1);
}

.drawer-sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-3);
}

.icon-close-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--text-3);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.icon-close-btn:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.pop-body {
  flex: 1;
  overflow-y: auto;
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.hero-gauge.is-compact {
  padding: 11px 13px;
  gap: 14px;
}

.ring-wrap.is-sm {
  width: 60px;
  height: 60px;
}

.ring-txt.is-sm {
  font-size: 15px;
}

.sec-lbl {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-3);
  margin-bottom: 8px;
}

.sib-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.sib-tab {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-2);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.sib-tab.active {
  border-color: var(--blue);
  background: var(--badge-blue-bg);
  color: var(--badge-blue-ink);
}

.hero-gauge {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
}

.ring-wrap {
  position: relative;
  width: 76px;
  height: 76px;
  flex: none;
}

.ring-txt {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 700;
}

.hero-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hero-desc {
  font-size: 12.5px;
  color: var(--text-3);
}

.link-1to1 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
}

.sensor-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sensor-barcode {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 700;
  font-size: 14px;
  color: var(--text-1);
  display: flex;
  align-items: center;
  gap: 6px;
}

.sensor-sub {
  font-size: 12px;
  color: var(--text-3);
  margin-top: 2px;
}

.spark-box {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
}

.cleaning-notice {
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--badge-blue-bg);
  color: var(--badge-blue-ink);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.cleaning-notice-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.45;
}

.status-btns {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.status-choice {
  padding: 8px 6px;
  border-radius: 9px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface-2);
  color: var(--text-2);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
}

.status-choice.active {
  border-color: var(--green);
  background: var(--badge-green-bg);
  color: var(--badge-green-ink);
}

.status-choice:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (max-width: 1050px) {
  .group-head {
    grid-template-columns: 64px minmax(0, 1fr);
  }
  .gbin-row {
    grid-template-columns: 74px minmax(100px, 1fr) auto;
  }
  .gbin-row > :nth-child(4),
  .gbin-row > :nth-child(5) {
    display: none;
  }
}

.m-gbin-row {
  display: grid;
  grid-template-columns: 110px repeat(3, minmax(0, 1fr)) auto 20px;
  align-items: center;
  gap: 14px;
  padding: 12px 18px;
  border-top: 1px solid var(--border);
  cursor: pointer;
  transition: background 0.12s ease;
}

.m-gbin-row:hover,
.m-gbin-row.selected {
  background: var(--bg-hover);
}

.m-gbin-cell {
  display: flex;
  flex-direction: column;
  gap: 1px;
  font-size: 13px;
  color: var(--text-1);
}

.m-gbin-lbl {
  font-size: 11px;
  color: var(--text-4);
}

.m-pop-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.m-pop-stat {
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.m-pop-stat.is-center {
  align-items: center;
  justify-content: center;
}

.m-pop-lbl {
  font-size: 10.5px;
  color: var(--text-4);
}

.m-pop-val {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-1);
}

.m-pop-val.is-sm {
  font-size: 12.5px;
  padding-top: 3px;
}

.m-pop-empty {
  padding: 12px;
  border-radius: 9px;
  border: 1px dashed var(--border-strong);
  font-size: 12.5px;
  color: var(--text-3);
}

.m-hist-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  margin-top: 6px;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}

.m-hist-table th {
  text-align: left;
  padding: 7px 10px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-4);
  background: var(--bg-surface-2);
  border-bottom: 1px solid var(--border);
}

.m-hist-table td {
  padding: 7px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--text-2);
}

.m-hist-table tr:last-child td {
  border-bottom: none;
}

.m-hist-table tr.is-forecast-row td {
  background: var(--badge-amber-bg);
  color: var(--text-1);
}

.m-hist-table .is-num {
  text-align: right;
}

.m-h-main {
  font-weight: 600;
  color: var(--text-1);
}

.m-h-pill {
  margin-left: 6px;
  font-size: 10px;
  padding: 1px 6px;
}
</style>
