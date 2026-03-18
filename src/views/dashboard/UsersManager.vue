<template>
  <div class="users-manager">
    <!-- رأس الصفحة -->
    <div class="page-header">
      <div class="header-title">
        <h1>
          <i class="fas fa-users header-icon"></i>
          إدارة المستخدمين
        </h1>
        <p class="header-subtitle">عرض وإدارة جميع مستخدمي النظام والعملاء</p>
      </div>

      <div class="header-actions">
        <button class="btn-export" @click="exportUsers">
          <i class="fas fa-download"></i>
          <span>تصدير تقرير</span>
        </button>
        <button class="btn-primary" @click="openUserModal">
          <i class="fas fa-user-plus"></i>
          <span>مستخدم جديد</span>
        </button>
      </div>
    </div>

    <!-- بطاقات الإحصائيات -->
    <div class="stats-cards">
      <div v-for="stat in userStats" :key="stat.label" class="stat-card">
        <div class="stat-icon" :style="{ background: stat.color + '20' }">
          <i :class="stat.icon" :style="{ color: stat.color }"></i>
        </div>
        <div class="stat-content">
          <span class="stat-value">{{ stat.value }}</span>
          <span class="stat-label">{{ stat.label }}</span>
        </div>
        <div class="stat-trend" :class="{ up: stat.trend > 0, down: stat.trend < 0 }">
          <i :class="stat.trend > 0 ? 'fas fa-arrow-up' : 'fas fa-arrow-down'"></i>
          {{ Math.abs(stat.trend) }}%
        </div>
      </div>
    </div>

    <!-- فلاتر البحث -->
    <div class="filters-section">
      <div class="search-wrapper">
        <i class="fas fa-search search-icon"></i>
        <input
          type="text"
          v-model="searchQuery"
          placeholder="بحث باسم المستخدم أو البريد الإلكتروني..."
          class="search-input"
          @input="debouncedSearch"
        />
        <button v-if="searchQuery" class="clear-search" @click="clearSearch">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="filters-wrapper">
        <select v-model="roleFilter" class="filter-select">
          <option value="">جميع الأدوار</option>
          <option value="admin">مدير</option>
          <option value="manager">مسؤول</option>
          <option value="editor">محرر</option>
          <option value="user">مستخدم عادي</option>
        </select>

        <select v-model="statusFilter" class="filter-select">
          <option value="">جميع الحالات</option>
          <option value="active">نشط</option>
          <option value="inactive">غير نشط</option>
          <option value="banned">محظور</option>
        </select>

        <select v-model="verifiedFilter" class="filter-select">
          <option value="">جميع حالات التحقق</option>
          <option value="verified">موثق</option>
          <option value="unverified">غير موثق</option>
        </select>

        <button class="btn-filter" @click="showAdvancedFilters = !showAdvancedFilters">
          <i class="fas fa-sliders-h"></i>
          <span>فلاتر متقدمة</span>
        </button>
      </div>
    </div>

    <!-- الفلاتر المتقدمة -->
    <transition name="slide">
      <div v-if="showAdvancedFilters" class="advanced-filters">
        <div class="filter-row">
          <div class="filter-group">
            <label>تاريخ التسجيل من</label>
            <input type="date" v-model="dateFrom" class="filter-input" />
          </div>
          <div class="filter-group">
            <label>إلى</label>
            <input type="date" v-model="dateTo" class="filter-input" />
          </div>
        </div>

        <div class="filter-row">
          <div class="filter-group">
            <label>المدينة</label>
            <input
              type="text"
              v-model="cityFilter"
              placeholder="اسم المدينة"
              class="filter-input"
            />
          </div>
          <div class="filter-group">
            <label>آخر نشاط</label>
            <select v-model="lastActiveFilter" class="filter-select">
              <option value="">الكل</option>
              <option value="today">اليوم</option>
              <option value="week">آخر أسبوع</option>
              <option value="month">آخر شهر</option>
              <option value="inactive">غير نشط</option>
            </select>
          </div>
        </div>

        <div class="filter-actions">
          <button class="btn-apply" @click="applyAdvancedFilters">
            <i class="fas fa-check"></i> تطبيق الفلاتر
          </button>
          <button class="btn-reset" @click="resetAdvancedFilters">
            <i class="fas fa-undo"></i> إعادة تعيين
          </button>
        </div>
      </div>
    </transition>

    <!-- رأس الجدول مع الأدوات -->
    <div class="table-toolbar">
      <div class="table-title">
        <i class="fas fa-list-ul"></i>
        <h3>قائمة المستخدمين</h3>
        <span class="users-count">{{ filteredUsers.length }} مستخدم</span>
      </div>
      <div class="toolbar-actions">
        <button class="toolbar-btn" @click="refreshTable">
          <i class="fas fa-sync-alt"></i>
          <span>تحديث</span>
        </button>
        <button class="toolbar-btn" @click="toggleColumns">
          <i class="fas fa-columns"></i>
          <span>أعمدة</span>
        </button>
        <button class="toolbar-btn" @click="exportUsers">
          <i class="fas fa-file-export"></i>
          <span>تصدير</span>
        </button>
      </div>
    </div>

    <!-- منتقي الأعمدة -->
    <transition name="slide-down">
      <div v-if="showColumnsSelector" class="columns-selector">
        <div class="selector-title">
          <i class="fas fa-eye"></i>
          <span>إظهار/إخفاء الأعمدة</span>
        </div>
        <div class="columns-grid">
          <label v-for="column in columns" :key="column.key" class="column-checkbox">
            <input type="checkbox" v-model="column.visible" />
            <span class="checkbox-custom"></span>
            <span class="checkbox-label">{{ column.label }}</span>
          </label>
        </div>
      </div>
    </transition>

    <!-- جدول المستخدمين -->
    <div class="table-wrapper">
      <table class="users-table">
        <thead>
          <tr>
            <th v-if="columns.find((c) => c.key === 'select').visible" class="select-col">
              <label class="checkbox-container">
                <input type="checkbox" v-model="selectAll" @change="toggleSelectAll" />
                <span class="checkbox-custom"></span>
              </label>
            </th>
            <th
              v-for="column in visibleColumns"
              :key="column.key"
              :class="[column.key + '-col', { sortable: column.sortable }]"
              @click="column.sortable && sortBy(column.key)"
            >
              <div class="th-content">
                <i :class="column.icon"></i>
                <span>{{ column.label }}</span>
                <span v-if="sortKey === column.key" class="sort-indicator">
                  <i :class="sortOrder === 'asc' ? 'fas fa-arrow-up' : 'fas fa-arrow-down'"></i>
                </span>
              </div>
            </th>
            <th class="actions-col">الإجراءات</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="user in paginatedUsers"
            :key="user.id"
            class="user-row"
            :class="{
              selected: selectedUsers.includes(user.id),
              [user.status]: true,
            }"
            @click="toggleRowSelection(user.id, $event)"
          >
            <td v-if="columns.find((c) => c.key === 'select').visible" class="select-col">
              <label class="checkbox-container">
                <input
                  type="checkbox"
                  :checked="selectedUsers.includes(user.id)"
                  @change="toggleUserSelection(user.id)"
                  @click.stop
                />
                <span class="checkbox-custom"></span>
              </label>
            </td>

            <td v-if="columns.find((c) => c.key === 'avatar').visible" class="avatar-col">
              <div class="user-avatar-wrapper">
                <img :src="user.avatar" :alt="user.name" class="user-avatar" />
                <span class="online-status" :class="{ online: user.online }"></span>
              </div>
            </td>

            <td v-if="columns.find((c) => c.key === 'name').visible" class="name-col">
              <div class="user-info">
                <span class="user-fullname">{{ user.name }}</span>
                <span class="user-username">@{{ user.username }}</span>
              </div>
            </td>

            <td v-if="columns.find((c) => c.key === 'email').visible" class="email-col">
              <div class="email-info">
                <i class="fas fa-envelope"></i>
                <span>{{ user.email }}</span>
              </div>
            </td>

            <td v-if="columns.find((c) => c.key === 'role').visible" class="role-col">
              <span class="role-badge" :class="user.role">
                {{ getRoleText(user.role) }}
              </span>
            </td>

            <td v-if="columns.find((c) => c.key === 'status').visible" class="status-col">
              <span class="status-badge" :class="user.status">
                {{ getStatusText(user.status) }}
              </span>
            </td>

            <td v-if="columns.find((c) => c.key === 'verified').visible" class="verified-col">
              <span class="verified-badge" :class="{ verified: user.verified }">
                <i :class="user.verified ? 'fas fa-check-circle' : 'fas fa-times-circle'"></i>
                {{ user.verified ? 'موثق' : 'غير موثق' }}
              </span>
            </td>

            <td v-if="columns.find((c) => c.key === 'joined').visible" class="joined-col">
              <div class="joined-info">
                <i class="far fa-calendar-alt"></i>
                <span>{{ formatDate(user.joined) }}</span>
              </div>
            </td>

            <td v-if="columns.find((c) => c.key === 'lastActive').visible" class="last-active-col">
              <div class="last-active-info">
                <i class="far fa-clock"></i>
                <span>{{ getLastActiveText(user.lastActive) }}</span>
              </div>
            </td>

            <td v-if="columns.find((c) => c.key === 'orders').visible" class="orders-col">
              <span class="orders-count">{{ user.ordersCount || 0 }}</span>
            </td>

            <td class="actions-col">
              <div class="action-buttons">
                <button class="action-btn view" @click.stop="viewUser(user)" title="عرض التفاصيل">
                  <i class="fas fa-eye"></i>
                </button>
                <button class="action-btn edit" @click.stop="editUser(user)" title="تعديل">
                  <i class="fas fa-edit"></i>
                </button>
                <button
                  class="action-btn permissions"
                  @click.stop="managePermissions(user)"
                  title="الصلاحيات"
                >
                  <i class="fas fa-key"></i>
                </button>
                <div class="more-actions" @click.stop>
                  <button class="action-btn more" @click="toggleUserMenu(user.id)">
                    <i class="fas fa-ellipsis-v"></i>
                  </button>
                  <transition name="fade">
                    <div v-if="activeUserMenu === user.id" class="action-menu">
                      <button @click="updateUserStatus(user, 'active')">
                        <i class="fas fa-check-circle"></i> <span>تفعيل</span>
                      </button>
                      <button @click="updateUserStatus(user, 'inactive')">
                        <i class="fas fa-pause-circle"></i> <span>تعطيل</span>
                      </button>
                      <button @click="banUser(user)" class="text-danger">
                        <i class="fas fa-ban"></i> <span>حظر</span>
                      </button>
                      <button
                        v-if="user.status === 'banned'"
                        @click="unbanUser(user)"
                        class="text-success"
                      >
                        <i class="fas fa-check-circle"></i> <span>رفع الحظر</span>
                      </button>
                      <div class="menu-divider"></div>
                      <button @click="sendMessage(user)">
                        <i class="fas fa-envelope"></i> <span>إرسال رسالة</span>
                      </button>
                      <button @click="resetPassword(user)">
                        <i class="fas fa-key"></i> <span>إعادة تعيين كلمة المرور</span>
                      </button>
                      <div class="menu-divider"></div>
                      <button @click="confirmDelete(user)" class="text-danger">
                        <i class="fas fa-trash"></i> <span>حذف</span>
                      </button>
                    </div>
                  </transition>
                </div>
              </div>
            </td>
          </tr>

          <!-- حالة عدم وجود بيانات -->
          <tr v-if="paginatedUsers.length === 0" class="no-data-row">
            <td :colspan="visibleColumns.length + 2" class="no-data">
              <div class="no-data-content">
                <div class="no-data-icon">
                  <i class="fas fa-users"></i>
                  <i class="fas fa-search"></i>
                </div>
                <h4>لا يوجد مستخدمين</h4>
                <p>لم يتم العثور على مستخدمين يطابقون معايير البحث</p>
                <button class="btn-primary" @click="resetFilters">
                  <i class="fas fa-undo"></i> إعادة تعيين الفلاتر
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- شريط الإجراءات السفلية -->
    <div class="table-footer">
      <div v-if="selectedUsers.length > 0" class="selected-info">
        <i class="fas fa-check-circle"></i>
        <span>تم تحديد {{ selectedUsers.length }} مستخدم</span>
        <button class="clear-selection" @click="clearSelection">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div v-if="selectedUsers.length > 0" class="bulk-actions">
        <button class="bulk-btn" @click="bulkUpdateStatus('active')">
          <i class="fas fa-check-circle"></i> <span>تفعيل</span>
        </button>
        <button class="bulk-btn" @click="bulkUpdateStatus('inactive')">
          <i class="fas fa-pause-circle"></i> <span>تعطيل</span>
        </button>
        <button class="bulk-btn danger" @click="bulkUpdateStatus('banned')">
          <i class="fas fa-ban"></i> <span>حظر</span>
        </button>
        <button class="bulk-btn" @click="bulkSendMessage">
          <i class="fas fa-envelope"></i> <span>رسالة جماعية</span>
        </button>
      </div>

      <!-- Pagination -->
      <div class="pagination">
        <div class="pagination-info">
          عرض {{ (currentPage - 1) * itemsPerPage + 1 }} -
          {{ Math.min(currentPage * itemsPerPage, filteredUsers.length) }}
          من {{ filteredUsers.length }}
        </div>

        <div class="pagination-controls">
          <button class="page-btn" :disabled="currentPage === 1" @click="currentPage--">
            <i class="fas fa-chevron-right"></i>
          </button>

          <template v-for="page in displayedPages">
            <button
              v-if="page !== '...'"
              :key="page"
              class="page-btn"
              :class="{ active: currentPage === page }"
              @click="currentPage = page"
            >
              {{ page }}
            </button>
            <span v-else :key="page" class="page-dots">...</span>
          </template>

          <button class="page-btn" :disabled="currentPage === totalPages" @click="currentPage++">
            <i class="fas fa-chevron-left"></i>
          </button>
        </div>

        <select v-model="itemsPerPage" class="per-page-select">
          <option :value="5">5 لكل صفحة</option>
          <option :value="10">10 لكل صفحة</option>
          <option :value="25">25 لكل صفحة</option>
          <option :value="50">50 لكل صفحة</option>
          <option :value="100">100 لكل صفحة</option>
        </select>
      </div>
    </div>

    <!-- نافذة إضافة/تعديل مستخدم -->
    <transition name="modal">
      <div v-if="showUserModal" class="modal-overlay" @click.self="closeUserModal">
        <div class="modal-container">
          <div class="modal-header">
            <h2><i class="fas fa-user-edit"></i> {{ modalTitle }}</h2>
            <button class="close-modal" @click="closeUserModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <form @submit.prevent="saveUser" class="user-form">
              <div class="form-row">
                <div class="form-group">
                  <label>الاسم الكامل <span class="required">*</span></label>
                  <input type="text" v-model="userForm.name" required />
                </div>
                <div class="form-group">
                  <label>اسم المستخدم <span class="required">*</span></label>
                  <input type="text" v-model="userForm.username" required />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>البريد الإلكتروني <span class="required">*</span></label>
                  <input type="email" v-model="userForm.email" required />
                </div>
                <div class="form-group">
                  <label>رقم الهاتف</label>
                  <input type="tel" v-model="userForm.phone" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>الدور <span class="required">*</span></label>
                  <select v-model="userForm.role" required>
                    <option value="admin">مدير</option>
                    <option value="manager">مسؤول</option>
                    <option value="editor">محرر</option>
                    <option value="user">مستخدم عادي</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>الحالة</label>
                  <select v-model="userForm.status">
                    <option value="active">نشط</option>
                    <option value="inactive">غير نشط</option>
                    <option value="banned">محظور</option>
                  </select>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>المدينة</label>
                  <input type="text" v-model="userForm.city" />
                </div>
                <div class="form-group">
                  <label>العنوان</label>
                  <input type="text" v-model="userForm.address" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group checkbox-group">
                  <label class="checkbox-label">
                    <input type="checkbox" v-model="userForm.verified" />
                    <span class="checkbox-custom"></span>
                    <span>حساب موثق</span>
                  </label>
                </div>
              </div>

              <div v-if="!isEditing" class="form-row">
                <div class="form-group">
                  <label>كلمة المرور <span class="required">*</span></label>
                  <input type="password" v-model="userForm.password" required />
                </div>
                <div class="form-group">
                  <label>تأكيد كلمة المرور <span class="required">*</span></label>
                  <input type="password" v-model="userForm.passwordConfirm" required />
                </div>
              </div>

              <div class="form-actions">
                <button type="button" class="btn-cancel" @click="closeUserModal">إلغاء</button>
                <button type="submit" class="btn-save" :disabled="!isFormValid">
                  <i class="fas fa-save"></i> {{ isEditing ? 'تحديث' : 'إضافة' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>

    <!-- نافذة إدارة الصلاحيات -->
    <transition name="modal">
      <div v-if="showPermissionsModal" class="modal-overlay" @click.self="closePermissionsModal">
        <div class="modal-container permissions-modal">
          <div class="modal-header">
            <h2><i class="fas fa-key"></i> إدارة الصلاحيات - {{ selectedUser?.name }}</h2>
            <button class="close-modal" @click="closePermissionsModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <div class="permissions-section">
              <h3>صلاحيات الوصول</h3>
              <div class="permissions-grid">
                <label v-for="perm in permissions" :key="perm.id" class="permission-item">
                  <input type="checkbox" v-model="perm.enabled" />
                  <span class="permission-name">{{ perm.name }}</span>
                  <span class="permission-desc">{{ perm.description }}</span>
                </label>
              </div>
            </div>

            <div class="permissions-section">
              <h3>الوحدات المسموح بها</h3>
              <div class="modules-grid">
                <label v-for="module in modules" :key="module.id" class="module-item">
                  <input type="checkbox" v-model="module.enabled" />
                  <i :class="module.icon"></i>
                  <span>{{ module.name }}</span>
                </label>
              </div>
            </div>

            <div class="form-actions">
              <button class="btn-cancel" @click="closePermissionsModal">إلغاء</button>
              <button class="btn-save" @click="savePermissions">
                <i class="fas fa-save"></i> حفظ الصلاحيات
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- نافذة إرسال رسالة -->
    <transition name="modal">
      <div v-if="showMessageModal" class="modal-overlay" @click.self="closeMessageModal">
        <div class="modal-container message-modal">
          <div class="modal-header">
            <h2><i class="fas fa-envelope"></i> إرسال رسالة</h2>
            <button class="close-modal" @click="closeMessageModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <form @submit.prevent="sendMessageToUser">
              <div class="form-group">
                <label>إلى</label>
                <div class="recipients-list">
                  <span v-for="user in messageRecipients" :key="user.id" class="recipient-tag">
                    {{ user.name }}
                    <button @click="removeRecipient(user.id)"><i class="fas fa-times"></i></button>
                  </span>
                </div>
              </div>

              <div class="form-group">
                <label>الموضوع</label>
                <input type="text" v-model="messageSubject" required />
              </div>

              <div class="form-group">
                <label>الرسالة</label>
                <textarea v-model="messageContent" rows="5" required></textarea>
              </div>

              <div class="form-actions">
                <button type="button" class="btn-cancel" @click="closeMessageModal">إلغاء</button>
                <button type="submit" class="btn-save">
                  <i class="fas fa-paper-plane"></i> إرسال
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>

    <!-- نافذة تعديل المستخدم -->
    <transition name="modal">
      <div v-if="showEditModal" class="modal-overlay" @click.self="closeEditModal">
        <div class="modal-container">
          <div class="modal-header edit-header">
            <h2><i class="fas fa-user-edit"></i> تعديل بيانات المستخدم</h2>
            <button class="close-modal" @click="closeEditModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <form @submit.prevent="saveUserEdit" class="user-form">
              <div class="form-row">
                <div class="form-group">
                  <label>الاسم الكامل <span class="required">*</span></label>
                  <input type="text" v-model="editForm.name" required />
                </div>
                <div class="form-group">
                  <label>اسم المستخدم <span class="required">*</span></label>
                  <input type="text" v-model="editForm.username" required />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>البريد الإلكتروني <span class="required">*</span></label>
                  <input type="email" v-model="editForm.email" required />
                </div>
                <div class="form-group">
                  <label>رقم الهاتف</label>
                  <input type="tel" v-model="editForm.phone" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>الدور <span class="required">*</span></label>
                  <select v-model="editForm.role" required>
                    <option value="admin">مدير</option>
                    <option value="manager">مسؤول</option>
                    <option value="editor">محرر</option>
                    <option value="user">مستخدم عادي</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>الحالة</label>
                  <select v-model="editForm.status">
                    <option value="active">نشط</option>
                    <option value="inactive">غير نشط</option>
                    <option value="banned">محظور</option>
                  </select>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>المدينة</label>
                  <input type="text" v-model="editForm.city" />
                </div>
                <div class="form-group">
                  <label>العنوان</label>
                  <input type="text" v-model="editForm.address" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group checkbox-group">
                  <label class="checkbox-label">
                    <input type="checkbox" v-model="editForm.verified" />
                    <span class="checkbox-custom"></span>
                    <span>حساب موثق</span>
                  </label>
                </div>
              </div>

              <div class="form-actions">
                <button type="button" class="btn-cancel" @click="closeEditModal">إلغاء</button>
                <button type="submit" class="btn-save">
                  <i class="fas fa-save"></i> حفظ التغييرات
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>

    <!-- نافذة حظر المستخدم -->
    <transition name="modal">
      <div v-if="showBanModal" class="modal-overlay" @click.self="closeBanModal">
        <div class="modal-container ban-modal">
          <div class="modal-header ban-header">
            <h2><i class="fas fa-ban"></i> حظر المستخدم</h2>
            <button class="close-modal" @click="closeBanModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <div class="ban-icon">
              <i class="fas fa-user-slash"></i>
            </div>
            <p class="ban-warning">أنت على وشك حظر المستخدم</p>
            <p class="ban-user-name">"{{ userToBan?.name }}"</p>

            <div class="ban-reason">
              <label>سبب الحظر (اختياري)</label>
              <textarea v-model="banReason" rows="3" placeholder="أدخل سبب الحظر..."></textarea>
            </div>

            <div class="ban-options">
              <label class="ban-duration-label">مدة الحظر</label>
              <select v-model="banDuration" class="ban-duration-select">
                <option value="permanent">دائم</option>
                <option value="1day">يوم واحد</option>
                <option value="3days">3 أيام</option>
                <option value="1week">أسبوع</option>
                <option value="1month">شهر</option>
              </select>
            </div>

            <div class="ban-warning-message">
              <i class="fas fa-exclamation-triangle"></i>
              <span>المستخدم المحظور لن يتمكن من تسجيل الدخول أو الوصول إلى الموقع</span>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-cancel" @click="closeBanModal">إلغاء</button>
            <button class="btn-ban" @click="confirmBan">
              <i class="fas fa-ban"></i> تأكيد الحظر
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- نافذة تأكيد الحذف المتطورة -->
    <transition name="modal">
      <div v-if="showDeleteModal" class="modal-overlay" @click.self="closeDeleteModal">
        <div class="modal-container delete-modal">
          <div class="modal-header delete-header">
            <h2><i class="fas fa-trash-alt"></i> تأكيد الحذف</h2>
            <button class="close-modal" @click="closeDeleteModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <div class="delete-icon">
              <i class="fas fa-user-minus"></i>
            </div>
            <p>هل أنت متأكد من حذف المستخدم</p>
            <p class="delete-user-name">"{{ userToDelete?.name }}"؟</p>
            <p class="delete-warning">لا يمكن التراجع عن هذا الإجراء</p>

            <div class="delete-options">
              <label class="checkbox-label">
                <input type="checkbox" v-model="deletePermanently" />
                <span class="checkbox-custom"></span>
                <span>حذف نهائي (جميع بيانات المستخدم)</span>
              </label>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-cancel" @click="closeDeleteModal">إلغاء</button>
            <button class="btn-delete" @click="confirmDeleteUser">
              <i class="fas fa-trash"></i> تأكيد الحذف
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import { debounce } from 'lodash';

export default {
  name: 'UsersManager',
  data() {
    return {
      // إعدادات الجدول
      showColumnsSelector: false,
      selectedUsers: [],
      selectAll: false,
      columns: [
        {
          key: 'select',
          label: 'تحديد',
          visible: true,
          sortable: false,
          icon: 'fas fa-check-square',
        },
        { key: 'avatar', label: '', visible: true, sortable: false, icon: 'fas fa-user-circle' },
        { key: 'name', label: 'الاسم', visible: true, sortable: true, icon: 'fas fa-user' },
        {
          key: 'email',
          label: 'البريد الإلكتروني',
          visible: true,
          sortable: true,
          icon: 'fas fa-envelope',
        },
        { key: 'role', label: 'الدور', visible: true, sortable: true, icon: 'fas fa-shield-alt' },
        { key: 'status', label: 'الحالة', visible: true, sortable: true, icon: 'fas fa-circle' },
        {
          key: 'verified',
          label: 'توثيق',
          visible: true,
          sortable: true,
          icon: 'fas fa-check-circle',
        },
        {
          key: 'joined',
          label: 'تاريخ التسجيل',
          visible: true,
          sortable: true,
          icon: 'far fa-calendar-alt',
        },
        {
          key: 'lastActive',
          label: 'آخر نشاط',
          visible: true,
          sortable: true,
          icon: 'far fa-clock',
        },
        {
          key: 'orders',
          label: 'الطلبات',
          visible: false,
          sortable: true,
          icon: 'fas fa-shopping-cart',
        },
      ],

      // قائمة المستخدمين
      users: [
        {
          id: 1,
          name: 'أحمد محمد',
          username: 'ahmed_m',
          email: 'ahmed@example.com',
          phone: '0555123456',
          avatar: 'https://ui-avatars.com/api/?name=أحمد+محمد&background=d4af37&color=fff',
          role: 'admin',
          status: 'active',
          verified: true,
          online: true,
          joined: '2023-01-15T10:30:00',
          lastActive: '2024-03-18T09:15:00',
          city: 'الرياض',
          address: 'شارع الملك فهد',
          ordersCount: 45,
        },
        {
          id: 2,
          name: 'سارة أحمد',
          username: 'sara_a',
          email: 'sara@example.com',
          phone: '0555987654',
          avatar: 'https://ui-avatars.com/api/?name=سارة+أحمد&background=d4af37&color=fff',
          role: 'manager',
          status: 'active',
          verified: true,
          online: true,
          joined: '2023-03-20T14:20:00',
          lastActive: '2024-03-18T08:30:00',
          city: 'جدة',
          address: 'شارع التحلية',
          ordersCount: 23,
        },
        {
          id: 3,
          name: 'محمد علي',
          username: 'mohammed_a',
          email: 'mohammed@example.com',
          phone: '0555777888',
          avatar: 'https://ui-avatars.com/api/?name=محمد+علي&background=d4af37&color=fff',
          role: 'editor',
          status: 'active',
          verified: true,
          online: false,
          joined: '2023-06-10T09:45:00',
          lastActive: '2024-03-17T14:20:00',
          city: 'الدمام',
          address: 'شارع الأمير محمد',
          ordersCount: 12,
        },
        {
          id: 4,
          name: 'فاطمة عمر',
          username: 'fatima_o',
          email: 'fatima@example.com',
          phone: '0555666777',
          avatar: 'https://ui-avatars.com/api/?name=فاطمة+عمر&background=d4af37&color=fff',
          role: 'user',
          status: 'inactive',
          verified: false,
          online: false,
          joined: '2023-09-05T11:15:00',
          lastActive: '2024-03-10T16:45:00',
          city: 'مكة',
          address: 'شارع إبراهيم الخليل',
          ordersCount: 3,
        },
        {
          id: 5,
          name: 'خالد عبدالله',
          username: 'khaled_a',
          email: 'khaled@example.com',
          phone: '0555999000',
          avatar: 'https://ui-avatars.com/api/?name=خالد+عبدالله&background=d4af37&color=fff',
          role: 'user',
          status: 'banned',
          verified: false,
          online: false,
          joined: '2023-12-01T13:30:00',
          lastActive: '2024-03-01T10:00:00',
          city: 'الرياض',
          address: 'شارع العليا',
          ordersCount: 0,
        },
      ],

      // إحصائيات
      userStats: [
        {
          label: 'إجمالي المستخدمين',
          value: '1,543',
          icon: 'fas fa-users',
          color: '#d4af37',
          trend: 12,
        },
        {
          label: 'مستخدمين نشطين',
          value: '1,234',
          icon: 'fas fa-user-check',
          color: '#4CAF50',
          trend: 8,
        },
        {
          label: 'مستخدمين جدد',
          value: '156',
          icon: 'fas fa-user-plus',
          color: '#2196F3',
          trend: 15,
        },
        {
          label: 'مستخدمين محظورين',
          value: '23',
          icon: 'fas fa-user-slash',
          color: '#f44336',
          trend: -5,
        },
      ],

      // الفلاتر
      searchQuery: '',
      roleFilter: '',
      statusFilter: '',
      verifiedFilter: '',
      cityFilter: '',
      lastActiveFilter: '',
      dateFrom: '',
      dateTo: '',
      showAdvancedFilters: false,

      // الترتيب
      sortKey: 'joined',
      sortOrder: 'desc',

      // Pagination
      currentPage: 1,
      itemsPerPage: 10,

      // حالة النوافذ
      showUserModal: false,
      showPermissionsModal: false,
      showMessageModal: false,
      showDeleteModal: false,
      showEditModal: false,
      showBanModal: false,
      selectedUser: null,
      userToDelete: null,
      userToEdit: null,
      userToBan: null,
      activeUserMenu: null,
      isEditing: false,

      // بيانات الحظر
      banReason: '',
      banDuration: 'permanent',
      deletePermanently: false,

      // نموذج المستخدم
      userForm: {
        name: '',
        username: '',
        email: '',
        phone: '',
        role: 'user',
        status: 'active',
        verified: false,
        city: '',
        address: '',
        password: '',
        passwordConfirm: '',
      },

      // نموذج التعديل
      editForm: {
        name: '',
        username: '',
        email: '',
        phone: '',
        role: '',
        status: '',
        verified: false,
        city: '',
        address: '',
      },

      // الصلاحيات
      permissions: [
        {
          id: 1,
          name: 'إدارة المستخدمين',
          description: 'إنشاء، تعديل، حذف المستخدمين',
          enabled: false,
        },
        {
          id: 2,
          name: 'إدارة المنتجات',
          description: 'إضافة وتعديل وحذف المنتجات',
          enabled: false,
        },
        { id: 3, name: 'إدارة الطلبات', description: 'عرض وتعديل حالة الطلبات', enabled: false },
        { id: 4, name: 'إدارة التصاميم', description: 'إضافة وتعديل التصاميم', enabled: false },
        { id: 5, name: 'إدارة الإعدادات', description: 'تعديل إعدادات الموقع', enabled: false },
        {
          id: 6,
          name: 'عرض التقارير',
          description: 'الوصول إلى التقارير والإحصائيات',
          enabled: false,
        },
      ],

      // الوحدات
      modules: [
        { id: 1, name: 'لوحة التحكم', icon: 'fas fa-home', enabled: false },
        { id: 2, name: 'المنتجات', icon: 'fas fa-box', enabled: false },
        { id: 3, name: 'الطلبات', icon: 'fas fa-shopping-cart', enabled: false },
        { id: 4, name: 'المستخدمين', icon: 'fas fa-users', enabled: false },
        { id: 5, name: 'التصاميم', icon: 'fas fa-paint-brush', enabled: false },
        { id: 6, name: 'التقارير', icon: 'fas fa-chart-bar', enabled: false },
        { id: 7, name: 'الإعدادات', icon: 'fas fa-cog', enabled: false },
      ],

      // الرسائل
      messageRecipients: [],
      messageSubject: '',
      messageContent: '',
    };
  },

  computed: {
    // الأعمدة المرئية
    visibleColumns() {
      return this.columns.filter((c) => c.visible && c.key !== 'select');
    },

    // المستخدمين المفلترين
    filteredUsers() {
      return this.users.filter((user) => {
        const matchesSearch =
          !this.searchQuery ||
          user.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          user.username.toLowerCase().includes(this.searchQuery.toLowerCase());

        const matchesRole = !this.roleFilter || user.role === this.roleFilter;
        const matchesStatus = !this.statusFilter || user.status === this.statusFilter;
        const matchesVerified =
          !this.verifiedFilter ||
          (this.verifiedFilter === 'verified' ? user.verified : !user.verified);
        const matchesCity = !this.cityFilter || user.city?.includes(this.cityFilter);

        return matchesSearch && matchesRole && matchesStatus && matchesVerified && matchesCity;
      });
    },

    // المستخدمين المرتبين
    sortedUsers() {
      const sorted = [...this.filteredUsers];
      sorted.sort((a, b) => {
        let aVal = a[this.sortKey];
        let bVal = b[this.sortKey];

        if (this.sortKey === 'joined' || this.sortKey === 'lastActive') {
          return this.sortOrder === 'asc'
            ? new Date(aVal) - new Date(bVal)
            : new Date(bVal) - new Date(aVal);
        }

        if (this.sortKey === 'orders') {
          return this.sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
        }

        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();

        return this.sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      });
      return sorted;
    },

    // المستخدمين المعروضين
    paginatedUsers() {
      const start = (this.currentPage - 1) * this.itemsPerPage;
      const end = start + this.itemsPerPage;
      return this.sortedUsers.slice(start, end);
    },

    totalPages() {
      return Math.ceil(this.filteredUsers.length / this.itemsPerPage);
    },

    displayedPages() {
      const pages = [];
      const maxDisplayed = 5;
      let start = Math.max(1, this.currentPage - Math.floor(maxDisplayed / 2));
      let end = Math.min(this.totalPages, start + maxDisplayed - 1);

      if (end - start + 1 < maxDisplayed) {
        start = Math.max(1, end - maxDisplayed + 1);
      }

      for (let i = start; i <= end; i++) pages.push(i);
      return pages;
    },

    modalTitle() {
      return this.isEditing ? 'تعديل بيانات المستخدم' : 'إضافة مستخدم جديد';
    },

    isFormValid() {
      if (!this.userForm.name || !this.userForm.username || !this.userForm.email) return false;
      if (!this.isEditing) {
        return this.userForm.password && this.userForm.password === this.userForm.passwordConfirm;
      }
      return true;
    },
  },

  methods: {
    // تنسيق التواريخ
    formatDate(dateString) {
      if (!dateString) return '-';
      const date = new Date(dateString);
      return date.toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
    },

    getLastActiveText(dateString) {
      if (!dateString) return 'غير معروف';
      const lastActive = new Date(dateString);
      const now = new Date();
      const diffMs = now - lastActive;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'الآن';
      if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
      if (diffHours < 24) return `منذ ${diffHours} ساعة`;
      if (diffDays === 1) return 'أمس';
      return this.formatDate(dateString);
    },

    // ترجمة الحالات
    getRoleText(role) {
      const map = {
        admin: 'مدير',
        manager: 'مسؤول',
        editor: 'محرر',
        user: 'مستخدم',
      };
      return map[role] || role;
    },

    getStatusText(status) {
      const map = {
        active: 'نشط',
        inactive: 'غير نشط',
        banned: 'محظور',
      };
      return map[status] || status;
    },

    // تحديث الجدول
    refreshTable() {
      this.currentPage = 1;
      this.$forceUpdate();
    },

    toggleColumns() {
      this.showColumnsSelector = !this.showColumnsSelector;
    },

    toggleSelectAll() {
      if (this.selectAll) {
        this.selectedUsers = this.paginatedUsers.map((u) => u.id);
      } else {
        this.selectedUsers = [];
      }
    },

    toggleUserSelection(userId) {
      const index = this.selectedUsers.indexOf(userId);
      if (index === -1) {
        this.selectedUsers.push(userId);
      } else {
        this.selectedUsers.splice(index, 1);
      }
      this.selectAll = this.selectedUsers.length === this.paginatedUsers.length;
    },

    toggleRowSelection(userId, event) {
      if (event.target.type === 'checkbox' || event.target.closest('button')) return;
      this.toggleUserSelection(userId);
    },

    clearSelection() {
      this.selectedUsers = [];
      this.selectAll = false;
    },

    bulkUpdateStatus(status) {
      this.selectedUsers.forEach((userId) => {
        const user = this.users.find((u) => u.id === userId);
        if (user) user.status = status;
      });
      this.clearSelection();
    },

    bulkSendMessage() {
      this.messageRecipients = this.users.filter((u) => this.selectedUsers.includes(u.id));
      this.showMessageModal = true;
    },

    resetFilters() {
      this.searchQuery = '';
      this.roleFilter = '';
      this.statusFilter = '';
      this.verifiedFilter = '';
      this.cityFilter = '';
      this.lastActiveFilter = '';
      this.dateFrom = '';
      this.dateTo = '';
      this.showAdvancedFilters = false;
      this.currentPage = 1;
    },

    // بحث متأخر
    debouncedSearch: debounce(function () {
      this.currentPage = 1;
    }, 300),

    clearSearch() {
      this.searchQuery = '';
      this.currentPage = 1;
    },

    sortBy(key) {
      if (this.sortKey === key) {
        this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
      } else {
        this.sortKey = key;
        this.sortOrder = 'asc';
      }
    },

    applyAdvancedFilters() {
      this.showAdvancedFilters = false;
      this.currentPage = 1;
    },

    resetAdvancedFilters() {
      this.cityFilter = '';
      this.lastActiveFilter = '';
      this.dateFrom = '';
      this.dateTo = '';
    },

    // فتح نافذة المستخدم
    openUserModal() {
      this.isEditing = false;
      this.resetForm();
      this.showUserModal = true;
    },

    // editUser(user) {
    //   this.isEditing = true;
    //   this.selectedUser = user;
    //   this.userForm = {
    //     name: user.name,
    //     username: user.username,
    //     email: user.email,
    //     phone: user.phone || '',
    //     role: user.role,
    //     status: user.status,
    //     verified: user.verified,
    //     city: user.city || '',
    //     address: user.address || '',
    //     password: '',
    //     passwordConfirm: '',
    //   };
    //   this.showUserModal = true;
    // },

    closeUserModal() {
      this.showUserModal = false;
      this.resetForm();
    },

    resetForm() {
      this.userForm = {
        name: '',
        username: '',
        email: '',
        phone: '',
        role: 'user',
        status: 'active',
        verified: false,
        city: '',
        address: '',
        password: '',
        passwordConfirm: '',
      };
      this.selectedUser = null;
    },

    saveUser() {
      if (this.isEditing) {
        const index = this.users.findIndex((u) => u.id === this.selectedUser.id);
        if (index !== -1) {
          this.users[index] = {
            ...this.selectedUser,
            ...this.userForm,
            avatar: this.selectedUser.avatar,
          };
        }
      } else {
        const newUser = {
          id: this.users.length + 1,
          ...this.userForm,
          avatar: `https://ui-avatars.com/api/?name=${this.userForm.name}&background=d4af37&color=fff`,
          online: false,
          joined: new Date().toISOString(),
          lastActive: new Date().toISOString(),
          ordersCount: 0,
        };
        this.users.push(newUser);
      }
      this.closeUserModal();
    },

    // عرض المستخدم
    viewUser(user) {
      this.selectedUser = user;
      console.log('View user:', user);
    },

    // إدارة الصلاحيات
    managePermissions(user) {
      this.selectedUser = user;
      this.showPermissionsModal = true;
    },

    closePermissionsModal() {
      this.showPermissionsModal = false;
      this.selectedUser = null;
    },

    savePermissions() {
      console.log('Permissions saved');
      this.closePermissionsModal();
    },

    // تحديث حالة المستخدم
    updateUserStatus(user, status) {
      user.status = status;
      this.activeUserMenu = null;
    },

    toggleUserMenu(userId) {
      this.activeUserMenu = this.activeUserMenu === userId ? null : userId;
    },

    // إرسال رسالة
    sendMessage(user) {
      this.messageRecipients = [user];
      this.showMessageModal = true;
    },

    closeMessageModal() {
      this.showMessageModal = false;
      this.messageRecipients = [];
      this.messageSubject = '';
      this.messageContent = '';
    },

    removeRecipient(userId) {
      this.messageRecipients = this.messageRecipients.filter((r) => r.id !== userId);
      if (this.messageRecipients.length === 0) this.closeMessageModal();
    },

    sendMessageToUser() {
      console.log('Message sent to:', this.messageRecipients);
      alert('تم إرسال الرسالة بنجاح');
      this.closeMessageModal();
    },

    // إعادة تعيين كلمة المرور
    resetPassword(user) {
      console.log('Reset password for:', user);
      alert(`تم إرسال رابط إعادة تعيين كلمة المرور إلى ${user.email}`);
    },

    // ===== دوال التعديل الجديدة =====
    editUser(user) {
      this.userToEdit = user;
      this.editForm = {
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        status: user.status,
        verified: user.verified,
        city: user.city || '',
        address: user.address || '',
      };
      this.showEditModal = true;
    },

    closeEditModal() {
      this.showEditModal = false;
      this.userToEdit = null;
      this.editForm = {
        name: '',
        username: '',
        email: '',
        phone: '',
        role: '',
        status: '',
        verified: false,
        city: '',
        address: '',
      };
    },

    saveUserEdit() {
      if (this.userToEdit) {
        Object.assign(this.userToEdit, this.editForm);
        alert(`✅ تم تحديث بيانات المستخدم ${this.userToEdit.name} بنجاح`);
        this.closeEditModal();
      }
    },

    // ===== دوال الحظر =====
    banUser(user) {
      this.userToBan = user;
      this.banReason = '';
      this.banDuration = 'permanent';
      this.showBanModal = true;
    },

    closeBanModal() {
      this.showBanModal = false;
      this.userToBan = null;
      this.banReason = '';
      this.banDuration = 'permanent';
    },

    confirmBan() {
      if (this.userToBan) {
        this.userToBan.status = 'banned';
        this.userToBan.banReason = this.banReason || 'لم يتم تحديد سبب';
        this.userToBan.banDuration = this.banDuration;
        this.userToBan.bannedAt = new Date().toISOString();
        alert(`⛔ تم حظر المستخدم ${this.userToBan.name} بنجاح`);
        this.closeBanModal();
      }
    },

    // ===== دوال رفع الحظر =====
    unbanUser(user) {
      if (confirm(`هل أنت متأكد من إلغاء حظر المستخدم ${user.name}؟`)) {
        user.status = 'active';
        delete user.banReason;
        delete user.banDuration;
        delete user.bannedAt;
        alert(`✅ تم إلغاء حظر المستخدم ${user.name} بنجاح`);
      }
    },

    // ===== دوال الحذف المتطورة =====
    confirmDelete(user) {
      this.userToDelete = user;
      this.deletePermanently = false;
      this.showDeleteModal = true;
    },

    closeDeleteModal() {
      this.showDeleteModal = false;
      this.userToDelete = null;
      this.deletePermanently = false;
    },

    confirmDeleteUser() {
      if (this.userToDelete) {
        if (this.deletePermanently) {
          this.users = this.users.filter((u) => u.id !== this.userToDelete.id);
          alert(`✅ تم حذف المستخدم ${this.userToDelete.name} نهائياً`);
        } else {
          this.userToDelete.status = 'deleted';
          alert(`✅ تم تعطيل المستخدم ${this.userToDelete.name}`);
        }
        this.closeDeleteModal();
      }
    },

    // تصدير المستخدمين
    exportUsers() {
      const data = this.filteredUsers.map((u) => ({
        الاسم: u.name,
        'البريد الإلكتروني': u.email,
        الدور: this.getRoleText(u.role),
        الحالة: this.getStatusText(u.status),
        'تاريخ التسجيل': this.formatDate(u.joined),
        'آخر نشاط': this.getLastActiveText(u.lastActive),
      }));
      console.log('Export data:', data);
      alert('تم تصدير بيانات المستخدمين بنجاح');
    },
  },

  watch: {
    searchQuery() {
      this.currentPage = 1;
    },
    roleFilter() {
      this.currentPage = 1;
    },
    statusFilter() {
      this.currentPage = 1;
    },
    verifiedFilter() {
      this.currentPage = 1;
    },
  },
};
</script>

<style scoped>
@import '@/assets/theme.css';

.users-manager {
  padding: 25px;
  min-height: 100vh;
  background: var(--bg-primary);
  animation: fadeIn 0.5s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ===== رأس الصفحة ===== */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
  background: var(--bg-card);
  padding: 25px 30px;
  border-radius: 24px;
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-md);
}

.header-title h1 {
  font-size: 2rem;
  color: white;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-icon {
  color: var(--gold-1);
  font-size: 2rem;
  animation: iconPulse 2s ease infinite;
}

@keyframes iconPulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

.header-subtitle {
  color: var(--text-dim);
  font-size: 0.95rem;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.btn-primary,
.btn-export {
  padding: 14px 28px;
  border: none;
  border-radius: 16px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: var(--transition-smooth);
  position: relative;
  overflow: hidden;
}

.btn-primary {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  box-shadow: var(--shadow-gold);
}

.btn-export {
  background: var(--bg-card);
  color: var(--gold-1);
  border: 1px solid var(--border-light);
}

.btn-primary:hover,
.btn-export:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-gold-strong);
}

/* ===== بطاقات الإحصائيات ===== */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 25px;
}

