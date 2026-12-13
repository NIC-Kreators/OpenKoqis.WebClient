<template>
  <div class="users-page">
    <!-- Page Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">
          {{ activeTab === 'roles' ? t('usersManagement.rolesTitle') : t('usersManagement.title') }}
        </h1>
        <p class="page-subtitle">
          {{
            activeTab === 'roles'
              ? t('usersManagement.rolesSubtitle')
              : t('usersManagement.subtitle')
          }}
        </p>
      </div>

      <div v-if="canViewUsers || canViewRoles" class="header-actions">
        <button
          type="button"
          class="btn btn-secondary"
          :disabled="isLoading"
          @click="refreshCurrentTab"
        >
          <RefreshCw :size="15" :class="{ 'is-spinning': isLoading }" />
          <span>{{ t('usersManagement.actions.refresh') }}</span>
        </button>

        <button
          v-if="activeTab === 'users' && canCreateUser"
          type="button"
          class="btn btn-primary"
          @click="addUserOpen = true"
        >
          <UserPlus :size="16" />
          <span>{{ t('usersManagement.actions.addUser') }}</span>
        </button>

        <button
          v-else-if="activeTab === 'roles' && canCreateRole"
          type="button"
          class="btn btn-primary"
          @click="openRoleEditor(null)"
        >
          <Plus :size="16" />
          <span>{{ t('usersManagement.actions.createRole') }}</span>
        </button>
      </div>
    </div>

    <!-- No Permission State -->
    <div v-if="!canViewUsers && !canViewRoles" class="surface-card empty-state">
      <div class="empty-ico">
        <Lock :size="24" />
      </div>
      <div class="empty-title">{{ t('usersManagement.empty.noPermissionTitle') }}</div>
      <p class="empty-desc">{{ t('usersManagement.empty.noPermissionDesc') }}</p>
    </div>

    <template v-else>
      <!-- Pill Tab Bar -->
      <div class="tabs-bar" role="tablist">
        <button
          v-if="canViewUsers"
          type="button"
          role="tab"
          class="tab-pill"
          :class="{ active: activeTab === 'users' }"
          :aria-selected="activeTab === 'users'"
          @click="switchTab('users')"
        >
          <Users :size="15" />
          <span>{{ t('usersManagement.tabs.users') }}</span>
          <span class="tab-count tabular-nums">{{ usersTotalBadge }}</span>
        </button>

        <button
          v-if="canViewRoles"
          type="button"
          role="tab"
          class="tab-pill"
          :class="{ active: activeTab === 'roles' }"
          :aria-selected="activeTab === 'roles'"
          @click="switchTab('roles')"
        >
          <Shield :size="15" />
          <span>{{ t('usersManagement.tabs.roles') }}</span>
          <span class="tab-count tabular-nums">{{ allRoles.length }}</span>
        </button>
      </div>

      <!-- =================================================================
           USERS TAB
           ================================================================= -->
      <section v-if="activeTab === 'users' && canViewUsers" class="tab-section">
        <!-- Toolbar -->
        <div class="toolbar-card">
          <div class="toolbar-left">
            <div class="search-field">
              <Search :size="15" class="search-ico" />
              <input
                v-model="userSearch"
                type="text"
                class="search-input"
                :placeholder="t('usersManagement.filters.searchUsers')"
              />
              <button
                v-if="userSearch"
                type="button"
                class="search-clear"
                :aria-label="t('common.close')"
                @click="userSearch = ''"
              >
                <X :size="14" />
              </button>
            </div>

            <select v-model="roleFilter" class="filter-select">
              <option value="">{{ t('usersManagement.filters.allRoles') }}</option>
              <option value="__root__">{{ t('usersManagement.filters.rootAdmin') }}</option>
              <option v-for="role in allRoles" :key="role.id" :value="role.id">
                {{ role.name }}
              </option>
              <option value="__none__">{{ t('usersManagement.filters.noRole') }}</option>
            </select>
          </div>

          <div class="toolbar-right">
            <div class="seg-group">
              <button
                type="button"
                class="seg-item"
                :class="{ active: usersView === 'table' }"
                @click="usersView = 'table'"
              >
                <List :size="14" />
                <span>{{ t('usersManagement.filters.viewTable') }}</span>
              </button>
              <button
                type="button"
                class="seg-item"
                :class="{ active: usersView === 'cards' }"
                @click="usersView = 'cards'"
              >
                <LayoutGrid :size="14" />
                <span>{{ t('usersManagement.filters.viewCards') }}</span>
              </button>
              <button
                type="button"
                class="seg-item"
                :class="{ active: usersView === 'split' }"
                @click="usersView = 'split'"
              >
                <Columns2 :size="14" />
                <span>{{ t('usersManagement.filters.viewSplit') }}</span>
              </button>
            </div>

            <div class="seg-group">
              <button
                type="button"
                class="seg-item"
                :class="{ active: !showDeleted }"
                @click="setShowDeleted(false)"
              >
                {{ t('usersManagement.filters.active') }}
              </button>
              <button
                type="button"
                class="seg-item"
                :class="{ active: showDeleted }"
                @click="setShowDeleted(true)"
              >
                {{ t('usersManagement.filters.deleted') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Loading -->
        <div v-if="isLoadingUsers && !usersLoaded" class="surface-card loader-box">
          <AppLoader size="md" />
        </div>

        <!-- Empty -->
        <div v-else-if="visibleUsers.length === 0" class="surface-card empty-state">
          <div class="empty-ico">
            <Users :size="24" />
          </div>
          <div class="empty-title">
            {{
              showDeleted
                ? t('usersManagement.empty.noDeletedUsers')
                : t('usersManagement.empty.noUsers')
            }}
          </div>
          <p v-if="!showDeleted" class="empty-desc">
            {{ t('usersManagement.empty.noUsersHint') }}
          </p>
        </div>

        <!-- VIEW 1: TABLE -->
        <div v-else-if="usersView === 'table'" class="surface-card table-card">
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>{{ t('usersManagement.table.user') }}</th>
                  <th>{{ t('usersManagement.table.login') }}</th>
                  <th>{{ t('usersManagement.table.role') }}</th>
                  <th v-if="showDeleted">{{ t('usersManagement.table.deletion') }}</th>
                  <th class="col-actions" />
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="u in visibleUsers"
                  :key="u.id"
                  :class="{ 'is-clickable': !u.deletedAt }"
                  @click="!u.deletedAt && openUserDrawer(u, 'profile')"
                >
                  <td>
                    <div class="user-cell">
                      <span
                        class="avatar-sm"
                        :style="{
                          background: getAvatarTone(u.login, isDark).bg,
                          color: getAvatarTone(u.login, isDark).ink
                        }"
                      >
                        {{ getUserInitials(u.fullName) }}
                      </span>
                      <div class="user-cell-info">
                        <div class="user-name-row">
                          <span class="user-name">{{ u.fullName }}</span>
                          <span v-if="u.isRoot" class="badge badge-root">
                            {{ t('usersManagement.table.rootBadge') }}
                          </span>
                        </div>
                        <div class="user-sub">
                          {{ u.email || u.phoneNumber || t('usersManagement.table.noContacts') }}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span class="login-pill">@{{ u.login }}</span>
                  </td>

                  <td>
                    <div class="role-cell">
                      <span v-if="u.isRoot" class="badge badge-muted">
                        {{ t('usersManagement.table.fullAccess') }}
                      </span>
                      <span v-else-if="u.roleName" class="badge badge-role">
                        {{ u.roleName }}
                      </span>
                      <span v-else class="badge badge-muted">
                        {{ t('usersManagement.filters.noRole') }}
                      </span>

                      <span
                        v-if="!u.isRoot && u.dedicatedAccess.length > 0"
                        class="badge badge-blue"
                      >
                        {{
                          t('usersManagement.table.extraPermissions', {
                            count: countPermissions(u.dedicatedAccess)
                          })
                        }}
                      </span>
                    </div>
                  </td>

                  <td v-if="showDeleted">
                    <div class="deleted-cell">
                      <span class="status-dot is-deleted">
                        {{
                          t('usersManagement.table.deletedStatus', {
                            date: formatDate(u.deletedAt)
                          })
                        }}
                      </span>
                      <span class="deleted-sub">{{ t('usersManagement.table.purgeHint') }}</span>
                    </div>
                  </td>

                  <td class="col-actions" @click.stop>
                    <div v-if="!u.deletedAt" class="row-actions">
                      <button
                        v-if="canEditUser"
                        type="button"
                        class="row-ico-btn"
                        :title="t('usersManagement.actions.editProfile')"
                        @click="openUserDrawer(u, 'profile')"
                      >
                        <Pencil :size="15" />
                      </button>

                      <button
                        v-if="!u.isRoot && canGrantUser"
                        type="button"
                        class="row-ico-btn"
                        :title="t('usersManagement.actions.editAccess')"
                        @click="openUserDrawer(u, 'access')"
                      >
                        <Shield :size="15" />
                      </button>

                      <button
                        type="button"
                        class="row-ico-btn is-always"
                        :title="t('usersManagement.actions.more')"
                        @click="toggleRowMenu($event, { kind: 'user', user: u })"
                      >
                        <MoreHorizontal :size="16" />
                      </button>
                    </div>

                    <button
                      v-else-if="canDeleteUser"
                      type="button"
                      class="btn btn-secondary btn-sm"
                      :disabled="restoringUserId === u.id"
                      @click="handleRestoreUser(u)"
                    >
                      <RotateCcw :size="13" />
                      <span>
                        {{
                          restoringUserId === u.id
                            ? t('usersManagement.actions.restoring')
                            : t('usersManagement.actions.restoreUser')
                        }}
                      </span>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="table-footer">
            <span>
              {{
                t('usersManagement.table.showing', {
                  shown: visibleUsers.length,
                  page: userPage,
                  totalPages: userPagesAvailable
                })
              }}
              <template v-if="!showDeleted">
                · {{ t('usersManagement.table.clickToEdit') }}
              </template>
            </span>

            <div class="pager">
              <button
                type="button"
                class="page-btn"
                :disabled="userPage <= 1 || isLoadingUsers"
                @click="changeUserPage(userPage - 1)"
              >
                <ChevronLeft :size="15" />
              </button>
              <span class="page-current tabular-nums">{{ userPage }}</span>
              <button
                type="button"
                class="page-btn"
                :disabled="userPage >= userPagesAvailable || isLoadingUsers"
                @click="changeUserPage(userPage + 1)"
              >
                <ChevronRight :size="15" />
              </button>
            </div>
          </div>
        </div>

        <!-- VIEW 2: CARDS -->
        <template v-else-if="usersView === 'cards'">
          <div class="users-card-grid">
            <article
              v-for="u in visibleUsers"
              :key="u.id"
              class="user-card"
              :class="{ 'is-featured': u.isRoot, 'is-clickable': !u.deletedAt }"
              @click="!u.deletedAt && openUserDrawer(u, 'profile')"
            >
              <div class="user-card-head">
                <div class="user-cell">
                  <span
                    class="avatar-md"
                    :style="{
                      background: getAvatarTone(u.login, isDark).bg,
                      color: getAvatarTone(u.login, isDark).ink
                    }"
                  >
                    {{ getUserInitials(u.fullName) }}
                  </span>
                  <div class="user-cell-info">
                    <div class="user-name">{{ u.fullName }}</div>
                    <div class="user-sub">@{{ u.login }}</div>
                  </div>
                </div>
                <span v-if="u.isRoot" class="badge badge-root">
                  {{ t('usersManagement.table.rootBadge') }}
                </span>
              </div>

              <div class="user-card-contacts">
                <div class="contact-line">
                  <Mail :size="13" class="contact-ico" />
                  <span :class="{ 'is-muted': !u.email }">
                    {{ u.email || t('usersManagement.table.emailEmpty') }}
                  </span>
                </div>
                <div class="contact-line">
                  <Phone :size="13" class="contact-ico" />
                  <span :class="{ 'is-muted': !u.phoneNumber }">
                    {{ u.phoneNumber || t('usersManagement.table.phoneEmpty') }}
                  </span>
                </div>
              </div>

              <div v-if="u.deletedAt" class="deleted-banner">
                <span>
                  {{ t('usersManagement.table.deletedStatus', { date: formatDate(u.deletedAt) }) }}
                </span>
              </div>

              <div class="user-card-foot" @click.stop>
                <div class="role-cell">
                  <span v-if="u.isRoot" class="badge badge-muted">
                    {{ t('usersManagement.table.fullAccess') }}
                  </span>
                  <span v-else-if="u.roleName" class="badge badge-role">
                    {{ u.roleName }}
                  </span>
                  <span v-else class="badge badge-muted">
                    {{ t('usersManagement.filters.noRole') }}
                  </span>
                  <span
                    v-if="!u.isRoot && u.dedicatedAccess.length > 0"
                    class="badge badge-blue"
                  >
                    {{
                      t('usersManagement.table.extraPermissions', {
                        count: countPermissions(u.dedicatedAccess)
                      })
                    }}
                  </span>
                </div>

                <div v-if="!u.deletedAt" class="row-actions">
                  <button
                    v-if="canEditUser"
                    type="button"
                    class="row-ico-btn is-always"
                    :title="t('usersManagement.actions.editProfile')"
                    @click="openUserDrawer(u, 'profile')"
                  >
                    <Pencil :size="14" />
                  </button>
                  <button
                    v-if="!u.isRoot && canGrantUser"
                    type="button"
                    class="row-ico-btn is-always"
                    :title="t('usersManagement.actions.editAccess')"
                    @click="openUserDrawer(u, 'access')"
                  >
                    <Shield :size="14" />
                  </button>
                  <button
                    v-if="!u.isRoot && canDeleteUser"
                    type="button"
                    class="row-ico-btn is-always is-danger"
                    :title="t('usersManagement.actions.deleteUser')"
                    @click="requestDeleteUser(u)"
                  >
                    <Trash2 :size="14" />
                  </button>
                </div>

                <button
                  v-else-if="canDeleteUser"
                  type="button"
                  class="btn btn-secondary btn-sm"
                  :disabled="restoringUserId === u.id"
                  @click="handleRestoreUser(u)"
                >
                  <RotateCcw :size="13" />
                  <span>{{ t('usersManagement.actions.restoreUser') }}</span>
                </button>
              </div>
            </article>
          </div>

          <div class="surface-card standalone-footer">
            <span>
              {{
                t('usersManagement.table.showing', {
                  shown: visibleUsers.length,
                  page: userPage,
                  totalPages: userPagesAvailable
                })
              }}
            </span>
            <div class="pager">
              <button
                type="button"
                class="page-btn"
                :disabled="userPage <= 1 || isLoadingUsers"
                @click="changeUserPage(userPage - 1)"
              >
                <ChevronLeft :size="15" />
              </button>
              <span class="page-current tabular-nums">{{ userPage }}</span>
              <button
                type="button"
                class="page-btn"
                :disabled="userPage >= userPagesAvailable || isLoadingUsers"
                @click="changeUserPage(userPage + 1)"
              >
                <ChevronRight :size="15" />
              </button>
            </div>
          </div>
        </template>

        <!-- VIEW 3: MASTER-DETAIL SPLIT -->
        <template v-else>
          <div class="split-layout">
            <div class="surface-card split-list">
              <button
                v-for="u in visibleUsers"
                :key="u.id"
                type="button"
                class="split-item"
                :class="{ active: selectedSplitUser?.id === u.id }"
                @click="splitSelectedId = u.id"
              >
                <span
                  class="avatar-sm"
                  :style="{
                    background: getAvatarTone(u.login, isDark).bg,
                    color: getAvatarTone(u.login, isDark).ink
                  }"
                >
                  {{ getUserInitials(u.fullName) }}
                </span>
                <div class="user-cell-info">
                  <div class="user-name">{{ u.fullName }}</div>
                  <div class="user-sub">
                    @{{ u.login }} ·
                    {{
                      u.isRoot
                        ? t('usersManagement.table.rootBadge')
                        : u.roleName || t('usersManagement.filters.noRole')
                    }}
                  </div>
                </div>
              </button>
            </div>

            <div v-if="selectedSplitUser" class="surface-card split-detail">
              <div class="split-detail-head">
                <div class="user-cell">
                  <span
                    class="avatar-lg"
                    :style="{
                      background: getAvatarTone(selectedSplitUser.login, isDark).bg,
                      color: getAvatarTone(selectedSplitUser.login, isDark).ink
                    }"
                  >
                    {{ getUserInitials(selectedSplitUser.fullName) }}
                  </span>
                  <div>
                    <div class="split-detail-name">
                      <span>{{ selectedSplitUser.fullName }}</span>
                      <span v-if="selectedSplitUser.isRoot" class="badge badge-root">
                        {{ t('usersManagement.table.rootBadge') }}
                      </span>
                    </div>
                    <div class="user-sub">@{{ selectedSplitUser.login }}</div>
                  </div>
                </div>

                <div class="split-actions">
                  <template v-if="!selectedSplitUser.deletedAt">
                    <button
                      v-if="canEditUser"
                      type="button"
                      class="btn btn-secondary btn-sm"
                      @click="openUserDrawer(selectedSplitUser, 'profile')"
                    >
                      <Pencil :size="14" />
                      <span>{{ t('usersManagement.drawer.profileTab') }}</span>
                    </button>
                    <button
                      v-if="!selectedSplitUser.isRoot && canGrantUser"
                      type="button"
                      class="btn btn-secondary btn-sm"
                      @click="openUserDrawer(selectedSplitUser, 'access')"
                    >
                      <Shield :size="14" />
                      <span>{{ t('usersManagement.drawer.accessTab') }}</span>
                    </button>
                    <button
                      v-if="!selectedSplitUser.isRoot && canDeleteUser"
                      type="button"
                      class="btn btn-ghost-danger btn-sm"
                      @click="requestDeleteUser(selectedSplitUser)"
                    >
                      <Trash2 :size="14" />
                      <span>{{ t('usersManagement.deleteUser.confirm') }}</span>
                    </button>
                  </template>
                  <button
                    v-else-if="canDeleteUser"
                    type="button"
                    class="btn btn-primary btn-sm"
                    :disabled="restoringUserId === selectedSplitUser.id"
                    @click="handleRestoreUser(selectedSplitUser)"
                  >
                    <RotateCcw :size="14" />
                    <span>{{ t('usersManagement.actions.restoreUser') }}</span>
                  </button>
                </div>
              </div>

              <div v-if="selectedSplitUser.deletedAt" class="deleted-banner">
                <span>
                  {{
                    t('usersManagement.table.deletedStatus', {
                      date: formatDate(selectedSplitUser.deletedAt)
                    })
                  }}
                  · {{ t('usersManagement.table.purgeHint') }}
                </span>
              </div>

              <div class="detail-kv-grid">
                <div class="detail-kv">
                  <span class="detail-kv-label">{{ t('usersManagement.addUser.email') }}</span>
                  <span class="detail-kv-val">{{ selectedSplitUser.email || '—' }}</span>
                </div>
                <div class="detail-kv">
                  <span class="detail-kv-label">{{ t('usersManagement.addUser.phone') }}</span>
                  <span class="detail-kv-val">{{ selectedSplitUser.phoneNumber || '—' }}</span>
                </div>
                <div class="detail-kv">
                  <span class="detail-kv-label">{{ t('usersManagement.table.role') }}</span>
                  <div class="role-cell">
                    <span v-if="selectedSplitUser.isRoot" class="badge badge-muted">
                      {{ t('usersManagement.table.fullAccess') }}
                    </span>
                    <span v-else-if="selectedSplitUser.roleName" class="badge badge-role">
                      {{ selectedSplitUser.roleName }}
                    </span>
                    <span v-else class="badge badge-muted">
                      {{ t('usersManagement.filters.noRole') }}
                    </span>
                    <span
                      v-if="!selectedSplitUser.isRoot && selectedSplitUser.dedicatedAccess.length > 0"
                      class="badge badge-blue"
                    >
                      {{
                        t('usersManagement.table.extraPermissions', {
                          count: countPermissions(selectedSplitUser.dedicatedAccess)
                        })
                      }}
                    </span>
                  </div>
                </div>
                <div class="detail-kv">
                  <span class="detail-kv-label">{{ t('usersManagement.table.status') }}</span>
                  <span
                    class="status-dot"
                    :class="selectedSplitUser.deletedAt ? 'is-deleted' : 'is-active'"
                  >
                    {{
                      selectedSplitUser.deletedAt
                        ? t('usersManagement.table.deletedStatus', {
                            date: formatDate(selectedSplitUser.deletedAt)
                          })
                        : t('usersManagement.table.activeStatus')
                    }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="surface-card standalone-footer">
            <span>
              {{
                t('usersManagement.table.showing', {
                  shown: visibleUsers.length,
                  page: userPage,
                  totalPages: userPagesAvailable
                })
              }}
            </span>
            <div class="pager">
              <button
                type="button"
                class="page-btn"
                :disabled="userPage <= 1 || isLoadingUsers"
                @click="changeUserPage(userPage - 1)"
              >
                <ChevronLeft :size="15" />
              </button>
              <span class="page-current tabular-nums">{{ userPage }}</span>
              <button
                type="button"
                class="page-btn"
                :disabled="userPage >= userPagesAvailable || isLoadingUsers"
                @click="changeUserPage(userPage + 1)"
              >
                <ChevronRight :size="15" />
              </button>
            </div>
          </div>
        </template>
      </section>

      <!-- =================================================================
           ROLES TAB
           ================================================================= -->
      <section v-else-if="activeTab === 'roles' && canViewRoles" class="tab-section">
        <div class="toolbar-card">
          <div class="toolbar-left">
            <div class="search-field">
              <Search :size="15" class="search-ico" />
              <input
                v-model="roleSearch"
                type="text"
                class="search-input"
                :placeholder="t('usersManagement.filters.searchRoles')"
              />
              <button
                v-if="roleSearch"
                type="button"
                class="search-clear"
                :aria-label="t('common.close')"
                @click="roleSearch = ''"
              >
                <X :size="14" />
              </button>
            </div>
          </div>
        </div>

        <div v-if="isLoadingRoles && !rolesLoaded" class="surface-card loader-box">
          <AppLoader size="md" />
        </div>

        <div v-else-if="rolesList.length === 0" class="surface-card empty-state">
          <div class="empty-ico">
            <Shield :size="24" />
          </div>
          <div class="empty-title">{{ t('usersManagement.empty.noRoles') }}</div>
          <p class="empty-desc">{{ t('usersManagement.empty.noRolesHint') }}</p>
        </div>

        <div v-else class="surface-card table-card">
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>{{ t('usersManagement.table.roleName') }}</th>
                  <th>{{ t('usersManagement.table.usersCount') }}</th>
                  <th>{{ t('usersManagement.table.updatedAt') }}</th>
                  <th class="col-actions" />
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="r in rolesList"
                  :key="r.id"
                  :class="{ 'is-clickable': canEditRole }"
                  @click="canEditRole && openRoleEditor(r)"
                >
                  <td>
                    <div class="role-row-main">
                      <span class="role-ico">
                        <Shield :size="16" />
                      </span>
                      <div class="user-cell-info">
                        <div class="user-name">{{ r.name }}</div>
                        <div class="user-sub">
                          {{
                            r.accesses.length > 0
                              ? t('usersManagement.table.resourcesAndPerms', {
                                  resources: r.accesses.length,
                                  perms: countPermissions(r.accesses)
                                })
                              : t('usersManagement.table.noPermissions')
                          }}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span
                      class="badge tabular-nums"
                      :class="r.usersCount > 0 ? 'badge-role' : 'badge-muted'"
                    >
                      {{ r.usersCount }}
                    </span>
                  </td>

                  <td class="date-cell">{{ formatDate(r.updatedAt) }}</td>

                  <td class="col-actions" @click.stop>
                    <div class="row-actions">
                      <button
                        v-if="canEditRole"
                        type="button"
                        class="row-ico-btn"
                        :title="t('usersManagement.actions.editRole')"
                        @click="openRoleEditor(r)"
                      >
                        <Pencil :size="15" />
                      </button>

                      <button
                        v-if="canDeleteRole"
                        type="button"
                        class="row-ico-btn is-danger"
                        :title="t('usersManagement.actions.deleteRole')"
                        @click="requestDeleteRole(r)"
                      >
                        <Trash2 :size="15" />
                      </button>

                      <button
                        v-if="canEditRole || canDeleteRole"
                        type="button"
                        class="row-ico-btn is-always"
                        :title="t('usersManagement.actions.more')"
                        @click="toggleRowMenu($event, { kind: 'role', role: r })"
                      >
                        <MoreHorizontal :size="16" />
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="table-footer">
            <span>
              {{
                t('usersManagement.table.showing', {
                  shown: rolesList.length,
                  page: rolePage,
                  totalPages: rolePagesAvailable
                })
              }}
              <template v-if="canEditRole">
                · {{ t('usersManagement.table.clickRoleToEdit') }}
              </template>
            </span>

            <div class="pager">
              <button
                type="button"
                class="page-btn"
                :disabled="rolePage <= 1 || isLoadingRoles"
                @click="changeRolePage(rolePage - 1)"
              >
                <ChevronLeft :size="15" />
              </button>
              <span class="page-current tabular-nums">{{ rolePage }}</span>
              <button
                type="button"
                class="page-btn"
                :disabled="rolePage >= rolePagesAvailable || isLoadingRoles"
                @click="changeRolePage(rolePage + 1)"
              >
                <ChevronRight :size="15" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- Teleported Row Action Menu (prevents table scroll & clipping) -->
    <Teleport to="body">
      <div
        v-if="activeRowMenu"
        class="row-menu"
        :class="[isDark ? 'theme-dark' : 'theme-light']"
        :style="{
          top: `${activeRowMenu.top}px`,
          right: `${activeRowMenu.right}px`
        }"
        @click.stop
      >
        <template v-if="activeRowMenu.kind === 'user'">
          <button
            v-if="canEditUser"
            type="button"
            class="menu-item"
            @click="openUserDrawer(activeRowMenu.user, 'profile')"
          >
            <Pencil :size="14" />
            <span>{{ t('usersManagement.actions.editProfile') }}</span>
          </button>
          <button
            v-if="canGrantUser"
            type="button"
            class="menu-item"
            :disabled="activeRowMenu.user.isRoot"
            @click="openUserDrawer(activeRowMenu.user, 'access')"
          >
            <Shield :size="14" />
            <span>{{ t('usersManagement.actions.editAccess') }}</span>
          </button>
          <div v-if="canDeleteUser" class="menu-sep" />
          <button
            v-if="canDeleteUser"
            type="button"
            class="menu-item is-danger"
            :disabled="activeRowMenu.user.isRoot"
            @click="requestDeleteUser(activeRowMenu.user)"
          >
            <Trash2 :size="14" />
            <span>{{ t('usersManagement.actions.deleteUser') }}</span>
          </button>
        </template>

        <template v-else>
          <button
            v-if="canEditRole"
            type="button"
            class="menu-item"
            @click="openRoleEditor(activeRowMenu.role)"
          >
            <Pencil :size="14" />
            <span>{{ t('usersManagement.actions.editRole') }}</span>
          </button>
          <div v-if="canEditRole && canDeleteRole" class="menu-sep" />
          <button
            v-if="canDeleteRole"
            type="button"
            class="menu-item is-danger"
            @click="requestDeleteRole(activeRowMenu.role)"
          >
            <Trash2 :size="14" />
            <span>{{ t('usersManagement.actions.deleteRole') }}</span>
          </button>
        </template>
      </div>
    </Teleport>

    <!-- Modals & Slide-Over Drawer -->
    <UsersAddUserModal
      :open="addUserOpen"
      :dark="isDark"
      :roles="allRoles"
      :is-directory-mode="isSsoOnly"
      @close="addUserOpen = false"
      @created="handleUserCreated"
    />

    <UsersEditUserDrawer
      :open="Boolean(drawerUser)"
      :dark="isDark"
      :user="drawerUser"
      :initial-tab="drawerInitialTab"
      :roles="allRoles"
      :resources="resources"
      :can-edit-profile="canEditUser"
      :can-edit-access="canGrantUser"
      @close="drawerUser = null"
      @updated="handleUserUpdated"
    />

    <UsersRoleEditorModal
      :open="roleEditorOpen"
      :dark="isDark"
      :role="editingRole"
      :resources="resources"
      @close="roleEditorOpen = false"
      @saved="handleRoleSaved"
    />

    <UsersConfirmActionModal
      :open="Boolean(deletingUser)"
      :dark="isDark"
      :title="t('usersManagement.deleteUser.title')"
      :description="
        deletingUser
          ? t('usersManagement.deleteUser.desc', {
              name: deletingUser.fullName,
              login: deletingUser.login
            })
          : ''
      "
      :confirm-label="t('usersManagement.deleteUser.confirm')"
      :loading-label="t('usersManagement.actions.deleting')"
      :loading="isDeletingUser"
      :error="deleteUserError"
      @close="deletingUser = null"
      @confirm="confirmDeleteUser"
    />

    <UsersConfirmActionModal
      :open="Boolean(deletingRole)"
      :dark="isDark"
      :title="t('usersManagement.deleteRole.title')"
      :subtitle="
        deletingRole
          ? t('usersManagement.deleteRole.subtitle', { name: deletingRole.name })
          : ''
      "
      :warning-badge="
        deletingRole && deletingRole.usersCount > 0
          ? t('usersManagement.deleteRole.assignedBadge', { count: deletingRole.usersCount })
          : ''
      "
      :description="
        deletingRole && deletingRole.usersCount > 0
          ? t('usersManagement.deleteRole.assignedDesc')
          : t('usersManagement.deleteRole.unusedDesc')
      "
      :confirm-label="t('usersManagement.deleteRole.confirm')"
      :loading-label="t('usersManagement.actions.deleting')"
      :loading="isDeletingRole"
      :error="deleteRoleError"
      @close="deletingRole = null"
      @confirm="confirmDeleteRole"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  LayoutGrid,
  List,
  Lock,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X
} from 'lucide-vue-next'
import type { ResourceResponse, RoleSummaryResponse, UserResponse } from '~/api/types'
import { useApi } from '~/composables/useApi'
import { useAuth } from '~/composables/useAuth'
import { useTheme } from '~/composables/useTheme'
import { useToast } from '~/composables/useToast'
import {
  FALLBACK_RESOURCES,
  countPermissions,
  getAvatarTone,
  getUserInitials
} from '~/utils/access'

