<!-- src/views/ProductDetail.vue -->
<template>
  <v-container class="product-detail-page">
    <v-row v-if="product">
      <!-- معرض الصور -->
      <v-col cols="12" md="6">
        <v-card
          class="product-gallery pa-4"
          :color="$vuetify.theme.current.colors.surface"
          elevation="2"
        >
          <!-- الصورة الرئيسية -->
          <v-img
            :src="mainImage"
            height="400"
            contain
            class="mb-4 main-image"
            @click="openLightbox"
          />

          <!-- الصور المصغرة -->
          <v-row dense>
            <v-col v-for="(image, index) in product.images" :key="index" cols="3">
              <v-img
                :src="image"
                height="80"
                contain
                class="thumbnail"
                :class="{ active: mainImage === image }"
                @click="mainImage = image"
              />
            </v-col>
          </v-row>
        </v-card>
      </v-col>

      <!-- معلومات المنتج -->
      <v-col cols="12" md="6">
        <v-card
          class="product-info pa-6"
          :color="$vuetify.theme.current.colors.surface"
          elevation="2"
        >
          <!-- التصنيف -->
          <v-chip :color="$vuetify.theme.current.colors.gold" class="mb-4" label>
            <v-icon left>{{ categoryIcon }}</v-icon>
            {{ $t(product.categoryKey) }}
          </v-chip>

          <!-- العنوان -->
          <h1 class="text-h3 text-gold mb-2">{{ product.title }}</h1>

          <!-- التقييم -->
          <div class="d-flex align-center mb-4">
            <v-rating
              v-model="product.rating"
              :color="$vuetify.theme.current.colors.gold"
              background-color="grey darken-1"
              half-increments
              readonly
              dense
            />
            <span class="text-body-2 text--secondary ml-2">
              ({{ product.reviews }} {{ $t('reviews') }})
            </span>
          </div>

          <!-- السعر -->
          <div class="d-flex align-center mb-4">
            <span class="text-h3 font-weight-bold text-gold">
              {{ formatPrice(product.price) }}
            </span>
            <span
              v-if="product.onSale"
              class="text-h6 text--secondary text-decoration-line-through ml-4"
            >
              {{ formatPrice(product.originalPrice) }}
            </span>
            <v-chip
              v-if="product.onSale"
              :color="$vuetify.theme.current.colors.gold"
              small
              class="mr-4"
            >
              {{ product.discount }}% OFF
            </v-chip>
          </div>

          <!-- الوصف -->
          <p class="text-body-1 text--secondary mb-6">
            {{ product.description }}
          </p>

          <!-- خيارات المقاسات -->
          <div class="mb-6">
            <h3 class="text-h6 text-gold mb-3">{{ $t('selectSize') }}</h3>
            <v-row align="center">
              <v-col cols="6">
                <v-text-field
                  v-model.number="width"
                  :label="$t('width') + ' (cm)'"
                  type="number"
                  outlined
                  dense
                  :color="$vuetify.theme.current.colors.gold"
                  :rules="[(v) => v > 0 || $t('enterValidWidth')]"
                />
              </v-col>
              <v-col cols="6">
                <v-text-field
                  v-model.number="height"
                  :label="$t('height') + ' (cm)'"
                  type="number"
                  outlined
                  dense
                  :color="$vuetify.theme.current.colors.gold"
                  :rules="[(v) => v > 0 || $t('enterValidHeight')]"
                />
              </v-col>
            </v-row>

            <!-- حساب المساحة والسعر تلقائياً -->
            <v-card
              v-if="width > 0 && height > 0"
              class="price-calculator pa-4 mt-2"
              :color="$vuetify.theme.current.colors.gold"
            >
              <v-row>
                <v-col cols="6">
                  <div class="text-caption black--text">{{ $t('area') }}</div>
                  <div class="text-h5 black--text font-weight-bold">
                    {{ area }} {{ $t('squareMeter') }}
                  </div>
                </v-col>
                <v-col cols="6">
                  <div class="text-caption black--text">
                    {{ $t('totalPrice') }}
                  </div>
                  <div class="text-h5 black--text font-weight-bold">
                    {{ formatPrice(calculatedPrice) }}
                  </div>
                </v-col>
              </v-row>
            </v-card>
          </div>

          <!-- خيارات الألوان -->
          <div class="mb-6">
            <h3 class="text-h6 text-gold mb-3">{{ $t('selectColor') }}</h3>
            <v-radio-group v-model="selectedColor" row>
              <v-radio
                v-for="color in product.colors"
                :key="color"
                :label="color"
                :value="color"
                :color="$vuetify.theme.current.colors.gold"
              />
            </v-radio-group>
          </div>

          <!-- خيارات الجودة -->
          <div class="mb-6">
            <h3 class="text-h6 text-gold mb-3">{{ $t('selectQuality') }}</h3>
            <v-select
              v-model="selectedQuality"
              :items="qualityOptions"
              item-text="label"
              item-value="value"
              outlined
              dense
              :color="$vuetify.theme.current.colors.gold"
            />
          </div>

          <!-- أزرار الإجراءات -->
          <div class="d-flex gap-4">
            <v-btn
              x-large
              :color="$vuetify.theme.current.colors.gold"
              dark
              class="flex-grow-1"
              @click="addToCart"
            >
              <v-icon left>mdi-cart</v-icon>
              {{ $t('addToCart') }}
            </v-btn>

            <v-btn x-large outlined class="flex-grow-1" @click="buyNow">
              <v-icon left>mdi-flash</v-icon>
              {{ $t('buyNow') }}
            </v-btn>

            <v-btn x-large icon :color="isFavorite ? 'red' : 'grey'" @click="toggleFavorite">
              <v-icon>{{ isFavorite ? 'mdi-heart' : 'mdi-heart-outline' }}</v-icon>
            </v-btn>
          </div>

          <!-- خصائص المنتج -->
          <v-divider class="my-6" />

          <v-row>
            <v-col cols="6" v-for="spec in product.specs" :key="spec.label">
              <div class="d-flex">
                <v-icon small color="gold" class="mr-2">{{ spec.icon }}</v-icon>
                <div>
                  <div class="text-caption text--secondary">
                    {{ $t(spec.label) }}
                  </div>
                  <div class="text-body-2">{{ spec.value }}</div>
                </div>
              </div>
            </v-col>
          </v-row>
        </v-card>
      </v-col>
    </v-row>

    <!-- منتجات مشابهة -->
    <v-row v-if="relatedProducts.length" class="mt-12">
      <v-col cols="12">
        <h2 class="text-h3 text-gold text-center mb-6">
          {{ $t('relatedProducts') }}
        </h2>
      </v-col>

      <v-col v-for="product in relatedProducts" :key="product.id" cols="12" sm="6" md="4" lg="3">
        <ProductCard
          :product="product"
          @toggle-favorite="handleToggleFavorite"
          @add-to-cart="handleAddToCart"
        />
      </v-col>
    </v-row>

    <!-- Lightbox للصور -->
    <v-dialog v-model="lightbox" max-width="90vw" max-height="90vh" transition="dialog-transition">
      <v-card color="transparent" elevation="0">
        <v-btn absolute top right dark icon @click="lightbox = false">
          <v-icon large>mdi-close</v-icon>
        </v-btn>

        <v-img :src="mainImage" max-height="85vh" contain />
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script>
import ProductCard from '@/components/ProductCard.vue';
import { mapGetters } from 'vuex';