.stat-card {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
  border: 1px solid var(--border-light);
  transition: var(--transition-smooth);
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(212, 175, 55, 0.1) 0%, transparent 70%);
  animation: rotate 10s linear infinite;
  pointer-events: none;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.stat-card:hover {
  transform: translateY(-5px);
  border-color: var(--gold-1);
  box-shadow: var(--shadow-gold);
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.8rem;
  position: relative;
  z-index: 1;
}

.stat-content {
  flex: 1;
  position: relative;
  z-index: 1;
}

.stat-value {
  display: block;
  font-size: 1.8rem;
  font-weight: 700;
  color: white;
  margin-bottom: 5px;
}

.stat-label {
  color: var(--text-dim);
  font-size: 0.9rem;
}

.stat-trend {
  position: absolute;
  top: 15px;
  left: 15px;
  padding: 4px 8px;
  border-radius: 30px;
  font-size: 0.8rem;
  font-weight: 600;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
}

.stat-trend.up {
  color: var(--success);
}
.stat-trend.down {
  color: var(--danger);
}

/* ===== شريط الفلاتر ===== */
.filters-section {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 20px;
  margin-bottom: 20px;
  border: 1px solid var(--border-light);
}

.search-wrapper {
  position: relative;
  margin-bottom: 15px;
}