const { t, localeProperties } = useI18n()
const route = useRoute()
const router = useRouter()
const api = useApi()
const toast = useToast()
const { isDark } = useTheme()
const { authMethods, hasAccess } = useAuth()

// Permissions (check both plural & singular keys for backend flexibility)
const canViewUsers = computed(() => hasAccess('users', 'read') || hasAccess('user', 'read'))
const canCreateUser = computed(() => hasAccess('users', 'create') || hasAccess('user', 'create'))
const canEditUser = computed(() => hasAccess('users', 'edit') || hasAccess('user', 'edit'))
const canGrantUser = computed(() => hasAccess('users', 'grant') || hasAccess('user', 'grant'))
const canDeleteUser = computed(() => hasAccess('users', 'delete') || hasAccess('user', 'delete'))

const canViewRoles = computed(() => hasAccess('roles', 'read') || hasAccess('role', 'read'))
const canCreateRole = computed(() => hasAccess('roles', 'create') || hasAccess('role', 'create'))
const canEditRole = computed(() => hasAccess('roles', 'edit') || hasAccess('role', 'edit'))
const canDeleteRole = computed(() => hasAccess('roles', 'delete') || hasAccess('role', 'delete'))

const isSsoOnly = computed(
  () =>
    !authMethods.value.password &&
    !authMethods.value.passkey &&
    authMethods.value.oidcProviders.length > 0
)

