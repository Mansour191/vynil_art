<template>
  <div class="forecast-dashboard">
    <!-- رأس الصفحة -->
    <div class="page-header">
      <div class="header-title">
        <h1>
          <i class="fas fa-chart-line header-icon"></i>
          توقعات المبيعات
        </h1>
        <p class="header-subtitle">توقعات ذكية للمبيعات والطلب باستخدام الذكاء الاصطناعي</p>
      </div>
      <div class="header-actions">
        <button class="btn-refresh" @click="refreshForecast" :disabled="loading">
          <i :class="loading ? 'fas fa-spinner fa-spin' : 'fas fa-sync-alt'"></i>
          <span>{{ loading ? 'جاري التحديث...' : 'تحديث' }}</span>
        </button>
      </div>
    </div>

    <!-- مؤشرات سريعة -->
    <div class="quick-stats" v-if="forecast">
      <div class="stat-card">
        <div class="stat-icon confidence">
          <i class="fas fa-percent"></i>
        </div>
        <div class="stat-content">
          <span class="stat-label">دقة التوقعات</span>
          <span class="stat-value">{{ forecast.confidence }}%</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon total">
          <i class="fas fa-coins"></i>
        </div>
        <div class="stat-content">
          <span class="stat-label">الشهر القادم</span>
          <span class="stat-value">{{ formatCurrency(forecast.details.nextMonth) }}</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon trend" :class="forecast.trends.trend">
          <i :class="getTrendIcon(forecast.trends.trend)"></i>
        </div>
        <div class="stat-content">
          <span class="stat-label">الاتجاه</span>
          <span class="stat-value">{{ getTrendText(forecast.trends) }}</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon data">
          <i class="fas fa-database"></i>
        </div>
        <div class="stat-content">
          <span class="stat-label">بيانات</span>
          <span class="stat-value">{{ forecast.basedOn }}</span>
        </div>
      </div>
    </div>

    <!-- الرسم البياني للتوقعات -->
    <div class="chart-card" v-if="forecast">
      <div class="card-header">
        <h3><i class="fas fa-chart-line"></i> توقعات المبيعات (30 يوم)</h3>
        <div class="chart-legend">
          <span class="legend-item"> <span class="color-dot actual"></span> مبيعات سابقة </span>
          <span class="legend-item"> <span class="color-dot predicted"></span> توقعات </span>
        </div>
      </div>
      <div class="chart-container">
        <canvas ref="forecastChart"></canvas>
      </div>
    </div>

    <!-- توقعات المخزون -->
    <div class="inventory-forecast" v-if="inventoryForecast">
      <div class="section-header">
        <h3><i class="fas fa-boxes"></i> تنبيهات المخزون</h3>
      </div>

      <div class="alerts-grid">
        <div
          v-for="item in inventoryForecast.critical"
          :key="item.productId"
          class="alert-card critical"
        >
          <div class="alert-icon">
            <i class="fas fa-exclamation-triangle"></i>
          </div>
          <div class="alert-content">
            <h4>{{ item.productName }}</h4>
            <p>المخزون: {{ item.currentStock }} قطعة</p>
            <p>متوسط المبيعات: {{ item.dailyAverage }}/يوم</p>
            <p class="warning">سينفد خلال {{ item.daysUntilZero }} يوم</p>
          </div>
          <button class="btn-order" @click="orderProduct(item)">
            <i class="fas fa-shopping-cart"></i> طلب
          </button>
        </div>

        <div
          v-for="item in inventoryForecast.warning"
          :key="item.productId"
          class="alert-card warning"
        >
          <div class="alert-icon">
            <i class="fas fa-exclamation"></i>
          </div>
          <div class="alert-content">
            <h4>{{ item.productName }}</h4>
            <p>المخزون: {{ item.currentStock }} قطعة</p>
            <p>ينصح بالشراء خلال {{ item.daysUntilZero }} يوم</p>
          </div>
        </div>
      </div>
    </div>

    <!-- تحليل الفئات -->
    <div class="categories-section" v-if="categoryForecasts.length">
      <div class="section-header">
        <h3><i class="fas fa-tags"></i> توقعات حسب التصنيف</h3>
      </div>

      <div class="categories-grid">
        <div v-for="cat in categoryForecasts" :key="cat.category" class="category-card">
          <h4>{{ getCategoryName(cat.category) }}</h4>
          <div class="category-stats">
            <div class="stat">
              <span>الشهر القادم</span>
              <strong>{{ formatCurrency(cat.forecast.total) }}</strong>
            </div>
            <div class="trend-badge" :class="cat.trends.trend">
              <i :class="getTrendIcon(cat.trends.trend)"></i>
              {{ Math.abs(cat.trends.change) }}%
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ForecastService from '@/integration/ai/forecasting/ForecastService';
// import DataCollector from '@/integration/ai/forecasting/data/DataCollector';
import Chart from 'chart.js/auto';
import CurrencyService from '@/integration/services/CurrencyService';

