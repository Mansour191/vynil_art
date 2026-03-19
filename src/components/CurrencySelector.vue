<template>
  <div class="currency-selector">
    <button class="currency-btn" @click="toggleDropdown">
      <i class="fas fa-coins"></i>
      <span>{{ currentCurrency.symbol }}</span>
    </button>

    <div class="currency-dropdown" v-if="showDropdown">
      <div
        v-for="currency in currencies"
        :key="currency.code"
        class="currency-option"
        :class="{ active: currentCode === currency.code }"
        @click="selectCurrency(currency.code)"
      >
        <span class="currency-symbol">{{ currency.symbol }}</span>
        <span class="currency-name">{{ currency.name }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import CurrencyService from '@/integration/services/CurrencyService';

export default {
  name: 'CurrencySelector',
  data() {
    return {
      showDropdown: false,
      currentCode: CurrencyService.currentCurrency,
      currencies: [
        { code: 'DZD', symbol: 'د.ج', name: 'الدينار الجزائري' },
        { code: 'EUR', symbol: 'يورو', name: 'اليورو الأوروبي' },
        { code: 'USD', symbol: 'دولار', name: 'الدولار الأمريكي' },
      ],
    };
  },
  computed: {
    currentCurrency() {
      return CurrencyService.getCurrentCurrency();
    },
  },
  methods: {
    toggleDropdown() {
      this.showDropdown = !this.showDropdown;
    },
    selectCurrency(code) {
      CurrencyService.setCurrency(code);
      this.currentCode = code;
      this.showDropdown = false;

      // إعادة تحميل الصفحة الحالية لتحديث الأرقام
      this.$router.go();
    },
    handleClickOutside(event) {
      if (!this.$el.contains(event.target)) {
        this.showDropdown = false;
      }
    },
  },
  mounted() {
    document.addEventListener('click', this.handleClickOutside);
  },
  beforeDestroy() {
    document.removeEventListener('click', this.handleClickOutside);
  },
};
</script>

<style scoped>
.currency-selector {
  position: relative;
}

.currency-btn {
  width: 45px;
  height: 45px;
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  color: var(--gold-1);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
  transition: all 0.3s;
}

.currency-btn:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

.currency-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 150px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  margin-top: 5px;
  box-shadow: var(--shadow-lg);
  z-index: 100;
  overflow: hidden;
}

.currency-option {
  padding: 10px 15px;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.currency-option:hover {
  background: var(--bg-primary);
  color: var(--gold-1);
}

.currency-option.active {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

.currency-symbol {
  font-weight: 700;
  width: 30px;
}

.currency-name {
  flex: 1;
  font-size: 0.9rem;
}
</style>
