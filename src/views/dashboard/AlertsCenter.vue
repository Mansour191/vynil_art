<template>
  <div class="alerts-center-page">
    <!-- رأس الصفحة -->
    <div class="page-header">
      <div class="header-title">
        <h1>
          <i class="fas fa-bell header-icon"></i>
          مركز التنبيهات
        </h1>
        <p class="header-subtitle">إدارة ومتابعة جميع تنبيهات النظام</p>
      </div>
      <div class="header-actions">
        <button class="btn-mark-read" @click="markAllAsRead" :disabled="unreadCount === 0">
          <i class="fas fa-check-double"></i>
          <span>تحديد الكل كمقروء</span>
        </button>
        <button class="btn-refresh" @click="refreshAlerts">
          <i class="fas fa-sync-alt"></i>
          <span>تحديث</span>
        </button>
      </div>
    </div>

    <!-- إحصائيات التنبيهات -->
    <div class="alerts-stats">
      <div class="stat-card">
        <div class="stat-icon total">
          <i class="fas fa-bell"></i>
        </div>
        <div class="stat-content">
          <span class="stat-value">{{ alerts.length }}</span>
          <span class="stat-label">إجمالي التنبيهات</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon unread">
          <i class="fas fa-envelope"></i>
        </div>
        <div class="stat-content">
          <span class="stat-value">{{ unreadCount }}</span>
          <span class="stat-label">غير مقروء</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon high">
          <i class="fas fa-exclamation-triangle"></i>
        </div>
        <div class="stat-content">
          <span class="stat-value">{{ highCount }}</span>
          <span class="stat-label">عالية الأهمية</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon resolved">
          <i class="fas fa-check-circle"></i>
        </div>
        <div class="stat-content">
          <span class="stat-value">{{ resolvedCount }}</span>
          <span class="stat-label">تمت المعالجة</span>
        </div>
      </div>
    </div>

    <!-- فلاتر وبحث -->
    <div class="filters-section">
      <div class="search-box">
        <i class="fas fa-search"></i>
        <input type="text" v-model="searchQuery" placeholder="بحث في التنبيهات..." />
      </div>

      <div class="filters">
        <select v-model="typeFilter" class="filter-select">
          <option value="">جميع الأنواع</option>
          <option value="inventory_difference">مخزون</option>
          <option value="price_difference">أسعار</option>
          <option value="customer_balance">عملاء</option>
          <option value="pending_orders">طلبات</option>
          <option value="low_stock">مخزون منخفض</option>
          <option value="sync_errors">أخطاء مزامنة</option>
        </select>

        <select v-model="severityFilter" class="filter-select">
          <option value="">جميع الأهميات</option>
          <option value="high">عالية</option>
          <option value="medium">متوسطة</option>
          <option value="low">منخفضة</option>
        </select>

        <select v-model="readFilter" class="filter-select">
          <option value="">الكل</option>
          <option value="unread">غير مقروء</option>
          <option value="read">مقروء</option>
        </select>

        <button class="btn-clear-filters" @click="clearFilters">
          <i class="fas fa-undo"></i>
        </button>
      </div>
    </div>

    <!-- قائمة التنبيهات -->
    <div class="alerts-list">
      <div v-if="filteredAlerts.length === 0" class="no-alerts">
        <i class="fas fa-check-circle"></i>
        <h3>لا توجد تنبيهات</h3>
        <p>كل شيء على ما يرام! لا توجد تنبيهات تطابق معايير البحث</p>
      </div>

      <div
        v-for="alert in paginatedAlerts"
        :key="alert.id"
        class="alert-card"
        :class="[alert.severity, { unread: !alert.read }]"
      >
        <div class="alert-icon">
          <i :class="getAlertIcon(alert.type)"></i>
        </div>

        <div class="alert-content">
          <div class="alert-header">
            <h3>{{ alert.title }}</h3>
            <span class="alert-type">{{ getAlertTypeLabel(alert.type) }}</span>
          </div>

          <p class="alert-message">{{ alert.message }}</p>

          <div class="alert-meta">
            <span class="alert-time">
              <i class="far fa-clock"></i>
              {{ formatDateTime(alert.timestamp) }}
            </span>
            <span class="alert-severity" :class="alert.severity">
              {{ getSeverityLabel(alert.severity) }}
            </span>
          </div>

          <div v-if="alert.details" class="alert-details">
            <div v-if="alert.type === 'inventory_difference'" class="detail-item">
              <span>الموقع: {{ alert.siteStock }}</span>
              <span>ERPNext: {{ alert.erpnextStock }}</span>
              <span class="diff">الفرق: {{ alert.diff }}</span>
            </div>
            <div v-if="alert.type === 'price_difference'" class="detail-item">
              <span>الموقع: {{ alert.sitePrice }} ر.س</span>
              <span>ERPNext: {{ alert.erpnextPrice }} ر.س</span>
              <span class="diff">الفرق: {{ alert.diffPercentage.toFixed(1) }}%</span>
            </div>
          </div>
        </div>

        <div class="alert-actions">
          <button
            v-if="!alert.read"
            class="action-btn mark-read"
            @click="markAsRead(alert.id)"
            title="تحديد كمقروء"
          >
            <i class="fas fa-check"></i>
          </button>

          <button
            v-if="alert.actionable"
            class="action-btn execute"
            @click="executeAction(alert)"
            :title="alert.action.label"
          >
            <i class="fas fa-play"></i>
          </button>

          <button class="action-btn dismiss" @click="dismissAlert(alert.id)" title="حذف">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="pagination" v-if="totalPages > 1">
      <button class="page-btn" :disabled="currentPage === 1" @click="currentPage--">
        <i class="fas fa-chevron-right"></i>
      </button>

      <button
        v-for="page in displayedPages"
        :key="page"
        class="page-btn"
        :class="{ active: currentPage === page }"
        @click="currentPage = page"
      >
        {{ page }}
      </button>

      <button class="page-btn" :disabled="currentPage === totalPages" @click="currentPage++">
        <i class="fas fa-chevron-left"></i>
      </button>
    </div>
  </div>
