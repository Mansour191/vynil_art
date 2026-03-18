<!-- src/components/ProductCard.vue -->
<template>
  <v-card class="product-card mx-auto" :class="{ 'on-sale': product.onSale }" elevation="2" hover>
    <!-- صورة المنتج مع شارات -->
    <div class="product-image-container">
      <v-img :src="product.image" :alt="product.title" height="250" cover class="product-image">
        <template v-slot:placeholder>
          <v-skeleton-loader type="image" />
        </template>
      </v-img>

      <!-- شارة التخفيض -->
      <v-chip
        v-if="product.onSale"
        class="sale-badge"
        :color="$vuetify.theme.current.colors.gold"
        small
        text-color="black"
      >
        {{ product.discount }}% OFF
      </v-chip>

      <!-- شارة جديد -->
      <v-chip v-if="product.isNew" class="new-badge" color="success" small dark>
        {{ $t('new') }}
      </v-chip>

      <!-- زر المفضلة -->
      <v-btn
        class="favorite-btn"
        icon
        small
        :color="isFavorite ? 'red' : 'white'"
        @click="toggleFavorite"
      >
        <v-icon>{{ isFavorite ? 'mdi-heart' : 'mdi-heart-outline' }}</v-icon>
      </v-btn>
    </div>

    <!-- معلومات المنتج -->
    <v-card-text>
      <v-chip
        class="mb-2"
        :color="$vuetify.theme.current.colors.gold"
        x-small
        label
        text-color="black"
      >
        <v-icon left x-small>{{ product.categoryIcon }}</v-icon>
        {{ $t(product.categoryKey) }}
      </v-chip>

      <h3 class="text-h6 font-weight-bold mb-1">
        <router-link :to="`/product/${product.id}`" class="product-title">
          {{ product.title }}
        </router-link>
      </h3>

      <p class="text-caption text--secondary mb-2">{{ product.excerpt }}</p>

      <!-- السعر والمساحة -->
      <div class="d-flex align-center justify-space-between mb-3">
        <div>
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
        <v-chip small outlined>
          <v-icon left small>mdi-ruler</v-icon>
          {{ product.minSize }} - {{ product.maxSize }} سم
        </v-chip>
      </div>

      <!-- أزرار الإجراءات -->
      <v-row dense>
        <v-col cols="6">
          <v-btn block outlined :to="`/product/${product.id}`" color="grey">
            <v-icon left small>mdi-eye</v-icon>
            {{ $t('preview') }}
          </v-btn>
        </v-col>
        <v-col cols="6">
          <v-btn block :color="$vuetify.theme.current.colors.gold" dark @click="addToCart">
            <v-icon left small>mdi-cart</v-icon>
            {{ $t('order') }}
          </v-btn>
        </v-col>
      </v-row>
    </v-card-text>
  </v-card>
</template>

<script>
export default {
  name: 'ProductCard',

  props: {
    product: {
      type: Object,
      required: true,
    },
  },

  data() {
    return {
      isFavorite: false,
    };
  },

  methods: {
    formatPrice(price) {
      return new Intl.NumberFormat(this.$i18n.locale, {
        style: 'currency',
        currency: 'DZD',
        minimumFractionDigits: 0,
      }).format(price);
    },

    toggleFavorite() {
      this.isFavorite = !this.isFavorite;
      this.$emit('toggle-favorite', {
        productId: this.product.id,
        isFavorite: this.isFavorite,
      });
    },

    addToCart() {
      this.$emit('add-to-cart', this.product);
    },
  },

  watch: {
    // التحقق من حالة المفضلة عند تحميل المكون
    isFavorite: {
      immediate: true,
      handler(val) {
        // يمكن جلب حالة المفضلة من Vuex أو localStorage
        const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
        this.isFavorite = favorites.includes(this.product.id);
      },
    },
  },
};
</script>

<style scoped>
.product-card {
  position: relative;
  transition: transform 0.3s, box-shadow 0.3s;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.product-card:hover {
  transform: translateY(-5px);
  border-color: #d4af37;
}

.product-image-container {
  position: relative;
  overflow: hidden;
}

.product-image {
  transition: transform 0.5s;
}

.product-card:hover .product-image {
  transform: scale(1.1);
}

.sale-badge,
.new-badge {
  position: absolute;
  top: 10px;
  z-index: 1;
}

.sale-badge {
  right: 10px;
}

.new-badge {
  left: 10px;
}

.favorite-btn {
  position: absolute;
  bottom: 10px;
  left: 10px;
  z-index: 1;
  background: rgba(0, 0, 0, 0.5) !important;
  opacity: 0;
  transition: opacity 0.3s;
}

.product-card:hover .favorite-btn {
  opacity: 1;
}

.product-title {
  color: inherit;
  text-decoration: none;
}

.product-title:hover {
  color: #d4af37;
}

.sale-price {
  color: #d4af37;
}

.on-sale {
  border-color: #d4af37;
}
</style>