// Tab state synced with ?tab=
const activeTab = ref<'users' | 'roles'>(
  route.query.tab === 'roles' && canViewRoles.value
    ? 'roles'
    : canViewUsers.value
      ? 'users'
      : 'roles'
)

const switchTab = (tab: 'users' | 'roles') => {
  activeTab.value = tab
  closeRowMenu()
  void router.replace({ query: { ...route.query, tab } })
}

watch(
  () => route.query.tab,
  tab => {
    if (tab === 'roles' && canViewRoles.value) activeTab.value = 'roles'
    else if (tab === 'users' && canViewUsers.value) activeTab.value = 'users'
  }
)

// Data state
const usersList = ref<UserResponse[]>([])
const userPage = ref(1)
const userPagesAvailable = ref(1)
const isLoadingUsers = ref(false)
const usersLoaded = ref(false)

const rolesList = ref<RoleSummaryResponse[]>([])
const allRoles = ref<RoleSummaryResponse[]>([])
const rolePage = ref(1)
const rolePagesAvailable = ref(1)
const isLoadingRoles = ref(false)
const rolesLoaded = ref(false)

const resources = ref<ResourceResponse[]>([...FALLBACK_RESOURCES])

// Filters & view state
const userSearch = ref('')
const roleFilter = ref('')
const showDeleted = ref(false)
const usersView = ref<'table' | 'cards' | 'split'>('table')
const splitSelectedId = ref<string | null>(null)
const roleSearch = ref('')
type RowMenuState =
  | { id: string; kind: 'user'; user: UserResponse; top: number; right: number }
  | { id: string; kind: 'role'; role: RoleSummaryResponse; top: number; right: number }