.search-icon {
  position: absolute;
  right: 15px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
  z-index: 1;
}

.search-input {
  width: 100%;
  padding: 15px 45px 15px 15px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 16px;
  color: white;
  font-size: 1rem;
  transition: var(--transition-smooth);
}

.search-input:focus {
  outline: none;
  border-color: var(--gold-1);
  box-shadow: var(--shadow-gold);
}

.clear-search {
  position: absolute;
  left: 15px;
  top: 50%;
  transform: translateY(-50%);
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  transition: color 0.3s;
}

.clear-search:hover {
  color: var(--danger);
}

.filters-wrapper {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.filter-select {
  flex: 1;
  min-width: 150px;
  padding: 12px 15px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 14px;
  color: var(--text-secondary);
  font-size: 0.95rem;
  cursor: pointer;
  transition: var(--transition-smooth);
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23d4af37' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: left 15px center;
  padding-left: 40px;
}

.filter-select:focus {
  outline: none;
  border-color: var(--gold-1);
  box-shadow: var(--shadow-gold);
}

.btn-filter {
  padding: 12px 25px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 14px;
  color: var(--gold-1);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: var(--transition-smooth);
}

.btn-filter:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-color: transparent;
}

/* ===== الفلاتر المتقدمة ===== */
.advanced-filters {
  margin-top: 20px;
  padding: 20px;
  background: var(--bg-primary);
  border-radius: 16px;
  border: 1px solid var(--border-light);
  animation: slideDown 0.3s ease;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.filter-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.filter-group {
  display: flex;
  flex-direction: column;
}

.filter-group label {
  color: var(--text-dim);
  margin-bottom: 5px;
  font-size: 0.9rem;
}

.filter-input {
  padding: 10px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
}

.filter-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.btn-apply,
.btn-reset {
  padding: 10px 20px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 5px;
  transition: var(--transition-smooth);
}

.btn-apply {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

.btn-reset {
  background: var(--bg-card);
  color: var(--text-secondary);
  border: 1px solid var(--border-light);
}

.btn-apply:hover,
.btn-reset:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

/* ===== رأس الجدول ===== */
.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 0 10px;
}

.table-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.table-title i {
  color: var(--gold-1);
  font-size: 1.3rem;
}

.table-title h3 {
  color: white;
  font-size: 1.1rem;
  font-weight: 600;
}

.users-count {
  background: linear-gradient(135deg, var(--gold-1) 0%, var(--gold-light) 100%);
  color: var(--bg-deep);
  padding: 4px 12px;
  border-radius: 30px;
  font-size: 0.8rem;
  font-weight: 700;
}

.toolbar-actions {
  display: flex;
  gap: 8px;
}

.toolbar-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: var(--transition-smooth);
}