export default {
  name: 'ForecastDashboard',
  data() {
    return {
      loading: false,
      forecast: null,
      inventoryForecast: null,
      categoryForecasts: [],
      chart: null,
    };
  },
  mounted() {
    this.loadData();
  },
  methods: {
    formatCurrency(value) {
      return CurrencyService.formatAmount(value || 0);
    },

    async loadData() {
      this.loading = true;

      try {
        // توقعات عامة
        this.forecast = await ForecastService.getGeneralForecast(30);

        // توقعات المخزون
        this.inventoryForecast = await ForecastService.getInventoryForecast();

        // توقعات الفئات
        await this.loadCategoryForecasts();

        this.$nextTick(() => {
          this.initChart();
        });
      } catch (error) {
        console.error('Error loading forecast:', error);
      } finally {
        this.loading = false;
      }
    },

    async loadCategoryForecasts() {
      const categories = ['walls', 'doors', 'cars', 'kitchens'];
      this.categoryForecasts = [];

      for (const cat of categories) {
        const result = await ForecastService.getCategoryForecast(cat, 30);
        if (result.success) {
          this.categoryForecasts.push(result);
        }
      }
    },

    initChart() {
      if (!this.forecast || !this.forecast.predictions) return;

      const ctx = this.$refs.forecastChart?.getContext('2d');
      if (!ctx) return;

      if (this.chart) this.chart.destroy();

      // بيانات تاريخية (آخر 30 يوم)
      const historicalData = this.forecast.predictions.slice(-30);
      const forecastData = this.forecast.predictions;

      const labels = [];
      for (let i = 1; i <= 30; i++) {
        labels.push(`يوم ${i}`);
      }

      this.chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'مبيعات سابقة',
              data: historicalData,
              borderColor: '#2196F3',
              backgroundColor: 'rgba(33, 150, 243, 0.1)',
              tension: 0.4,
            },
            {
              label: 'توقعات',
              data: forecastData,
              borderColor: '#d4af37',
              backgroundColor: 'rgba(212, 175, 55, 0.1)',
              borderDash: [5, 5],
              tension: 0.4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
          },
          scales: {
            y: {
              grid: { color: 'rgba(255,255,255,0.1)' },
              ticks: {
                color: '#fff',
                callback: (value) => value.toLocaleString() + ' ر.س',
              },
            },
            x: {
              grid: { display: false },
              ticks: { color: '#fff' },
            },
          },
        },
      });
    },

    async refreshForecast() {
      this.loadData();
    },

    getTrendIcon(trend) {
      const icons = {
        rising: 'fas fa-arrow-up',
        strong_rise: 'fas fa-arrow-up',
        falling: 'fas fa-arrow-down',
        strong_fall: 'fas fa-arrow-down',
        stable: 'fas fa-minus',
      };
      return icons[trend] || 'fas fa-minus';
    },

    getTrendText(trends) {
      if (trends.change > 0) {
        return `ارتفاع ${trends.change}%`;
      } else if (trends.change < 0) {
        return `انخفاض ${Math.abs(trends.change)}%`;
      }
      return 'مستقر';
    },

    getCategoryName(category) {
      const names = {
        walls: 'جدران',
        doors: 'أبواب',
        cars: 'سيارات',
        kitchens: 'مطابخ',
      };
      return names[category] || category;
    },

    orderProduct(item) {
      alert(`سيتم إنشاء أمر شراء لـ ${item.productName} (${item.suggestedOrder} قطعة)`);
    },
  },
};
</script>

<style scoped>
@import '@/assets/theme.css';