export default {
  name: 'ProductDetail',

  components: {
    ProductCard,
  },

  data() {
    return {
      product: null,
      mainImage: '',
      width: 0,
      height: 0,
      selectedColor: '',
      selectedQuality: 'standard',
      isFavorite: false,
      lightbox: false,
      qualityOptions: [
        { value: 'standard', label: this.$t('standardQuality'), multiplier: 1 },
        { value: 'premium', label: this.$t('premiumQuality'), multiplier: 1.5 },
        {
          value: 'professional',
          label: this.$t('professionalQuality'),
          multiplier: 2,
        },
      ],
      relatedProducts: [],
    };
  },

  computed: {
    ...mapGetters('auth', ['isAuthenticated']),

    categoryIcon() {
      const icons = {
        furniture: 'mdi-sofa',
        doors: 'mdi-door',
        walls: 'mdi-paint-roller',
        ceilings: 'mdi-arrow-up',
        tiles: 'mdi-grid',
        kitchens: 'mdi-utensils',
        cars: 'mdi-car',
      };
      return icons[this.product?.category] || 'mdi-help';
    },

    area() {
      return ((this.width / 100) * (this.height / 100)).toFixed(2);
    },

    calculatedPrice() {
      if (!this.product) return 0;
      const basePrice = this.product.price;
      const areaMultiplier = this.area || 1;
      const qualityMultiplier =
        this.qualityOptions.find((q) => q.value === this.selectedQuality)?.multiplier || 1;
      return basePrice * areaMultiplier * qualityMultiplier;
    },
  },

  watch: {
    '$route.params.id': {
      immediate: true,
      handler(id) {
        this.loadProduct(id);
      },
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

    loadProduct(id) {
      // هنا سيتم جلب المنتج من قاعدة البيانات
      // حالياً نستخدم بيانات وهمية
      this.product = {
        id: parseInt(id),
        category: 'furniture',
        categoryKey: 'furniture',
        title: 'طقم كنبات كلاسيكي فاخر',
        description:
          'تصميم كلاسيكي فاخر يضفي لمسة من الأناقة على منزلك. يتميز بنقوش ذهبية دقيقة وجودة عالية في الخامات.',
        price: 2500,
        originalPrice: 3000,
        onSale: true,
        discount: 20,
        rating: 4.5,
        reviews: 128,
        images: [
          'https://via.placeholder.com/800x600/D4AF37/FFFFFF?text=صورة+1',
          'https://via.placeholder.com/800x600/2A2A2A/D4AF37?text=صورة+2',
          'https://via.placeholder.com/800x600/D4AF37/FFFFFF?text=صورة+3',
          'https://via.placeholder.com/800x600/2A2A2A/D4AF37?text=صورة+4',
        ],
        colors: ['ذهبي', 'فضي', 'أسود'],
        specs: [
          { icon: 'mdi-weight', label: 'weight', value: '5 كجم' },
          {
            icon: 'mdi-material',
            label: 'material',
            value: 'فينيل عالي الجودة',
          },
          { icon: 'mdi-weather-sunny', label: 'durability', value: '7 سنوات' },
          { icon: 'mdi-water', label: 'waterResistant', value: 'نعم' },
        ],
      };
      this.mainImage = this.product.images[0];

      // تحميل منتجات مشابهة
      this.loadRelatedProducts();
    },

    loadRelatedProducts() {
      // هنا سيتم جلب منتجات مشابهة من نفس التصنيف
      this.relatedProducts = [
        {
          id: 102,
          category: 'furniture',
          title: 'طاولة طعام مودرن',
          image: 'https://via.placeholder.com/400x300/2A2A2A/D4AF37?text=طاولة+طعام',
          price: 1800,
          originalPrice: 1800,
          onSale: false,
          isNew: true,
          minSize: '120',
          maxSize: '200',
          excerpt: 'تصميم عصري بألوان محايدة',
          categoryIcon: 'mdi-table',
          categoryKey: 'furniture',
        },
      ];
    },

    addToCart() {
      if (!this.isAuthenticated) {
        this.$emit('open-login');
        return;
      }

      const cartItem = {
        productId: this.product.id,
        title: this.product.title,
        width: this.width,
        height: this.height,
        area: this.area,
        color: this.selectedColor,
        quality: this.selectedQuality,
        price: this.calculatedPrice,
        image: this.product.images[0],
      };

      this.$emit('add-to-cart', cartItem);
      this.$snackbar.success(this.$t('addedToCart'));
    },

    buyNow() {
      this.addToCart();
      // التوجيه إلى صفحة إتمام الشراء
      this.$router.push('/checkout');
    },

    toggleFavorite() {
      if (!this.isAuthenticated) {
        this.$emit('open-login');
        return;
      }
      this.isFavorite = !this.isFavorite;
      if (this.isFavorite) {
        this.$snackbar.success(this.$t('addedToFavorites'));
      } else {
        this.$snackbar.info(this.$t('removedFromFavorites'));
      }
    },

    openLightbox() {
      this.lightbox = true;
    },

    handleToggleFavorite(data) {
      this.$emit('toggle-favorite', data);
    },

    handleAddToCart(product) {
      this.$emit('add-to-cart', product);
    },
  },
};
</script>

<style scoped>
.product-detail-page {
  min-height: 100vh;
  padding: 2rem 1rem;
}

.text-gold {
  color: #d4af37 !important;
}

.product-gallery {
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.main-image {
  cursor: zoom-in;
  transition: transform 0.3s;
}

.main-image:hover {
  transform: scale(1.02);
}

.thumbnail {
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.3s;
}

.thumbnail:hover {
  transform: scale(1.05);
}

.thumbnail.active {
  border-color: #d4af37;
}

.product-info {
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.price-calculator {
  border-radius: 10px;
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

.gap-4 {
  gap: 1rem;
}

.mr-2 {
  margin-right: 0.5rem;
}

[dir='rtl'] .mr-2 {
  margin-right: 0;
  margin-left: 0.5rem;
}
</style>
