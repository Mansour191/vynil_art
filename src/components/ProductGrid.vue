<!-- src/components/ProductGrid.vue -->
<template>
  <v-container fluid>
    <!-- شريط التصفية -->
    <v-row align="center" justify="space-between" class="mb-6">
      <v-col cols="12" md="6">
        <div class="d-flex align-center flex-wrap gap-2">
          <v-btn
            v-for="filter in filters"
            :key="filter.value"
            :color="currentFilter === filter.value ? 'gold' : 'grey'"
            :dark="currentFilter === filter.value"
            :outlined="currentFilter !== filter.value"
            small
            @click="setFilter(filter.value)"
          >
            <v-icon left small>{{ filter.icon }}</v-icon>
            {{ $t(filter.label) }}
          </v-btn>
        </div>
      </v-col>

      <v-col cols="12" md="6">
        <div class="d-flex align-center justify-end flex-wrap gap-2">
          <!-- ترتيب حسب -->
          <v-select
            v-model="sortBy"
            :items="sortOptions"
            item-text="label"
            item-value="value"
            label="ترتيب حسب"
            dense
            outlined
            hide-details
            class="sort-select"
            prepend-inner-icon="mdi-sort"
          />

          <!-- عرض شبكة/قائمة -->
          <v-btn-toggle v-model="viewMode" mandatory dense>
            <v-btn small value="grid">
              <v-icon>mdi-grid</v-icon>
            </v-btn>
            <v-btn small value="list">
              <v-icon>mdi-format-list-bulleted</v-icon>
            </v-btn>
          </v-btn-toggle>
        </div>
      </v-col>
    </v-row>

    <!-- شبكة المنتجات -->
    <v-row v-if="viewMode === 'grid'">
      <v-col v-for="product in sortedProducts" :key="product.id" cols="12" sm="6" md="4" lg="3">
        <ProductCard
          :product="product"
          @toggle-favorite="handleToggleFavorite"
          @add-to-cart="handleAddToCart"
        />
      </v-col>
    </v-row>

    <!-- عرض القائمة -->
    <v-list v-else two-line>
      <v-list-item
        v-for="product in sortedProducts"
        :key="product.id"
        class="mb-2"
        :to="`/product/${product.id}`"
      >
        <v-list-item-avatar size="80" tile>
          <v-img :src="product.image" aspect-ratio="1" cover />
        </v-list-item-avatar>

        <v-list-item-content>
          <v-list-item-title class="text-h6">
            {{ product.title }}
            <v-chip
              v-if="product.onSale"
              small
              :color="$vuetify.theme.current.colors.gold"
              class="mr-2"
            >
              {{ product.discount }}% OFF
            </v-chip>
          </v-list-item-title>

          <v-list-item-subtitle>
            <v-chip small outlined class="mr-2">
              <v-icon left small>{{ product.categoryIcon }}</v-icon>
              {{ $t(product.categoryKey) }}
            </v-chip>

            <span class="text--secondary">
              <v-icon small>mdi-ruler</v-icon>
              {{ product.minSize }} - {{ product.maxSize }} سم
            </span>
          </v-list-item-subtitle>

          <div class="mt-2">
            <span class="text-h6 font-weight-bold" :class="{ 'sale-price': product.onSale }">
              {{ formatPrice(product.price) }}
            </span>
            <span
              v-if="product.onSale"
              class="text-caption text--secondary text-decoration-line-through ml-2"
            >
              {{ formatPrice(product.originalPrice) }}
            </span>
          </div>
        </v-list-item-content>

        <v-list-item-action>
          <v-btn
            icon
            :color="isFavorite(product.id) ? 'red' : 'grey'"
            @click.prevent="toggleFavorite(product)"
          >
            <v-icon>{{ isFavorite(product.id) ? 'mdi-heart' : 'mdi-heart-outline' }}</v-icon>
          </v-btn>
        </v-list-item-action>
      </v-list-item>
    </v-list>

    <!-- شريط التحميل -->
    <div v-if="loading" class="text-center my-8">
      <v-progress-circular :color="$vuetify.theme.current.colors.gold" indeterminate size="50" />
    </div>

    <!-- رسالة عدم وجود نتائج -->
    <v-alert v-if="!loading && filteredProducts.length === 0" type="info" outlined class="my-8">
      {{ $t('noProductsFound') }}
    </v-alert>

    <!-- زر تحميل المزيد -->
    <v-row v-if="hasMore" justify="center" class="my-6">
      <v-btn :color="$vuetify.theme.current.colors.gold" outlined large @click="loadMore">
        <v-icon left>mdi-download</v-icon>
        {{ $t('loadMore') }}
      </v-btn>
    </v-row>
  </v-container>