.toolbar-btn:hover {
  background: var(--bg-card);
  color: var(--gold-1);
  border-color: var(--gold-1);
  transform: translateY(-2px);
}

/* ===== منتقي الأعمدة ===== */
.columns-selector {
  padding: 20px;
  background: var(--bg-primary);
  border-radius: 16px;
  margin: 0 20px 20px 20px;
  border: 1px solid var(--border-light);
}

.selector-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--gold-1);
  margin-bottom: 15px;
  font-weight: 600;
}

.columns-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 15px;
}

.column-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: var(--text-secondary);
  transition: color 0.3s;
}

.column-checkbox:hover {
  color: var(--gold-1);
}

.column-checkbox input[type='checkbox'] {
  display: none;
}

.checkbox-custom {
  width: 18px;
  height: 18px;
  border: 2px solid var(--border-light);
  border-radius: 5px;
  position: relative;
  transition: var(--transition-smooth);
}

.column-checkbox input:checked + .checkbox-custom {
  background: var(--gold-gradient);
  border-color: transparent;
}

.column-checkbox input:checked + .checkbox-custom::after {
  content: '✓';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: var(--bg-deep);
  font-size: 0.7rem;
  font-weight: 700;
}

/* ===== الجدول الرئيسي ===== */
.table-wrapper {
  background: var(--bg-card);
  border-radius: 20px;
  border: 1px solid var(--border-light);
  overflow-x: auto;
  margin-bottom: 20px;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1200px;
}

