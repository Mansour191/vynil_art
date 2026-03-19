<template>
  <div class="alert-center">
    <!-- زر التنبيهات مع العداد -->
    <div class="alert-trigger" @click="toggleDropdown">
      <i class="fas fa-bell"></i>
      <span v-if="unreadCount > 0" class="alert-badge">{{ unreadCount }}</span>
    </div>

    <!-- قائمة التنبيهات -->
    <transition name="slide-down">
      <div class="alert-dropdown" v-if="showDropdown">
        <div class="alert-header">
          <h3>التنبيهات</h3>
          <div class="alert-actions">
            <button @click="markAllAsRead" title="تحديد الكل كمقروء">
              <i class="fas fa-check-double"></i>
            </button>
            <button @click="clearAll" title="مسح الكل">
              <i class="fas fa-trash"></i>
            </button>
            <button @click="showDropdown = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <div class="alert-filters">
          <button
            v-for="filter in filters"
            :key="filter.value"
            class="filter-btn"
            :class="{ active: currentFilter === filter.value }"
            @click="currentFilter = filter.value"
          >
            {{ filter.label }}
          </button>
        </div>

        <div class="alert-list">
          <div v-if="filteredAlerts.length === 0" class="no-alerts">
            <i class="fas fa-check-circle"></i>
            <p>لا توجد تنبيهات</p>
          </div>

          <div
            v-for="alert in filteredAlerts.slice(0, 5)"
            :key="alert.id"
            class="alert-item"
            :class="[alert.severity, { unread: !alert.read }]"
          >
            <div class="alert-icon">
              <i :class="getAlertIcon(alert.type)"></i>
            </div>

            <div class="alert-content">
              <div class="alert-title">{{ alert.title }}</div>
              <div class="alert-message">{{ alert.message }}</div>
              <div class="alert-time">{{ formatTime(alert.timestamp) }}</div>
            </div>
          </div>
        </div>

        <div class="alert-footer" v-if="alerts.length > 0">
          <button @click="viewAll">عرض الكل ({{ alerts.length }})</button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import AlertService from '@/integration/services/AlertService';
import moment from 'moment';

export default {
  name: 'AlertCenter',
  data() {
    return {
      showDropdown: false,
      currentFilter: 'all',
      alerts: [],
      filters: [
        { label: 'الكل', value: 'all' },
        { label: 'غير مقروء', value: 'unread' },
        { label: 'عالي', value: 'high' },
      ],
    };
  },
  computed: {
    unreadCount() {
      return this.alerts.filter((a) => !a.read).length;
    },
    filteredAlerts() {
      if (this.currentFilter === 'all') return this.alerts;
      if (this.currentFilter === 'unread') {
        return this.alerts.filter((a) => !a.read);
      }
      return this.alerts.filter((a) => a.severity === this.currentFilter);
    },
  },
  mounted() {
    this.loadAlerts();
    AlertService.subscribe(this.handleNewAlert);

    // إغلاق القائمة عند النقر خارجها
    document.addEventListener('click', this.handleClickOutside);
  },
  beforeDestroy() {
    document.removeEventListener('click', this.handleClickOutside);
  },
  methods: {
    loadAlerts() {
      this.alerts = AlertService.getAlerts({ limit: 20 });
    },

    handleNewAlert(alert) {
      this.alerts = [alert, ...this.alerts].slice(0, 20);
    },

    toggleDropdown() {
      this.showDropdown = !this.showDropdown;
      if (this.showDropdown) {
        this.loadAlerts();
      }
    },

    handleClickOutside(event) {
      if (!this.$el.contains(event.target)) {
        this.showDropdown = false;
      }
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

    formatTime(timestamp) {
      return moment(timestamp).fromNow();
    },

    markAllAsRead() {
      AlertService.markAllAsRead();
      this.alerts.forEach((a) => (a.read = true));
    },

    clearAll() {
      if (confirm('هل أنت متأكد من مسح جميع التنبيهات؟')) {
        AlertService.clearAllAlerts();
        this.alerts = [];
      }
    },

    viewAll() {
      this.showDropdown = false;
      this.$router.push('/dashboard/alerts');
    },
  },
};
</script>

<style scoped>
.alert-center {
  position: relative;
}

.alert-trigger {
  width: 45px;
  height: 45px;
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  color: var(--gold-1);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  transition: all 0.3s;
}

.alert-trigger:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  transform: translateY(-2px);
}

.alert-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  background: #f44336;
  color: white;
  font-size: 0.7rem;
  padding: 2px 6px;
  border-radius: 10px;
  min-width: 18px;
  text-align: center;
}

.alert-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  width: 350px;
  background: var(--bg-card);
  border: 1px solid var(--border-glow);
  border-radius: 16px;
  margin-top: 10px;
  box-shadow: var(--shadow-xl), var(--shadow-gold);
  z-index: 1000;
  overflow: hidden;
}

.alert-header {
  padding: 15px;
  background: var(--bg-sidebar);
  border-bottom: 1px solid var(--border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.alert-header h3 {
  color: white;
  font-size: 1rem;
}

.alert-actions {
  display: flex;
  gap: 8px;
}

.alert-actions button {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.3s;
}

.alert-actions button:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

.alert-filters {
  padding: 10px;
  border-bottom: 1px solid var(--border-light);
  display: flex;
  gap: 5px;
}

.filter-btn {
  padding: 5px 10px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 20px;
  color: var(--text-dim);
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.3s;
}

.filter-btn:hover {
  background: var(--bg-card);
  color: var(--gold-1);
}

.filter-btn.active {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-color: transparent;
}

.alert-list {
  max-height: 350px;
  overflow-y: auto;
}

.alert-item {
  padding: 12px;
  border-bottom: 1px solid var(--border-light);
  display: flex;
  gap: 10px;
  cursor: pointer;
  transition: all 0.3s;
}

.alert-item:hover {
  background: var(--bg-primary);
}

.alert-item.unread {
  background: rgba(212, 175, 55, 0.05);
}

.alert-item.high {
  border-right: 3px solid #f44336;
}

.alert-item.medium {
  border-right: 3px solid #ff9800;
}

.alert-item.low {
  border-right: 3px solid #4caf50;
}

.alert-icon {
  width: 35px;
  height: 35px;
  border-radius: 10px;
  background: var(--bg-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-1);
  flex-shrink: 0;
}

.alert-content {
  flex: 1;
  min-width: 0;
}

.alert-title {
  color: white;
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.alert-message {
  color: var(--text-dim);
  font-size: 0.8rem;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.alert-time {
  color: var(--text-dim);
  font-size: 0.7rem;
}

.no-alerts {
  padding: 30px;
  text-align: center;
  color: var(--text-dim);
}

.no-alerts i {
  font-size: 2rem;
  margin-bottom: 10px;
  opacity: 0.5;
}

.alert-footer {
  padding: 12px;
  border-top: 1px solid var(--border-light);
  text-align: center;
}

.alert-footer button {
  background: transparent;
  border: none;
  color: var(--gold-1);
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.3s;
}

.alert-footer button:hover {
  text-decoration: underline;
}
</style>