const activeRowMenu = ref<RowMenuState | null>(null)
const closeRowMenu = () => {
  activeRowMenu.value = null
}

// Modals & drawer state
const addUserOpen = ref(false)
const drawerUser = ref<UserResponse | null>(null)
const drawerInitialTab = ref<'profile' | 'access'>('profile')
const roleEditorOpen = ref(false)
const editingRole = ref<RoleSummaryResponse | null>(null)

const deletingUser = ref<UserResponse | null>(null)
const isDeletingUser = ref(false)
const deleteUserError = ref<string | null>(null)
const restoringUserId = ref<string | null>(null)

const deletingRole = ref<RoleSummaryResponse | null>(null)
const isDeletingRole = ref(false)
const deleteRoleError = ref<string | null>(null)

let userSearchTimer: ReturnType<typeof setTimeout> | null = null
let roleSearchTimer: ReturnType<typeof setTimeout> | null = null

const isLoading = computed(() => isLoadingUsers.value || isLoadingRoles.value)

// Apply client-side special filters (__root__ / __none__) on top of server response
const visibleUsers = computed(() => {
  if (roleFilter.value === '__root__') {
    return usersList.value.filter(u => u.isRoot)
  }
  if (roleFilter.value === '__none__') {
    return usersList.value.filter(u => !u.isRoot && !u.roleId)
  }
  return usersList.value
})