/* رأس الجدول */
.users-table thead tr {
  background: var(--bg-sidebar);
  border-bottom: 2px solid var(--gold-1);
}

.users-table th {
  padding: 16px 12px;
  color: var(--text-primary);
  font-weight: 600;
  font-size: 0.9rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  white-space: nowrap;
  text-align: right;
  cursor: pointer;
  transition: background 0.3s;
}

.users-table th:hover {
  background: var(--bg-primary);
}

.th-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

.th-content i {
  color: var(--gold-1);
  font-size: 0.9rem;
}

.sort-indicator i {
  color: var(--gold-1);
  animation: bounce 0.5s ease;
}

@keyframes bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-2px);
  }
}

/* عرض الأعمدة */
.select-col {
  width: 50px;
  text-align: center;
}
.avatar-col {
  width: 60px;
}
.name-col {
  min-width: 150px;
}
.email-col {
  min-width: 200px;
}
.role-col {
  width: 100px;
}
.status-col {
  width: 100px;
}
.verified-col {
  width: 100px;
}
.joined-col {
  width: 120px;
}
.last-active-col {
  width: 120px;
}
.orders-col {
  width: 80px;
  text-align: center;
}
.actions-col {
  width: 150px;
}

/* صفوف الجدول */
.users-table tbody tr {
  border-bottom: 1px solid var(--border-light);
  transition: var(--transition-smooth);
  cursor: pointer;
}