.forecast-dashboard {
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

.btn-refresh {
  padding: 12px 24px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 16px;
  color: var(--gold-1);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
}

.btn-refresh:hover:not(:disabled) {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  transform: translateY(-3px);
}

.quick-stats {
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

.stat-icon.confidence {
  background: rgba(76, 175, 80, 0.1);
  color: #4caf50;
}

.stat-icon.total {
  background: rgba(33, 150, 243, 0.1);
  color: #2196f3;
}

.stat-icon.trend.rising {
  background: rgba(76, 175, 80, 0.1);
  color: #4caf50;
}

.stat-icon.trend.falling {
  background: rgba(244, 67, 54, 0.1);
  color: #f44336;
}

.stat-icon.trend.stable {
  background: rgba(255, 152, 0, 0.1);
  color: #ff9800;
}

.stat-icon.data {
  background: rgba(212, 175, 55, 0.1);
  color: var(--gold-1);
}

.stat-content {
  flex: 1;
}

.stat-label {
  display: block;
  color: var(--text-dim);
  font-size: 0.85rem;
  margin-bottom: 5px;
}

.stat-value {
  display: block;
  color: white;
  font-size: 1.2rem;
  font-weight: 700;
}

.chart-card {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 25px;
  margin-bottom: 25px;
  border: 1px solid var(--border-light);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.card-header h3 {
  color: white;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-header h3 i {
  color: var(--gold-1);
}

.chart-legend {
  display: flex;
  gap: 15px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--text-dim);
  font-size: 0.85rem;
}

.color-dot {
  width: 12px;
  height: 12px;
  border-radius: 3px;
}

.color-dot.actual {
  background: #2196f3;
}

.color-dot.predicted {
  background: #d4af37;
}

.chart-container {
  height: 300px;
  position: relative;
}

.inventory-forecast {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 25px;
  margin-bottom: 25px;
  border: 1px solid var(--border-light);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.section-header h3 {
  color: white;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-header h3 i {
  color: var(--gold-1);
}

.alerts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 15px;
}

.alert-card {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px;
  border-radius: 16px;
  border: 1px solid;
}

.alert-card.critical {
  background: rgba(244, 67, 54, 0.1);
  border-color: #f44336;
}

.alert-card.warning {
  background: rgba(255, 152, 0, 0.1);
  border-color: #ff9800;
}

.alert-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
}

.alert-card.critical .alert-icon {
  background: #f44336;
  color: white;
}

.alert-card.warning .alert-icon {
  background: #ff9800;
  color: white;
}

.alert-content {
  flex: 1;
}

.alert-content h4 {
  color: white;
  font-size: 0.95rem;
  margin-bottom: 5px;
}

.alert-content p {
  color: var(--text-dim);
  font-size: 0.8rem;
  margin: 2px 0;
}

.alert-content .warning {
  color: #f44336;
  font-weight: 600;
}

.btn-order {
  padding: 6px 12px;
  background: var(--gold-gradient);
  border: none;
  border-radius: 8px;
  color: var(--bg-deep);
  cursor: pointer;
  font-size: 0.8rem;
  white-space: nowrap;
}

.categories-section {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 25px;
  border: 1px solid var(--border-light);
}

.categories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
}

.category-card {
  background: var(--bg-primary);
  border-radius: 16px;
  padding: 15px;
  border: 1px solid var(--border-light);
  transition: all 0.3s;
}

.category-card:hover {
  transform: translateY(-3px);
  border-color: var(--gold-1);
}

.category-card h4 {
  color: white;
  font-size: 1rem;
  margin-bottom: 10px;
}

.category-stats {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat span {
  display: block;
  color: var(--text-dim);
  font-size: 0.8rem;
  margin-bottom: 3px;
}

.stat strong {
  color: white;
  font-size: 1.1rem;
}

.trend-badge {
  padding: 4px 8px;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 3px;
}

.trend-badge.rising {
  background: rgba(76, 175, 80, 0.1);
  color: #4caf50;
}

.trend-badge.falling {
  background: rgba(244, 67, 54, 0.1);
  color: #f44336;
}

.trend-badge.stable {
  background: rgba(255, 152, 0, 0.1);
  color: #ff9800;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 15px;
    text-align: center;
  }

  .alerts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