const usersTotalBadge = computed(() => visibleUsers.value.length)

const selectedSplitUser = computed(() => {
  if (visibleUsers.value.length === 0) return null
  return (
    visibleUsers.value.find(u => u.id === splitSelectedId.value) ??
    visibleUsers.value[0] ??
    null
  )
})

const loadUsers = async () => {
  if (!canViewUsers.value) return
  isLoadingUsers.value = true
  try {
    const serverRoleId =
      roleFilter.value && roleFilter.value !== '__root__' && roleFilter.value !== '__none__'
        ? roleFilter.value
        : undefined
    const res = await api.users.getUsers({
      search: userSearch.value.trim() || undefined,
      roleId: serverRoleId,
      isDeleted: showDeleted.value,
      page: userPage.value,
      pageSize: 20
    })
    usersList.value = res.items
    userPage.value = res.page
    userPagesAvailable.value = res.pagesAvailable
    usersLoaded.value = true
    if (!splitSelectedId.value && res.items.length > 0) {
      splitSelectedId.value = res.items[0]!.id
    }
  } catch (err: unknown) {
    toast.push({
      tone: 'danger',
      title: err instanceof Error && err.message ? err.message : t('errors.requestFailed'),
      autoHideMs: 4000
    })
  } finally {
    isLoadingUsers.value = false
  }
}