.users-table tbody tr:hover {
  background: var(--bg-primary);
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

.users-table tbody tr.selected {
  background: linear-gradient(135deg, var(--bg-card), rgba(212, 175, 55, 0.15));
  border-right: 4px solid var(--gold-1);
}

.users-table tbody tr.active {
  border-right: 4px solid #4caf50;
}
.users-table tbody tr.inactive {
  border-right: 4px solid #ff9800;
}
.users-table tbody tr.banned {
  border-right: 4px solid #f44336;
  opacity: 0.8;
}

.users-table td {
  padding: 15px 12px;
  color: var(--text-secondary);
  vertical-align: middle;
}

/* عمود الاختيار */
.checkbox-container {
  display: inline-block;
  cursor: pointer;
}

.checkbox-container input {
  display: none;
}

/* عمود الصورة */
.user-avatar-wrapper {
  position: relative;
  width: 40px;
  height: 40px;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid var(--gold-1);
  transition: var(--transition-smooth);
}

.user-row:hover .user-avatar {
  transform: scale(1.1);
}

.online-status {
  position: absolute;
  bottom: 2px;
  right: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ccc;
  border: 2px solid var(--bg-card);
}

.online-status.online {
  background: #4caf50;
  box-shadow: 0 0 10px #4caf50;
}

/* عمود الاسم */
.user-info {
  display: flex;
  flex-direction: column;
}

.user-fullname {
  color: white;
  font-weight: 600;
  font-size: 0.95rem;
  margin-bottom: 3px;
}

.user-username {
  color: var(--gold-1);
  font-size: 0.8rem;
}

/* عمود البريد */
.email-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.email-info i {
  color: var(--gold-1);
  font-size: 0.9rem;
  width: 16px;
}

/* عمود الدور */
.role-badge {
  padding: 5px 12px;
  border-radius: 30px;
  font-size: 0.8rem;
  font-weight: 600;
  display: inline-block;
}

.role-badge.admin {
  background: rgba(212, 175, 55, 0.2);
  color: var(--gold-1);
  border: 1px solid var(--gold-1);
}

.role-badge.manager {
  background: rgba(33, 150, 243, 0.2);
  color: #2196f3;
  border: 1px solid #2196f3;
}

.role-badge.editor {
  background: rgba(156, 39, 176, 0.2);
  color: #9c27b0;
  border: 1px solid #9c27b0;
}

.role-badge.user {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
  border: 1px solid #4caf50;
}

/* عمود الحالة */
.status-badge {
  padding: 5px 12px;
  border-radius: 30px;
  font-size: 0.8rem;
  font-weight: 600;
  display: inline-block;
}

.status-badge.active {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
  border: 1px solid #4caf50;
}

.status-badge.inactive {
  background: rgba(255, 152, 0, 0.2);
  color: #ff9800;
  border: 1px solid #ff9800;
}

.status-badge.banned {
  background: rgba(244, 67, 54, 0.2);
  color: #f44336;
  border: 1px solid #f44336;
}

/* عمود التوثيق */
.verified-badge {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.8rem;
}

.verified-badge.verified i {
  color: #4caf50;
}

.verified-badge i {
  color: #f44336;
}

/* عمود تاريخ التسجيل */
.joined-info,
.last-active-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.joined-info i,
.last-active-info i {
  color: var(--gold-1);
  font-size: 0.9rem;
  width: 16px;
}

/* عمود عدد الطلبات */
.orders-col {
  font-weight: 600;
  color: white;
}

/* أزرار الإجراءات */
.action-buttons {
  position: relative;
  display: flex;
  gap: 5px;
}

.action-btn {
  width: 35px;
  height: 35px;
  border-radius: 8px;
  border: none;
  background: var(--bg-primary);
  color: var(--text-dim);
  cursor: pointer;
  transition: var(--transition-smooth);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.action-btn::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.3) 0%, transparent 70%);
  transform: translate(-50%, -50%);
  transition: width 0.3s, height 0.3s;
  border-radius: 50%;
}