</template>

<script>
import AlertService from '@/integration/services/AlertService';
import moment from 'moment';

export default {
  name: 'AlertsCenter',
  data() {
    return {
      alerts: [],
      searchQuery: '',
      typeFilter: '',
      severityFilter: '',
      readFilter: '',
      currentPage: 1,
      itemsPerPage: 10,
    };
  },
  computed: {
    unreadCount() {
      return this.alerts.filter((a) => !a.read).length;
    },
    highCount() {
      return this.alerts.filter((a) => a.severity === 'high').length;
    },
    resolvedCount() {
      return this.alerts.filter((a) => a.resolved).length;
    },

    filteredAlerts() {
      return this.alerts.filter((alert) => {
        // بحث
        const matchesSearch =
          !this.searchQuery ||
          alert.title.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          alert.message.toLowerCase().includes(this.searchQuery.toLowerCase());

        // نوع
        const matchesType = !this.typeFilter || alert.type === this.typeFilter;

        // أهمية
        const matchesSeverity = !this.severityFilter || alert.severity === this.severityFilter;

        // مقروء/غير مقروء
        const matchesRead =
          !this.readFilter || (this.readFilter === 'unread' ? !alert.read : alert.read);

        return matchesSearch && matchesType && matchesSeverity && matchesRead;
      });
    },

    paginatedAlerts() {
      const start = (this.currentPage - 1) * this.itemsPerPage;
      const end = start + this.itemsPerPage;
      return this.filteredAlerts.slice(start, end);
    },

    totalPages() {
      return Math.ceil(this.filteredAlerts.length / this.itemsPerPage);
    },

    displayedPages() {
      const pages = [];
      const maxDisplayed = 5;
      let start = Math.max(1, this.currentPage - Math.floor(maxDisplayed / 2));
      let end = Math.min(this.totalPages, start + maxDisplayed - 1);

      if (end - start + 1 < maxDisplayed) {
        start = Math.max(1, end - maxDisplayed + 1);
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      return pages;
    },
  },
  mounted() {
    this.loadAlerts();

    // تحديث كل 30 ثانية
    this.interval = setInterval(this.loadAlerts, 30000);
  },
  beforeDestroy() {
    clearInterval(this.interval);
  },
  methods: {
    loadAlerts() {
      this.alerts = AlertService.getAlerts({ limit: 100 });
    },

    refreshAlerts() {
      this.loadAlerts();
      this.$toast?.success('تم تحديث التنبيهات');
    },

    getAlertIcon(type) {
      const icons = {
        inventory_difference: 'fas fa-boxes',
        price_difference: 'fas fa-tag',
        customer_balance: 'fas fa-user-clock',
        pending_orders: 'fas fa-clock',
        low_stock: 'fas fa-exclamation-triangle',
        sync_errors: 'fas fa-exclamation-circle',
      };
      return icons[type] || 'fas fa-bell';
    },

    getAlertTypeLabel(type) {
      const labels = {
        inventory_difference: 'مخزون',
        price_difference: 'أسعار',
        customer_balance: 'عملاء',
        pending_orders: 'طلبات',
        low_stock: 'مخزون منخفض',
        sync_errors: 'أخطاء مزامنة',
      };
      return labels[type] || type;
    },

    getSeverityLabel(severity) {
      const labels = {
        high: 'عالية',
        medium: 'متوسطة',
        low: 'منخفضة',
      };
      return labels[severity] || severity;
    },

    formatDateTime(timestamp) {
      return moment(timestamp).format('YYYY-MM-DD HH:mm');
    },

    markAsRead(alertId) {
      AlertService.markAsRead(alertId);
      const alert = this.alerts.find((a) => a.id === alertId);
      if (alert) alert.read = true;
    },

    markAllAsRead() {
      AlertService.markAllAsRead();
      this.alerts.forEach((a) => (a.read = true));
      this.$toast?.success('تم تحديد الكل كمقروء');
    },

    dismissAlert(alertId) {
      AlertService.clearAlert(alertId);
      this.alerts = this.alerts.filter((a) => a.id !== alertId);
    },

    executeAction(alert) {
      if (alert.action && alert.action.handler) {
        alert.action.handler();
        this.dismissAlert(alert.id);
      }
    },

    clearFilters() {
      this.searchQuery = '';
      this.typeFilter = '';
      this.severityFilter = '';
      this.readFilter = '';
    },
  },
};
</script>

<style scoped>
@import '@/assets/theme.css';

.alerts-center-page {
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

/* رأس الصفحة */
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

.btn-mark-read,
.btn-refresh {
  padding: 12px 24px;
  border: none;
  border-radius: 16px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
}

.btn-mark-read {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

.btn-refresh {
  background: var(--bg-card);
  color: var(--gold-1);
  border: 1px solid var(--border-light);
}

.btn-mark-read:hover:not(:disabled),
.btn-refresh:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-gold-strong);
}

.btn-mark-read:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* إحصائيات */
.alerts-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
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
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
  border-color: var(--gold-1);
  box-shadow: var(--shadow-gold);
}