const loadAllRolesCatalog = async () => {
  if (!canViewRoles.value && !canViewUsers.value) return
  try {
    const res = await api.roles.getRoles({ page: 1, pageSize: 100 })
    allRoles.value = res.items
  } catch {
    // Keep existing catalog if unavailable
  }
}

const loadRoles = async () => {
  if (!canViewRoles.value) return
  isLoadingRoles.value = true
  try {
    const res = await api.roles.getRoles({
      search: roleSearch.value.trim() || undefined,
      page: rolePage.value,
      pageSize: 20
    })
    rolesList.value = res.items
    rolePage.value = res.page
    rolePagesAvailable.value = res.pagesAvailable
    rolesLoaded.value = true
    if (!roleSearch.value.trim() && rolePage.value === 1) {
      allRoles.value = res.items
    }
  } catch (err: unknown) {
    toast.push({
      tone: 'danger',
      title: err instanceof Error && err.message ? err.message : t('errors.requestFailed'),
      autoHideMs: 4000
    })
  } finally {
    isLoadingRoles.value = false
  }
}

const loadResources = async () => {
  try {
    const list = await api.resources.getResources()
    if (Array.isArray(list) && list.length > 0) {
      resources.value = list
    }
  } catch {
    resources.value = [...FALLBACK_RESOURCES]
  }
}

const refreshCurrentTab = () => {
  if (activeTab.value === 'roles') {
    void loadRoles()
  } else {
    void Promise.all([loadUsers(), loadAllRolesCatalog()])
  }
}

watch(userSearch, () => {
  if (userSearchTimer) clearTimeout(userSearchTimer)
  userSearchTimer = setTimeout(() => {
    userPage.value = 1
    void loadUsers()
  }, 240)
})

watch(roleFilter, () => {
  userPage.value = 1
  void loadUsers()
})

watch(roleSearch, () => {
  if (roleSearchTimer) clearTimeout(roleSearchTimer)
  roleSearchTimer = setTimeout(() => {
    rolePage.value = 1
    void loadRoles()
  }, 240)
})

const setShowDeleted = (deleted: boolean) => {
  if (showDeleted.value === deleted) return
  showDeleted.value = deleted
  userPage.value = 1
  closeRowMenu()
  void loadUsers()
}

const changeUserPage = (nextPage: number) => {
  userPage.value = nextPage
  closeRowMenu()
  void loadUsers()
}

const changeRolePage = (nextPage: number) => {
  rolePage.value = nextPage
  closeRowMenu()
  void loadRoles()
}

const toggleRowMenu = (
  event: MouseEvent,
  target: { kind: 'user'; user: UserResponse } | { kind: 'role'; role: RoleSummaryResponse }
) => {
  const id = target.kind === 'user' ? `user-${target.user.id}` : `role-${target.role.id}`
  if (activeRowMenu.value?.id === id) {
    closeRowMenu()
    return
  }
  const btn = event.currentTarget as HTMLElement | null
  if (!btn || !import.meta.client) return
  const rect = btn.getBoundingClientRect()
  const estimatedHeight = target.kind === 'user' ? 148 : 104
  const openUpward = rect.bottom + 8 + estimatedHeight > window.innerHeight
  const top = openUpward
    ? Math.max(8, rect.top - estimatedHeight - 6)
    : rect.bottom + 6
  const right = Math.max(8, window.innerWidth - rect.right)

  activeRowMenu.value =
    target.kind === 'user'
      ? { id, kind: 'user', user: target.user, top, right }
      : { id, kind: 'role', role: target.role, top, right }
}

const openUserDrawer = (user: UserResponse, tab: 'profile' | 'access') => {
  closeRowMenu()
  drawerInitialTab.value = tab
  drawerUser.value = user
}

const openRoleEditor = (role: RoleSummaryResponse | null) => {
  closeRowMenu()
  editingRole.value = role
  roleEditorOpen.value = true
}

const requestDeleteUser = (user: UserResponse) => {
  closeRowMenu()
  deleteUserError.value = null
  deletingUser.value = user
}