.action-btn:hover::before {
  width: 70px;
  height: 70px;
}

.action-btn.view:hover {
  background: #2196f3;
  color: white;
}
.action-btn.edit:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}
.action-btn.permissions:hover {
  background: #9c27b0;
  color: white;
}
.action-btn.more:hover {
  background: #ff9800;
  color: white;
}

.more-actions {
  position: relative;
}

.action-menu {
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 180px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  padding: 8px;
  box-shadow: var(--shadow-lg), var(--shadow-gold);
  z-index: 100;
  animation: menuSlide 0.2s ease;
}

@keyframes menuSlide {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.action-menu button {
  width: 100%;
  padding: 10px 12px;
  background: transparent;
  border: none;
  color: var(--text-secondary);
  text-align: right;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: var(--transition-smooth);
}

.action-menu button:hover {
  background: var(--bg-primary);
  color: var(--gold-1);
}

.action-menu .text-danger:hover {
  color: var(--danger);
}

.action-menu .text-success:hover {
  color: #4caf50;
}

.menu-divider {
  height: 1px;
  background: var(--border-light);
  margin: 8px 0;
}

/* شريط الإجراءات السفلية */
.table-footer {
  padding: 20px;
  border-top: 1px solid var(--border-light);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
}

.selected-info {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 15px;
  background: var(--bg-primary);
  border-radius: 40px;
  color: var(--gold-1);
}

.selected-info i {
  font-size: 1.1rem;
}

.clear-selection {
  width: 25px;
  height: 25px;
  border-radius: 50%;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  color: var(--text-dim);
  cursor: pointer;
  transition: var(--transition-smooth);
}

.clear-selection:hover {
  background: var(--danger);
  color: white;
  border-color: transparent;
}

.bulk-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.bulk-btn {
  padding: 8px 16px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 40px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: var(--transition-smooth);
  display: flex;
  align-items: center;
  gap: 8px;
}

.bulk-btn:hover {
  background: var(--bg-card);
  color: var(--gold-1);
  border-color: var(--gold-1);
}

.bulk-btn.danger:hover {
  background: var(--danger);
  color: white;
  border-color: transparent;
}

/* ===== Pagination ===== */
.pagination {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.pagination-info {
  color: var(--text-dim);
  font-size: 0.9rem;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 5px;
}

.page-btn {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid var(--border-light);
  background: var(--bg-card);
  color: var(--text-secondary);
  cursor: pointer;
  transition: var(--transition-smooth);
  display: flex;
  align-items: center;
  justify-content: center;
}

.page-btn:hover:not(:disabled) {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-color: transparent;
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

.page-btn.active {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-color: transparent;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-dots {
  color: var(--text-dim);
  padding: 0 5px;
}

.per-page-select {
  padding: 8px 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 8px;
  color: white;
  cursor: pointer;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23d4af37' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: left 10px center;
  appearance: none;
  padding-left: 35px;
}

/* حالة عدم وجود بيانات */
.no-data-row td {
  padding: 60px 20px;
}

.no-data-content {
  text-align: center;
  color: var(--text-dim);
}

.no-data-icon {
  position: relative;
  width: 120px;
  height: 120px;
  margin: 0 auto 20px;
  filter: drop-shadow(0 0 20px rgba(212, 175, 55, 0.3));
}

.no-data-icon i {
  position: absolute;
  font-size: 4rem;
  color: var(--border-light);
}

.no-data-icon i:first-child {
  top: 0;
  left: 0;
  animation: floatIcon 3s ease infinite;
}

.no-data-icon i:last-child {
  bottom: 0;
  right: 0;
  font-size: 2rem;
  animation: floatIcon 3s ease infinite reverse;
}

@keyframes floatIcon {
  0%,
  100% {
    transform: translate(0, 0);
  }
  50% {
    transform: translate(-10px, -10px);
  }
}

.no-data-content h4 {
  color: white;
  font-size: 1.3rem;
  margin-bottom: 10px;
}

.no-data-content p {
  margin-bottom: 20px;
}

/* ===== النوافذ المنبثقة ===== */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease;
}

.modal-container {
  background: var(--bg-card);
  border-radius: 24px;
  width: 90%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  border: 1px solid var(--border-glow);
  box-shadow: var(--shadow-xl), var(--shadow-gold-strong);
  animation: modalSlideUp 0.4s ease;
}

.permissions-modal,
.message-modal {
  max-width: 700px;
}

.delete-modal {
  max-width: 400px;
}

.ban-modal {
  max-width: 450px;
}

@keyframes modalSlideUp {
  from {
    opacity: 0;
    transform: translateY(50px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  padding: 20px 25px;
  border-bottom: 1px solid var(--border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--bg-sidebar);
  border-radius: 24px 24px 0 0;
}

.modal-header h2 {
  color: white;
  font-size: 1.3rem;
  display: flex;
  align-items: center;
  gap: 10px;
}

.modal-header.edit-header {
  background: linear-gradient(135deg, var(--gold-1), var(--gold-light));
}

.modal-header.ban-header {
  background: linear-gradient(135deg, #f44336, #d32f2f);
}

.modal-header.delete-header {
  background: linear-gradient(135deg, #f44336, #d32f2f);
}

.close-modal {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  color: var(--text-dim);
  cursor: pointer;
  transition: var(--transition-smooth);
}

.close-modal:hover {
  background: var(--danger);
  color: white;
  border-color: transparent;
  transform: rotate(90deg);
}

.modal-body {
  padding: 25px;
}

.modal-footer {
  padding: 20px 25px;
  border-top: 1px solid var(--border-light);
  display: flex;
  justify-content: flex-end;
  gap: 15px;
}

/* ===== أنماط نافذة الحظر ===== */
.ban-icon {
  text-align: center;
  font-size: 4rem;
  color: #f44336;
  margin-bottom: 20px;
  animation: shake 0.5s ease;
}

.ban-warning {
  text-align: center;
  color: var(--text-secondary);
  font-size: 1.1rem;
  margin-bottom: 5px;
}

.ban-user-name {
  text-align: center;
  font-size: 1.3rem;
  font-weight: 700;
  color: white;
  margin: 10px 0;
}

.ban-reason {
  margin: 20px 0;
}

.ban-reason label {
  display: block;
  color: var(--text-dim);
  margin-bottom: 8px;
}

.ban-reason textarea {
  width: 100%;
  padding: 12px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
  resize: vertical;
}

.ban-options {
  margin: 20px 0;
}

.ban-duration-label {
  display: block;
  color: var(--text-dim);
  margin-bottom: 8px;
}

.ban-duration-select {
  width: 100%;
  padding: 12px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
}

.ban-warning-message {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: rgba(244, 67, 54, 0.1);
  border: 1px solid #f44336;
  border-radius: 10px;
  color: #f44336;
  margin-top: 20px;
}

.btn-ban {
  padding: 12px 24px;
  background: #f44336;
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: var(--transition-smooth);
}

.btn-ban:hover {
  transform: translateY(-2px);
  box-shadow: 0 0 20px rgba(244, 67, 54, 0.5);
}

/* ===== أنماط نافذة الحذف ===== */
.delete-icon {
  text-align: center;
  font-size: 4rem;
  color: #f44336;
  margin-bottom: 20px;
  animation: shake 0.5s ease;
}

.delete-options {
  margin-top: 20px;
  padding: 15px;
  background: var(--bg-primary);
  border-radius: 10px;
}

@keyframes shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-10px);
  }
  75% {
    transform: translateX(10px);
  }
}

.delete-modal p {
  text-align: center;
  color: var(--text-secondary);
  margin-bottom: 5px;
}

.delete-user-name {
  font-size: 1.2rem;
  font-weight: 700;
  color: white !important;
  margin: 10px 0;
}

.delete-warning {
  color: var(--danger) !important;
  font-size: 0.9rem;
  margin-top: 15px;
}

.btn-delete {
  padding: 12px 24px;
  background: var(--danger);
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: var(--transition-smooth);
}

.btn-delete:hover {
  transform: translateY(-2px);
  box-shadow: var(--danger-glow);
}

/* ===== نموذج المستخدم ===== */
.user-form .form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group label {
  color: var(--text-dim);
  margin-bottom: 8px;
  font-size: 0.9rem;
}

.required {
  color: var(--danger);
}

.form-group input,
.form-group select {
  padding: 12px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
  font-size: 0.95rem;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: var(--gold-1);
  box-shadow: var(--shadow-gold);
}

.checkbox-group {
  flex-direction: row;
  align-items: center;
  gap: 10px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.checkbox-label input[type='checkbox'] {
  display: none;
}

/* ===== نافذة الصلاحيات ===== */
.permissions-section {
  margin-bottom: 30px;
}

.permissions-section h3 {
  color: var(--gold-1);
  font-size: 1.1rem;
  margin-bottom: 15px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-light);
}

.permissions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 15px;
}

.permission-item {
  display: flex;
  flex-direction: column;
  padding: 15px;
  background: var(--bg-primary);
  border-radius: 12px;
  border: 1px solid var(--border-light);
  cursor: pointer;
  transition: var(--transition-smooth);
}

.permission-item:hover {
  border-color: var(--gold-1);
  box-shadow: var(--shadow-gold);
}

.permission-item input[type='checkbox'] {
  margin-bottom: 10px;
  width: 18px;
  height: 18px;
  accent-color: var(--gold-1);
}

.permission-name {
  color: white;
  font-weight: 600;
  margin-bottom: 5px;
}

.permission-desc {
  color: var(--text-dim);
  font-size: 0.8rem;
}

.modules-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 15px;
}

.module-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: var(--bg-primary);
  border-radius: 10px;
  border: 1px solid var(--border-light);
  cursor: pointer;
  transition: var(--transition-smooth);
}

.module-item:hover {
  border-color: var(--gold-1);
  background: rgba(212, 175, 55, 0.1);
}

.module-item input[type='checkbox'] {
  width: 16px;
  height: 16px;
  accent-color: var(--gold-1);
}

.module-item i {
  color: var(--gold-1);
}

/* ===== نافذة الرسالة ===== */
.recipients-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px;
  background: var(--bg-primary);
  border-radius: 10px;
  border: 1px solid var(--border-light);
}