</template>

<script>
import ProductCard from './ProductCard.vue';

export default {
  name: 'ProductGrid',

  components: {
    ProductCard,
  },

  props: {
    products: {
      type: Array,
      default: () => [],
    },
    loading: {
      type: Boolean,
      default: false,
    },
    hasMore: {
      type: Boolean,
      default: false,
    },
    category: {
      type: String,
      default: null,
    },
  },

  data() {
    return {
      currentFilter: 'all',
      sortBy: 'newest',
      viewMode: 'grid',
      favorites: JSON.parse(localStorage.getItem('favorites') || '[]'),
      filters: [
        { value: 'all', label: 'جميع التصاميم', icon: 'mdi-view-dashboard' },
        { value: 'new', label: 'الأحدث', icon: 'mdi-star' },
        { value: 'sale', label: 'عروض', icon: 'mdi-sale' },
        { value: 'popular', label: 'الأكثر مبيعاً', icon: 'mdi-fire' },
      ],
      sortOptions: [
        { value: 'newest', label: 'الأحدث' },
        { value: 'price_asc', label: 'السعر: من الأقل إلى الأعلى' },
        { value: 'price_desc', label: 'السعر: من الأعلى إلى الأقل' },
        { value: 'popular', label: 'الأكثر مبيعاً' },
      ],
    };
  },

  computed: {
    filteredProducts() {
      let filtered = [...this.products];

      // تطبيق التصفية حسب الفئة
      if (this.currentFilter === 'new') {
        filtered = filtered.filter((p) => p.isNew);
      } else if (this.currentFilter === 'sale') {
        filtered = filtered.filter((p) => p.onSale);
      } else if (this.currentFilter === 'popular') {
        filtered = filtered.filter((p) => p.popular);
      }

      // تطبيق التصفية حسب التصنيف الرئيسي
      if (this.category) {
        filtered = filtered.filter((p) => p.category === this.category);
      }

      return filtered;
    },

    sortedProducts() {
      const sorted = [...this.filteredProducts];

      switch (this.sortBy) {
        case 'price_asc':
          sorted.sort((a, b) => a.price - b.price);
          break;
        case 'price_desc':
          sorted.sort((a, b) => b.price - a.price);
          break;
        case 'popular':
          sorted.sort((a, b) => (b.sales || 0) - (a.sales || 0));
          break;
        default:
          sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      }

      return sorted;
    },
  },

  methods: {
    formatPrice(price) {
      return new Intl.NumberFormat(this.$i18n.locale, {
        style: 'currency',
        currency: 'DZD',
        minimumFractionDigits: 0,
      }).format(price);
    },

    setFilter(value) {
      this.currentFilter = value;
      this.$emit('filter-change', value);
    },

    isFavorite(productId) {
      return this.favorites.includes(productId);
    },

    toggleFavorite(product) {
      const index = this.favorites.indexOf(product.id);
      if (index === -1) {
        this.favorites.push(product.id);
      } else {
        this.favorites.splice(index, 1);
      }
      localStorage.setItem('favorites', JSON.stringify(this.favorites));
    },

    handleToggleFavorite(data) {
      // تحديث قائمة المفضلة
      const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
      if (data.isFavorite) {
        if (!favorites.includes(data.productId)) {
          favorites.push(data.productId);
        }
      } else {
        const index = favorites.indexOf(data.productId);
        if (index !== -1) {
          favorites.splice(index, 1);
        }
      }
      localStorage.setItem('favorites', JSON.stringify(favorites));
      this.favorites = favorites;
    },

    handleAddToCart(product) {
      this.$emit('add-to-cart', product);
    },

    loadMore() {
      this.$emit('load-more');
    },
  },
};
</script>

<style scoped>
.gap-2 {
  gap: 0.5rem;
}

.sort-select {
  max-width: 200px;
}

.sale-price {
  color: #d4af37;
}

:deep(.v-list-item) {
  transition: background-color 0.3s;
}

:deep(.v-list-item:hover) {
  background-color: rgba(212, 175, 55, 0.05);
}
</style>