.stat-icon {
  width: 50px;
  height: 50px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
}

.stat-icon.total {
  background: rgba(33, 150, 243, 0.1);
  color: #2196f3;
}

.stat-icon.unread {
  background: rgba(255, 152, 0, 0.1);
  color: #ff9800;
}

.stat-icon.high {
  background: rgba(244, 67, 54, 0.1);
  color: #f44336;
}

.stat-icon.resolved {
  background: rgba(76, 175, 80, 0.1);
  color: #4caf50;
}

.stat-content {
  flex: 1;
}

.stat-value {
  display: block;
  font-size: 1.5rem;
  font-weight: 700;
  color: white;
  margin-bottom: 3px;
}

.stat-label {
  color: var(--text-dim);
  font-size: 0.85rem;
}

/* فلاتر */
.filters-section {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 20px;
  margin-bottom: 25px;
  border: 1px solid var(--border-light);
}

.search-box {
  position: relative;
  margin-bottom: 15px;
}

.search-box i {
  position: absolute;
  right: 15px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
}

.search-box input {
  width: 100%;
  padding: 12px 45px 12px 15px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  color: white;
  font-size: 0.95rem;
}

.filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.filter-select {
  flex: 1;
  min-width: 150px;
  padding: 10px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
}

.btn-clear-filters {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  color: var(--gold-1);
  cursor: pointer;
  transition: all 0.3s;
}