.recipient-tag {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
}

.recipient-tag button {
  background: transparent;
  border: none;
  color: var(--bg-deep);
  cursor: pointer;
  font-size: 0.8rem;
  padding: 0 2px;
}

.message-modal textarea {
  width: 100%;
  padding: 12px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
  resize: vertical;
}

/* ===== أزرار النموذج ===== */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 25px;
}

.btn-cancel,
.btn-save {
  padding: 12px 24px;
  border: none;
  border-radius: 10px;
  font-size: 0.95rem;
  cursor: pointer;
  transition: var(--transition-smooth);
}

.btn-cancel {
  background: var(--bg-primary);
  color: var(--text-secondary);
  border: 1px solid var(--border-light);
}

.btn-save {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  font-weight: 600;
}

.btn-cancel:hover,
.btn-save:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

.btn-save:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ===== تأثيرات ===== */
.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s;
}
.slide-enter {
  opacity: 0;
  transform: translateY(-20px);
}
.slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}
.modal-enter {
  opacity: 0;
  transform: scale(0.9);
}
.modal-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
}
.slide-down-enter,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter,
.fade-leave-to {
  opacity: 0;
}

/* ===== استجابة ===== */
@media (max-width: 992px) {
  .filters-wrapper {
    flex-direction: column;
  }
  .filter-select {
    width: 100%;
  }
  .filter-row {
    grid-template-columns: 1fr;
  }
  .user-form .form-row {
    grid-template-columns: 1fr;
  }
  .permissions-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 15px;
    text-align: center;
  }
  .header-title h1 {
    font-size: 1.6rem;
    justify-content: center;
  }
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
  }
  .table-toolbar {
    flex-direction: column;
    gap: 10px;
  }
  .toolbar-actions {
    width: 100%;
    justify-content: center;
  }
  .bulk-actions {
    flex-wrap: wrap;
  }
  .bulk-btn {
    flex: 1;
    min-width: 100px;
  }
  .modules-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .users-manager {
    padding: 15px;
  }
  .stats-cards {
    grid-template-columns: 1fr;
  }
  .modal-container {
    width: 95%;
  }
  .pagination {
    flex-direction: column;
    align-items: stretch;
  }
  .pagination-controls {
    justify-content: center;
  }
  .per-page-select {
    width: 100%;
  }
  .modules-grid {
    grid-template-columns: 1fr;
  }
}
</style>