const confirmDeleteUser = async () => {
  if (!deletingUser.value || isDeletingUser.value) return
  const target = deletingUser.value
  isDeletingUser.value = true
  deleteUserError.value = null
  try {
    await api.users.deleteUser(target.id)
    deletingUser.value = null
    toast.push({
      tone: 'green',
      title: t('usersManagement.deleteUser.toastDeleted', { name: target.fullName }),
      autoHideMs: 3500
    })
    await Promise.all([loadUsers(), loadAllRolesCatalog()])
  } catch (err: unknown) {
    deleteUserError.value =
      err instanceof Error && err.message
        ? err.message
        : t('usersManagement.deleteUser.errorDelete')
  } finally {
    isDeletingUser.value = false
  }
}

const handleRestoreUser = async (user: UserResponse) => {
  if (restoringUserId.value) return
  restoringUserId.value = user.id
  try {
    await api.users.restoreUser(user.id)
    toast.push({
      tone: 'green',
      title: t('usersManagement.deleteUser.toastRestored', { name: user.fullName }),
      autoHideMs: 3500
    })
    await Promise.all([loadUsers(), loadAllRolesCatalog()])
  } catch (err: unknown) {
    toast.push({
      tone: 'danger',
      title:
        err instanceof Error && err.message
          ? err.message
          : t('usersManagement.deleteUser.errorRestore'),
      autoHideMs: 4000
    })
  } finally {
    restoringUserId.value = null
  }
}

const requestDeleteRole = (role: RoleSummaryResponse) => {
  closeRowMenu()
  deleteRoleError.value = null
  deletingRole.value = role
}

const confirmDeleteRole = async () => {
  if (!deletingRole.value || isDeletingRole.value) return
  const target = deletingRole.value
  isDeletingRole.value = true
  deleteRoleError.value = null
  try {
    await api.roles.deleteRole(target.id, { force: target.usersCount > 0 })
    deletingRole.value = null
    toast.push({
      tone: 'green',
      title: t('usersManagement.deleteRole.toastDeleted', { name: target.name }),
      autoHideMs: 3500
    })
    await Promise.all([loadRoles(), loadUsers()])
  } catch (err: unknown) {
    deleteRoleError.value =
      err instanceof Error && err.message
        ? err.message
        : t('usersManagement.deleteRole.error')
  } finally {
    isDeletingRole.value = false
  }
}

const handleUserCreated = () => {
  showDeleted.value = false
  userPage.value = 1
  void Promise.all([loadUsers(), loadAllRolesCatalog()])
}

const handleUserUpdated = () => {
  void Promise.all([loadUsers(), loadAllRolesCatalog()])
}

const handleRoleSaved = () => {
  void Promise.all([loadRoles(), loadUsers()])
}

const formatDate = (iso: string | null | undefined) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(localeProperties.value.language || 'ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

const handleDocumentClick = () => {
  closeRowMenu()
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    closeRowMenu()
  }
}

const handleViewportChange = () => {
  if (activeRowMenu.value) {
    closeRowMenu()
  }
}

onMounted(() => {
  if (import.meta.client) {
    document.addEventListener('click', handleDocumentClick)
    document.addEventListener('keydown', handleKeydown)
    window.addEventListener('scroll', handleViewportChange, true)
    window.addEventListener('resize', handleViewportChange)
  }
  void Promise.all([loadResources(), loadUsers(), loadRoles()])
})

onUnmounted(() => {
  if (import.meta.client) {
    document.removeEventListener('click', handleDocumentClick)
    document.removeEventListener('keydown', handleKeydown)
    window.removeEventListener('scroll', handleViewportChange, true)
    window.removeEventListener('resize', handleViewportChange)
  }
  if (userSearchTimer) clearTimeout(userSearchTimer)
  if (roleSearchTimer) clearTimeout(roleSearchTimer)
})
</script>

<style scoped>
.users-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 1280px;
  width: 100%;
  margin: 0 auto;
}

/* Header */
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.page-title {
  margin: 0;
  font-family: var(--font-brand);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-1);
}

.page-subtitle {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--text-3);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

/* Pill Tabs */
.tabs-bar {
  display: inline-flex;
  align-self: flex-start;
  padding: 4px;
  border-radius: 14px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  gap: 4px;
}

.tab-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 15px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-2);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.tab-pill:hover {
  color: var(--text-1);
  background: var(--bg-hover);
}

.tab-pill.active {
  background: var(--badge-role-bg);
  color: var(--badge-role-ink);
  border-color: rgba(76, 209, 55, 0.25);
}

.tab-count {
  font-size: 11.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(128, 128, 128, 0.14);
}

.tab-pill.active .tab-count {
  background: rgba(15, 41, 10, 0.12);
}

.tab-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Toolbar */
.toolbar-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 14px;
  border-radius: 18px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.search-field {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 260px;
}

.search-ico {
  position: absolute;
  left: 12px;
  color: var(--text-3);
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 38px;
  padding: 0 32px 0 36px;
  border-radius: 11px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-1);
  font-family: inherit;
  font-size: 13.5px;
  outline: none;
  transition: border-color 0.15s ease;
}

.search-input:focus {
  border-color: var(--green);
}

.search-clear {
  position: absolute;
  right: 8px;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--text-3);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.search-clear:hover {
  color: var(--text-1);
}

.filter-select {
  height: 38px;
  padding: 0 12px;
  border-radius: 11px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-1);
  font-family: inherit;
  font-size: 13.5px;
  outline: none;
}

.filter-select:focus {
  border-color: var(--green);
}

.seg-group {
  display: inline-flex;
  padding: 3px;
  border-radius: 11px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  gap: 2px;
}

.seg-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 11px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--text-3);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.seg-item:hover {
  color: var(--text-1);
}

.seg-item.active {
  background: var(--bg-surface);
  color: var(--text-1);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

/* Surfaces */
.surface-card {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 100%),
    var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 20px;
}