.btn-clear-filters:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

/* قائمة التنبيهات */
.alerts-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 25px;
}

.alert-card {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 20px;
  border: 1px solid var(--border-light);
  display: flex;
  gap: 20px;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}

.alert-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

.alert-card::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 4px;
  height: 100%;
}

.alert-card.high::before {
  background: #f44336;
}

.alert-card.medium::before {
  background: #ff9800;
}

.alert-card.low::before {
  background: #4caf50;
}

.alert-card.unread {
  background: linear-gradient(135deg, var(--bg-card), rgba(212, 175, 55, 0.1));
}

.alert-icon {
  width: 50px;
  height: 50px;
  border-radius: 14px;
  background: var(--bg-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  color: var(--gold-1);
  flex-shrink: 0;
}

.alert-content {
  flex: 1;
}

.alert-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.alert-header h3 {
  color: white;
  font-size: 1.1rem;
}

.alert-type {
  padding: 4px 10px;
  background: var(--bg-primary);
  border-radius: 20px;
  font-size: 0.8rem;
  color: var(--gold-1);
}

.alert-message {
  color: var(--text-secondary);
  margin-bottom: 10px;
  line-height: 1.5;
}

.alert-meta {
  display: flex;
  gap: 15px;
  margin-bottom: 10px;
  font-size: 0.85rem;
}

.alert-time {
  color: var(--text-dim);
}

.alert-time i {
  margin-left: 3px;
}

.alert-severity {
  padding: 2px 8px;
  border-radius: 20px;
  font-size: 0.75rem;
}

.alert-severity.high {
  background: rgba(244, 67, 54, 0.1);
  color: #f44336;
}

.alert-severity.medium {
  background: rgba(255, 152, 0, 0.1);
  color: #ff9800;
}

.alert-severity.low {
  background: rgba(76, 175, 80, 0.1);
  color: #4caf50;
}

.alert-details {
  background: var(--bg-primary);
  border-radius: 12px;
  padding: 12px;
  margin-top: 10px;
}

.detail-item {
  display: flex;
  gap: 15px;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.detail-item .diff {
  color: var(--gold-1);
  font-weight: 600;
}

.alert-actions {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.action-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.action-btn.mark-read {
  background: var(--bg-primary);
  color: #4caf50;
}

.action-btn.mark-read:hover {
  background: #4caf50;
  color: white;
}

.action-btn.execute {
  background: var(--bg-primary);
  color: var(--gold-1);
}

.action-btn.execute:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

.action-btn.dismiss {
  background: var(--bg-primary);
  color: #f44336;
}

.action-btn.dismiss:hover {
  background: #f44336;
  color: white;
}

.no-alerts {
  text-align: center;
  padding: 60px;
  color: var(--text-dim);
}

.no-alerts i {
  font-size: 4rem;
  margin-bottom: 15px;
  opacity: 0.5;
}

.no-alerts h3 {
  color: white;
  margin-bottom: 10px;
}

/* Pagination */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  margin-top: 30px;
}

.page-btn {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid var(--border-light);
  background: var(--bg-card);
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s;
}

.page-btn:hover:not(:disabled) {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-color: transparent;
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

/* استجابة */
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 15px;
    text-align: center;
  }

  .alert-card {
    flex-direction: column;
  }

  .alert-actions {
    flex-direction: row;
    justify-content: flex-end;
  }

  .filters {
    flex-direction: column;
  }

  .filter-select {
    width: 100%;
  }
}
</style>