.loader-box {
  min-height: 220px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-state {
  padding: 48px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
}

.empty-ico {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
  color: var(--text-3);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.empty-title {
  font-size: 15.5px;
  font-weight: 700;
  color: var(--text-1);
}

.empty-desc {
  margin: 0;
  max-width: 400px;
  font-size: 13px;
  color: var(--text-3);
}

/* Table */
.table-card {
  overflow: hidden;
}

.table-scroll {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}

.data-table th {
  text-align: left;
  padding: 13px 18px;
  font-size: 11.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-3);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.data-table td {
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.data-table tbody tr.is-clickable {
  cursor: pointer;
  transition: background 0.12s ease;
}

.data-table tbody tr.is-clickable:hover {
  background: var(--bg-hover);
}

.col-actions {
  width: 1%;
  white-space: nowrap;
  text-align: right;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.user-cell-info {
  min-width: 0;
}

.user-name-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.user-name {
  font-weight: 600;
  color: var(--text-1);
  line-height: 1.3;
}

.user-sub {
  font-size: 12.5px;
  color: var(--text-3);
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.avatar-sm,
.avatar-md,
.avatar-lg {
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  flex: none;
}

.avatar-sm {
  width: 34px;
  height: 34px;
  font-size: 12px;
}

.avatar-md {
  width: 40px;
  height: 40px;
  font-size: 13.5px;
}

.avatar-lg {
  width: 50px;
  height: 50px;
  font-size: 16px;
}

.login-pill {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  color: var(--text-2);
  padding: 3px 8px;
  border-radius: 7px;
  background: var(--bg-surface-2);
  border: 1px solid var(--border);
}

.role-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.role-row-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.role-ico {
  width: 36px;
  height: 36px;
  border-radius: 11px;
  background: var(--badge-role-bg);
  color: var(--badge-role-ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.date-cell {
  font-size: 12.5px;
  color: var(--text-3);
  white-space: nowrap;
}

/* Badges */
.badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}

.badge-role {
  background: var(--badge-role-bg);
  color: var(--badge-role-ink);
}

.badge-root {
  background: var(--badge-amber-bg);
  color: var(--badge-amber-ink);
}

.badge-muted {
  background: var(--badge-muted-bg);
  color: var(--badge-muted-ink);
}

.badge-blue {
  background: var(--badge-blue-bg);
  color: var(--badge-blue-ink);
}

.deleted-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.deleted-sub {
  font-size: 11.5px;
  color: var(--text-3);
}

.status-dot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
}

.status-dot::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.status-dot.is-active::before {
  background: var(--green);
}

.status-dot.is-deleted {
  color: var(--badge-danger-ink);
}

.status-dot.is-deleted::before {
  background: var(--danger);
}

/* Row Actions & Dropdown */
.row-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.row-ico-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--text-3);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.14s ease, background 0.14s ease, color 0.14s ease;
}

.data-table tbody tr:hover .row-ico-btn,
.row-ico-btn.is-always,
.row-ico-btn:focus-visible {
  opacity: 1;
}

.row-ico-btn:hover {
  background: var(--bg-hover);
  color: var(--text-1);
}

.row-ico-btn.is-danger:hover {
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
}

.row-menu {
  position: fixed;
  min-width: 204px;
  padding: 6px;
  border-radius: 13px;
  z-index: 80;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-family: var(--font-sans);
}

.row-menu.theme-dark {
  background: #161C18;
  border: 1px solid #2A332D;
  color: #F2F5F1;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.58);
  --rm-hover: rgba(255, 255, 255, 0.07);
  --rm-sep: #252E28;
  --rm-danger: #FCA5A5;
  --rm-danger-bg: rgba(224, 79, 64, 0.16);
}

.row-menu.theme-light {
  background: #FFFFFF;
  border: 1px solid #E2E5EC;
  color: #111827;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.06);
  --rm-hover: rgba(15, 23, 42, 0.055);
  --rm-sep: #E2E5EC;
  --rm-danger: #B91C1C;
  --rm-danger-bg: #FEF2F2;
}

.menu-item {
  width: 100%;
  border: none;
  background: transparent;
  color: inherit;
  padding: 8px 10px;
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 9px;
  cursor: pointer;
  text-align: left;
  transition: background 0.12s ease;
}

.menu-item:hover:not(:disabled) {
  background: var(--rm-hover);
}

.menu-item:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.menu-item.is-danger {
  color: var(--rm-danger);
}

.menu-item.is-danger:hover:not(:disabled) {
  background: var(--rm-danger-bg);
}

.menu-sep {
  height: 1px;
  margin: 4px 6px;
  background: var(--rm-sep);
}

/* Footer / Pagination */
.table-footer,
.standalone-footer {
  padding: 12px 18px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--text-3);
}

.standalone-footer {
  border-top: none;
}

.pager {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.page-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-surface-2);
  color: var(--text-1);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.page-btn:hover:not(:disabled) {
  border-color: var(--green);
}

.page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-current {
  min-width: 28px;
  text-align: center;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
}

/* Cards View */
.users-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.user-card {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 100%),
    var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  transition: border-color 0.15s ease, transform 0.15s ease;
}

.user-card.is-featured {
  background:
    radial-gradient(320px 140px at 0% 0%, rgba(242, 169, 59, 0.09) 0%, rgba(242, 169, 59, 0) 70%),
    var(--bg-surface);
}

.user-card.is-clickable {
  cursor: pointer;
}

.user-card.is-clickable:hover {
  border-color: var(--border-strong);
  transform: translateY(-1px);
}

.user-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.user-card-contacts {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

.contact-line {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--text-2);
}

.contact-ico {
  color: var(--text-3);
  flex: none;
}

.is-muted {
  color: var(--text-4);
}

.user-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.deleted-banner {
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--badge-danger-bg);
  color: var(--badge-danger-ink);
  font-size: 12px;
  font-weight: 500;
}

/* Split View */
.split-layout {
  display: grid;
  grid-template-columns: 330px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.split-list {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 540px;
  overflow-y: auto;
}

.split-item {
  width: 100%;
  border: 1px solid transparent;
  background: transparent;
  color: inherit;
  padding: 10px 12px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  gap: 11px;
  text-align: left;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.14s ease, border-color 0.14s ease;
}

.split-item:hover {
  background: var(--bg-hover);
}

.split-item.active {
  background: var(--badge-role-bg);
  border-color: rgba(76, 209, 55, 0.25);
}

.split-detail {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.split-detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.split-detail-name {
  font-size: 18px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.split-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-kv-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
}

.detail-kv {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.detail-kv-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-3);
}

.detail-kv-val {
  font-size: 14px;
  color: var(--text-1);
}

/* Buttons */
.btn {
  height: 40px;
  padding: 0 16px;
  border-radius: 11px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}

.btn-sm {
  height: 34px;
  padding: 0 12px;
  font-size: 12.5px;
  border-radius: 9px;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
}

.btn-primary:hover:not(:disabled) {
  background: var(--btn-primary-hover);
}

.btn-secondary {
  background: var(--bg-surface);
  border-color: var(--border);
  color: var(--text-1);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--bg-hover);
}

.btn-ghost-danger {
  background: transparent;
  border-color: var(--border);
  color: var(--badge-danger-ink);
}

.btn-ghost-danger:hover:not(:disabled) {
  background: var(--badge-danger-bg);
  border-color: rgba(224, 79, 64, 0.35);
}

.is-spinning {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 960px) {
  .split-layout {
    grid-template-columns: 1fr;
  }
  .split-list {
    max-height: 240px;
  }
}

@media (max-width: 640px) {
  .search-field {
    min-width: 0;
    width: 100%;
  }
  .toolbar-left {
    width: 100%;
  }
  .detail-kv-grid {
    grid-template-columns: 1fr;
  }
}
</style>
