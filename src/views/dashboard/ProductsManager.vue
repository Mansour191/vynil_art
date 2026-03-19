<template>
  <div class="products-manager">
    <!-- شريط التقدم -->
    <transition name="fade">
      <div v-if="syncingAll" class="sync-progress-container">
        <div class="sync-progress-bar" :style="{ width: syncProgress + '%' }"></div>
        <div class="sync-progress-text">
          <i class="fas fa-spinner fa-spin"></i>
          <span>جاري المزامنة... {{ syncProgress }}%</span>
        </div>
      </div>
    </transition>

    <!-- نافذة النتائج -->
    <transition name="slide-up">
      <div v-if="showSyncResults && syncResults" class="sync-results-card">
        <div class="sync-results-header">
          <h4><i class="fas fa-check-circle" style="color: #4caf50"></i> نتائج المزامنة</h4>
          <button @click="showSyncResults = false" class="close-results">×</button>
        </div>
        <div class="sync-results-body">
          <div class="result-item">
            <span class="result-label">⏱️ الوقت:</span>
            <span class="result-value">{{ (syncResults.stats.timeMs / 1000).toFixed(1) }} ث</span>
          </div>
          <div class="result-item">
            <span class="result-label">📦 إضافات:</span>
            <span class="result-value" style="color: #2196f3">{{ syncResults.stats.created }}</span>
          </div>
          <div class="result-item">
            <span class="result-label">🔄 تحديثات:</span>
            <span class="result-value" style="color: #ff9800">{{ syncResults.stats.updated }}</span>
          </div>
          <div v-if="syncResults.stats.failed > 0" class="result-item">
            <span class="result-label">❌ فشل:</span>
            <span class="result-value" style="color: #f44336">{{ syncResults.stats.failed }}</span>
          </div>
        </div>
      </div>
    </transition>
    <!-- رأس الصفحة المتطور -->
    <div class="page-header">
      <div class="header-title">
        <h1>
          <i class="fas fa-box header-icon"></i>
          إدارة المنتجات
        </h1>
        <p class="header-subtitle">عرض وإدارة جميع المنتجات في المتجر</p>
      </div>

      <div class="header-actions">
        <button class="btn-export" @click="exportProducts">
          <i class="fas fa-download"></i>
          <span>تصدير</span>
        </button>
        <button class="btn-primary" @click="openProductModal">
          <i class="fas fa-plus"></i>
          <span>إضافة منتج جديد</span>
        </button>
      </div>

      <button
        class="btn-sync-all"
        @click="syncAllProducts"
        :disabled="syncingAll"
        :class="{ syncing: syncingAll }"
      >
        <i :class="syncingAll ? 'fas fa-spinner fa-spin' : 'fas fa-sync-alt'"></i>
        <span>{{ syncingAll ? 'جاري المزامنة...' : 'مزامنة الكل مع ERPNext' }}</span>
      </button>
    </div>

    <!-- بطاقات الإحصائيات السريعة -->
    <div class="stats-cards">
      <div class="stat-card" v-for="stat in productStats" :key="stat.label">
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

    <!-- شريط الفلاتر والبحث المتقدم -->
    <div class="filters-section">
      <div class="search-wrapper">
        <i class="fas fa-search search-icon"></i>
        <input
          type="text"
          v-model="searchQuery"
          placeholder="ابحث عن منتج..."
          class="search-input"
          @input="debouncedSearch"
        />
        <button v-if="searchQuery" class="clear-search" @click="clearSearch">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="filters-wrapper">
        <select v-model="categoryFilter" class="filter-select">
          <option value="">جميع التصنيفات</option>
          <option v-for="cat in categories" :key="cat.value" :value="cat.value">
            {{ cat.label }}
          </option>
        </select>

        <select v-model="stockFilter" class="filter-select">
          <option value="">جميع حالات المخزون</option>
          <option value="in-stock">متوفر</option>
          <option value="low-stock">مخزون منخفض</option>
          <option value="out-stock">غير متوفر</option>
        </select>

        <select v-model="statusFilter" class="filter-select">
          <option value="">جميع الحالات</option>
          <option value="active">نشط</option>
          <option value="inactive">غير نشط</option>
        </select>

        <button class="btn-filter" @click="showFilters = !showFilters">
          <i class="fas fa-sliders-h"></i>
          <span>فلاتر متقدمة</span>
        </button>
      </div>
    </div>

    <!-- الفلاتر المتقدمة -->
    <transition name="slide">
      <div class="advanced-filters" v-if="showFilters">
        <div class="filter-group">
          <label>نطاق السعر</label>
          <div class="price-range">
            <input type="number" v-model="priceRange.min" placeholder="من" />
            <span> - </span>
            <input type="number" v-model="priceRange.max" placeholder="إلى" />
          </div>
        </div>

        <div class="filter-group">
          <label>تاريخ الإضافة</label>
          <select v-model="dateFilter">
            <option value="">الكل</option>
            <option value="today">اليوم</option>
            <option value="week">آخر 7 أيام</option>
            <option value="month">آخر 30 يوم</option>
            <option value="year">آخر سنة</option>
          </select>
        </div>

        <div class="filter-group">
          <label>تقييم المنتج</label>
          <div class="rating-filter">
            <i
              v-for="star in 5"
              :key="star"
              class="fas fa-star"
              :class="{ active: star <= ratingFilter }"
              @click="ratingFilter = star"
            ></i>
            <span v-if="ratingFilter">({{ ratingFilter }}+)</span>
          </div>
        </div>

        <div class="filter-actions">
          <button class="btn-apply" @click="applyAdvancedFilters">
            <i class="fas fa-check"></i> تطبيق
          </button>
          <button class="btn-reset" @click="resetAdvancedFilters">
            <i class="fas fa-undo"></i> إعادة تعيين
          </button>
        </div>
      </div>
    </transition>

    <!-- عرض المنتجات (شبكة/جدول) -->
    <div class="view-toggle">
      <button class="view-btn" :class="{ active: viewMode === 'grid' }" @click="viewMode = 'grid'">
        <i class="fas fa-th-large"></i>
      </button>
      <button class="view-btn" :class="{ active: viewMode === 'list' }" @click="viewMode = 'list'">
        <i class="fas fa-list"></i>
      </button>
    </div>

    <!-- عرض الشبكة -->
    <transition-group
      v-if="viewMode === 'grid'"
      class="products-grid"
      tag="div"
      name="product-grid"
    >
      <div
        v-for="product in filteredProducts"
        :key="product.id"
        class="product-card"
        @click="viewProduct(product)"
      >
        <div class="card-actions">
          <button class="card-action-btn edit" @click.stop="editProduct(product)">
            <i class="fas fa-edit"></i>
          </button>
          <button class="card-action-btn delete" @click.stop="confirmDelete(product)">
            <i class="fas fa-trash"></i>
          </button>
        </div>

        <div class="product-image">
          <img :src="product.image" :alt="product.name" />
          <span class="stock-badge" :class="getStockClass(product.stock)">
            {{ getStockText(product.stock) }}
          </span>
        </div>

        <div class="product-info">
          <h3 class="product-name">{{ product.name }}</h3>
          <p class="product-category">{{ getCategoryLabel(product.category) }}</p>

          <div class="product-rating">
            <i
              v-for="star in 5"
              :key="star"
              class="fas fa-star"
              :class="{ filled: star <= (product.rating || 4) }"
            >
            </i>
            <span>({{ product.reviews || 0 }})</span>
          </div>

          <div class="product-price">
            <span class="current-price">{{ formatCurrency(product.price) }}</span>
            <span v-if="product.oldPrice" class="old-price">{{ product.oldPrice }} دج</span>
          </div>

          <div class="product-footer">
            <span class="sales-count">{{ product.sales || 0 }} مبيعات</span>
            <span class="status" :class="product.active ? 'active' : 'inactive'">
              {{ product.active ? 'نشط' : 'غير نشط' }}
            </span>
          </div>
        </div>
      </div>
    </transition-group>

    <!-- عرض الجدول -->
    <div v-else class="table-wrapper">
      <table class="products-table">
        <thead>
          <tr>
            <th @click="sortBy('image')">
              الصورة
              <i class="fas fa-sort sort-icon"></i>
            </th>
            <th @click="sortBy('name')">
              اسم المنتج
              <i class="fas fa-sort sort-icon"></i>
            </th>
            <th @click="sortBy('category')">
              التصنيف
              <i class="fas fa-sort sort-icon"></i>
            </th>
            <th @click="sortBy('price')">
              السعر
              <i class="fas fa-sort sort-icon"></i>
            </th>
            <th @click="sortBy('stock')">
              المخزون
              <i class="fas fa-sort sort-icon"></i>
            </th>
            <th @click="sortBy('rating')">
              التقييم
              <i class="fas fa-sort sort-icon"></i>
            </th>
            <th>الحالة</th>
            <th>الإجراءات</th>
            <th class="erpnext-col">حالة ERPNext</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="product in sortedProducts" :key="product.id">
            <td>
              <img :src="product.image" :alt="product.name" class="table-image" />
            </td>
            <td>
              <div class="table-product-name">
                <strong>{{ product.name }}</strong>
                <small>{{ product.shortDesc }}</small>
              </div>
            </td>
            <td>{{ getCategoryLabel(product.category) }}</td>
            <td>
              <span class="table-price">{{ formatPrice(product.price) }}</span>
            </td>
            <td>
              <div class="stock-indicator">
                <div class="stock-bar">
                  <div
                    class="stock-fill"
                    :style="{ width: getStockPercentage(product.stock) + '%' }"
                    :class="getStockClass(product.stock)"
                  ></div>
                </div>
                <span>{{ product.stock }}</span>
              </div>
            </td>
            <td>
              <div class="table-rating">
                <i
                  v-for="star in 5"
                  :key="star"
                  class="fas fa-star"
                  :class="{ filled: star <= (product.rating || 4) }"
                >
                </i>
              </div>
            </td>
            <td>
              <span :class="['table-status', product.active ? 'active' : 'inactive']">
                {{ product.active ? 'نشط' : 'غير نشط' }}
              </span>
            </td>
            <td class="table-actions">
              <button class="table-action view" @click="viewProduct(product)">
                <i class="fas fa-eye"></i>
              </button>
              <button class="table-action edit" @click="editProduct(product)">
                <i class="fas fa-edit"></i>
              </button>
              <button class="table-action delete" @click="confirmDelete(product)">
                <i class="fas fa-trash"></i>
              </button>
            </td>
            <td class="erpnext-col">
              <div class="erpnext-status" :class="{ synced: product.erpnextSynced }">
                <i :class="product.erpnextSynced ? 'fas fa-check-circle' : 'fas fa-clock'"></i>
                <span>{{ product.erpnextSynced ? 'متزامن' : 'قيد الانتظار' }}</span>
                <button
                  v-if="!product.erpnextSynced"
                  class="sync-btn-small"
                  @click.stop="syncSingleProduct(product)"
                  title="مزامنة مع ERPNext"
                >
                  <i class="fas fa-sync-alt"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div class="pagination">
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

    <!-- نافذة إضافة/تعديل المنتج -->
    <transition name="modal">
      <div class="modal-overlay" v-if="showProductModal" @click.self="closeModal">
        <div class="modal-container">
          <div class="modal-header">
            <h2>{{ modalTitle }}</h2>
            <button class="close-modal" @click="closeModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <form @submit.prevent="saveProduct" class="product-form">
              <!-- حقول أساسية -->
              <div class="form-section">
                <h3>معلومات أساسية</h3>

                <div class="form-row">
                  <div class="form-group">
                    <label>اسم المنتج <span class="required">*</span></label>
                    <input
                      type="text"
                      v-model="productForm.name"
                      required
                      placeholder="أدخل اسم المنتج"
                    />
                  </div>

                  <div class="form-group">
                    <label>التصنيف <span class="required">*</span></label>
                    <select v-model="productForm.category" required>
                      <option value="">اختر التصنيف</option>
                      <option v-for="cat in categories" :key="cat.value" :value="cat.value">
                        {{ cat.label }}
                      </option>
                    </select>
                  </div>
                </div>

                <div class="form-group">
                  <label>وصف قصير</label>
                  <input
                    type="text"
                    v-model="productForm.shortDesc"
                    placeholder="وصف مختصر للمنتج"
                  />
                </div>

                <div class="form-group">
                  <label>وصف كامل</label>
                  <textarea
                    v-model="productForm.description"
                    rows="4"
                    placeholder="وصف تفصيلي للمنتج"
                  ></textarea>
                </div>
              </div>

              <!-- السعر والمخزون -->
              <div class="form-section">
                <h3>السعر والمخزون</h3>

                <div class="form-row">
                  <div class="form-group">
                    <label>السعر <span class="required">*</span></label>
                    <div class="price-input">
                      <input
                        type="number"
                        v-model="productForm.price"
                        min="0"
                        step="0.01"
                        required
                      />
                      <span class="currency">دج</span>
                    </div>
                  </div>

                  <div class="form-group">
                    <label>السعر القديم</label>
                    <div class="price-input">
                      <input type="number" v-model="productForm.oldPrice" min="0" step="0.01" />
                      <span class="currency">دج</span>
                    </div>
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label>المخزون <span class="required">*</span></label>
                    <input type="number" v-model="productForm.stock" min="0" required />
                  </div>

                  <div class="form-group">
                    <label>SKU</label>
                    <input type="text" v-model="productForm.sku" placeholder="رمز المنتج" />
                  </div>
                </div>
              </div>

              <!-- الصور -->
              <div class="form-section">
                <h3>صور المنتج</h3>

                <div class="image-upload-area">
                  <div class="image-preview" v-if="productForm.imagePreview">
                    <img :src="productForm.imagePreview" alt="Preview" />
                    <button class="remove-image" @click.prevent="removeImage">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>

                  <div class="upload-box" @click="triggerFileInput">
                    <i class="fas fa-cloud-upload-alt"></i>
                    <p>انقر لرفع صورة</p>
                    <small>PNG, JPG, GIF (max. 2MB)</small>
                    <input
                      type="file"
                      ref="fileInput"
                      @change="handleImageUpload"
                      accept="image/*"
                      style="display: none"
                    />
                  </div>
                </div>
              </div>

              <!-- خيارات إضافية -->
              <div class="form-section">
                <h3>خيارات إضافية</h3>

                <div class="form-row">
                  <div class="form-group">
                    <label>حالة المنتج</label>
                    <div class="toggle-switch">
                      <input type="checkbox" v-model="productForm.active" id="active-toggle" />
                      <label for="active-toggle"></label>
                      <span>{{ productForm.active ? 'نشط' : 'غير نشط' }}</span>
                    </div>
                  </div>

                  <div class="form-group">
                    <label>منتج مميز</label>
                    <div class="toggle-switch">
                      <input type="checkbox" v-model="productForm.featured" id="featured-toggle" />
                      <label for="featured-toggle"></label>
                      <span>{{ productForm.featured ? 'نعم' : 'لا' }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="form-actions">
                <button type="button" class="btn-cancel" @click="closeModal">إلغاء</button>
                <button type="submit" class="btn-save">
                  <i class="fas fa-save"></i>
                  {{ isEditing ? 'تحديث المنتج' : 'إضافة المنتج' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>

    <!-- نافذة تأكيد الحذف -->
    <transition name="modal">
      <div class="modal-overlay" v-if="showDeleteModal" @click.self="showDeleteModal = false">
        <div class="modal-container delete-modal">
          <div class="modal-header">
            <h2>تأكيد الحذف</h2>
            <button class="close-modal" @click="showDeleteModal = false">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <div class="delete-icon">
              <i class="fas fa-exclamation-triangle"></i>
            </div>
            <p>هل أنت متأكد من حذف المنتج</p>
            <p class="delete-product-name">"{{ productToDelete?.name }}"؟</p>
            <p class="delete-warning">لا يمكن التراجع عن هذا الإجراء</p>
          </div>

          <div class="modal-footer">
            <button class="btn-cancel" @click="showDeleteModal = false">إلغاء</button>
            <button class="btn-delete" @click="deleteProduct">
              <i class="fas fa-trash"></i>
              حذف
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- نافذة عرض المنتج -->
    <transition name="modal">
      <div class="modal-overlay" v-if="showViewModal" @click.self="closeViewModal">
        <div class="modal-container view-modal">
          <div class="modal-header">
            <h2>تفاصيل المنتج</h2>
            <button class="close-modal" @click="closeViewModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body" v-if="selectedProduct">
            <div class="product-details">
              <div class="detail-image">
                <img :src="selectedProduct.image" :alt="selectedProduct.name" />
              </div>

              <div class="detail-info">
                <h3>{{ selectedProduct.name }}</h3>
                <p class="detail-category">{{ getCategoryLabel(selectedProduct.category) }}</p>

                <div class="detail-rating">
                  <i
                    v-for="star in 5"
                    :key="star"
                    class="fas fa-star"
                    :class="{ filled: star <= (selectedProduct.rating || 4) }"
                  >
                  </i>
                  <span>({{ selectedProduct.reviews || 0 }} تقييم)</span>
                </div>

                <div class="detail-price">
                  <span class="current">{{ selectedProduct.price }} دج</span>
                  <span v-if="selectedProduct.oldPrice" class="old">
                    {{ selectedProduct.oldPrice }} دج
                  </span>
                </div>

                <div class="detail-stock">
                  <span>المخزون:</span>
                  <span :class="getStockClass(selectedProduct.stock)">
                    {{ getStockText(selectedProduct.stock) }}
                  </span>
                </div>

                <div class="detail-desc">
                  <h4>الوصف</h4>
                  <p>{{ selectedProduct.description || 'لا يوجد وصف' }}</p>
                </div>

                <div class="detail-meta">
                  <div class="meta-item">
                    <i class="fas fa-hashtag"></i>
                    <span>SKU: {{ selectedProduct.sku || 'غير محدد' }}</span>
                  </div>
                  <div class="meta-item">
                    <i class="fas fa-calendar"></i>
                    <span>تاريخ الإضافة: {{ selectedProduct.createdAt || 'غير محدد' }}</span>
                  </div>
                  <div class="meta-item">
                    <i class="fas fa-shopping-cart"></i>
                    <span>المبيعات: {{ selectedProduct.sales || 0 }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-edit" @click="editFromView">
              <i class="fas fa-edit"></i>
              تعديل
            </button>
            <button class="btn-close" @click="closeViewModal">إغلاق</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import { debounce } from 'lodash';
import ProductSyncService from '@/integration/services/ProductSyncService';
import CurrencyService from '@/integration/services/CurrencyService';

export default {
  name: 'ProductsManager',
  data() {
    return {
      // بيانات المنتجات
      products: [
        {
          id: 1,
          name: 'ملصق حائط زهور طبيعية',
          shortDesc: 'تصميم عصري بألوان زاهية',
          category: 'walls',
          price: 45,
          oldPrice: 65,
          stock: 23,
          active: true,
          featured: true,
          rating: 4.5,
          reviews: 12,
          sales: 34,
          sku: 'WAL-001',
          image: 'https://images.unsplash.com/photo-1613545325278-f24b0cae1224?w=200',
          description:
            'ملصق حائط بتصميم زهور طبيعية ثلاثية الأبعاد، يضفي لمسة جمالية على جدران منزلك.',
          createdAt: '2024-01-15',
        },
        {
          id: 2,
          name: 'ملصق باب خشبي كلاسيكي',
          shortDesc: 'تصميم خشبي أنيق',
          category: 'doors',
          price: 89,
          oldPrice: 120,
          stock: 5,
          active: true,
          featured: false,
          rating: 4.2,
          reviews: 8,
          sales: 15,
          sku: 'DR-002',
          image: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=200',
          description: 'ملصق باب بتصميم خشبي كلاسيكي يضفي مظهراً فخماً على الأبواب الداخلية.',
          createdAt: '2024-01-20',
        },
        {
          id: 3,
          name: 'إطار سيارة رياضي أحمر',
          shortDesc: 'إطارات جانبية لامعة',
          category: 'cars',
          price: 120,
          stock: 0,
          active: false,
          featured: false,
          rating: 4.8,
          reviews: 5,
          sales: 8,
          sku: 'CAR-003',
          image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=200',
          description: 'إطارات جانبية للسيارات بتصميم رياضي لامع، تضفي مظهراً رياضياً على سيارتك.',
          createdAt: '2024-02-01',
        },
      ],
      syncingAll: false,
      syncProgress: 0,
      syncResults: null,
      showSyncResults: false,
      loading: false,

      // الفلاتر
      searchQuery: '',
      categoryFilter: '',
      stockFilter: '',
      statusFilter: '',
      priceRange: { min: '', max: '' },
      dateFilter: '',
      ratingFilter: 0,
      showFilters: false,

      // طرق العرض
      viewMode: 'grid',

      // الترتيب
      sortKey: 'name',
      sortOrder: 'asc',

      // Pagination
      currentPage: 1,
      itemsPerPage: 9,

      // حالات النوافذ
      showProductModal: false,
      showDeleteModal: false,
      showViewModal: false,

      // المنتج المحدد
      selectedProduct: null,
      productToDelete: null,
      isEditing: false,

      // نموذج المنتج
      productForm: {
        name: '',
        shortDesc: '',
        category: '',
        price: 0,
        oldPrice: null,
        stock: 0,
        sku: '',
        active: true,
        featured: false,
        description: '',
        image: null,
        imagePreview: '',
      },

      // التصنيفات
      categories: [
        { value: 'furniture', label: 'أثاث', icon: 'couch', count: 23 },
        { value: 'doors', label: 'أبواب', icon: 'door-open', count: 15 },
        { value: 'walls', label: 'جدران', icon: 'paint-roller', count: 34 },
        { value: 'ceilings', label: 'أسقف', icon: 'arrow-up', count: 12 },
        { value: 'tiles', label: 'بلاط', icon: 'border-all', count: 18 },
        { value: 'kitchens', label: 'مطابخ', icon: 'utensils', count: 9 },
        { value: 'cars', label: 'سيارات', icon: 'car', count: 21 },
      ],

      productStats: [
        { label: 'إجمالي المنتجات', value: '156', icon: 'fas fa-box', color: '#d4af37', trend: 12 },
        {
          label: 'منتجات نشطة',
          value: '134',
          icon: 'fas fa-check-circle',
          color: '#4CAF50',
          trend: 8,
        },
        {
          label: 'منخفض المخزون',
          value: '12',
          icon: 'fas fa-exclamation-triangle',
          color: '#FF9800',
          trend: -5,
        },
        {
          label: 'غير متوفر',
          value: '10',
          icon: 'fas fa-times-circle',
          color: '#f44336',
          trend: 3,
        },
      ],
    };
  },

  computed: {
    // المنتجات المفلترة
    filteredProducts() {
      return this.products.filter((product) => {
        // بحث
        const matchesSearch =
          !this.searchQuery ||
          product.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          product.description?.toLowerCase().includes(this.searchQuery.toLowerCase());

        // تصنيف
        const matchesCategory = !this.categoryFilter || product.category === this.categoryFilter;

        // مخزون
        const matchesStock =
          !this.stockFilter ||
          (this.stockFilter === 'in-stock'
            ? product.stock > 10
            : this.stockFilter === 'low-stock'
            ? product.stock > 0 && product.stock <= 10
            : this.stockFilter === 'out-stock'
            ? product.stock === 0
            : true);

        // حالة
        const matchesStatus =
          !this.statusFilter || (this.statusFilter === 'active' ? product.active : !product.active);

        // سعر
        const matchesPrice =
          (!this.priceRange.min || product.price >= this.priceRange.min) &&
          (!this.priceRange.max || product.price <= this.priceRange.max);

        // تقييم
        const matchesRating = !this.ratingFilter || (product.rating || 0) >= this.ratingFilter;

        return (
          matchesSearch &&
          matchesCategory &&
          matchesStock &&
          matchesStatus &&
          matchesPrice &&
          matchesRating
        );
      });
    },

    // المنتجات المرتبة
    sortedProducts() {
      const sorted = [...this.filteredProducts];
      sorted.sort((a, b) => {
        let aVal = a[this.sortKey];
        let bVal = b[this.sortKey];

        if (this.sortKey === 'price' || this.sortKey === 'stock' || this.sortKey === 'rating') {
          return this.sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
        }

        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();

        if (this.sortOrder === 'asc') {
          return aVal.localeCompare(bVal);
        } else {
          return bVal.localeCompare(aVal);
        }
      });
      return sorted;
    },

    // المنتجات المعروضة (مع pagination)
    displayedProducts() {
      const start = (this.currentPage - 1) * this.itemsPerPage;
      const end = start + this.itemsPerPage;
      return this.sortedProducts.slice(start, end);
    },

    // إجمالي الصفحات
    totalPages() {
      return Math.ceil(this.filteredProducts.length / this.itemsPerPage);
    },

    // الصفحات المعروضة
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

    modalTitle() {
      return this.isEditing ? 'تعديل المنتج' : 'إضافة منتج جديد';
    },
  },

  methods: {
    formatPrice(value) {
      // 👈 غير الاسم من formatCurrency إلى formatPrice
      return CurrencyService.formatAmount(value);
    },

    formatCurrency(value) {
      return this.formatPrice(value); // أو استدعاء الخدمة مباشرة
    },

    // الحصول على تصنيف
    getCategoryLabel(value) {
      const cat = this.categories.find((c) => c.value === value);
      return cat ? cat.label : value;
    },

    // حالة المخزون
    getStockClass(stock) {
      if (stock === 0) return 'out-stock';
      if (stock <= 10) return 'low-stock';
      return 'in-stock';
    },

    getStockText(stock) {
      if (stock === 0) return 'غير متوفر';
      if (stock <= 10) return 'مخزون منخفض';
      return 'متوفر';
    },

    getStockPercentage(stock) {
      const max = 50;
      return Math.min(100, (stock / max) * 100);
    },

    // بحث متأخر
    debouncedSearch: debounce(function () {
      this.currentPage = 1;
    }, 300),

    clearSearch() {
      this.searchQuery = '';
      this.currentPage = 1;
    },

    // ترتيب
    sortBy(key) {
      if (this.sortKey === key) {
        this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
      } else {
        this.sortKey = key;
        this.sortOrder = 'asc';
      }
    },

    // فلاتر متقدمة
    applyAdvancedFilters() {
      this.showFilters = false;
      this.currentPage = 1;
    },

    resetAdvancedFilters() {
      this.priceRange = { min: '', max: '' };
      this.dateFilter = '';
      this.ratingFilter = 0;
      this.showFilters = false;
    },

    // فتح نافذة المنتج
    openProductModal() {
      this.isEditing = false;
      this.resetForm();
      this.showProductModal = true;
    },

    // تعديل منتج
    editProduct(product) {
      this.isEditing = true;
      this.selectedProduct = product;
      this.productForm = {
        name: product.name,
        shortDesc: product.shortDesc || '',
        category: product.category,
        price: product.price,
        oldPrice: product.oldPrice || null,
        stock: product.stock,
        sku: product.sku || '',
        active: product.active,
        featured: product.featured || false,
        description: product.description || '',
        image: null,
        imagePreview: product.image,
      };
      this.showProductModal = true;
    },

    // عرض منتج
    viewProduct(product) {
      this.selectedProduct = product;
      this.showViewModal = true;
    },

    closeViewModal() {
      this.showViewModal = false;
      this.selectedProduct = null;
    },

    editFromView() {
      this.closeViewModal();
      this.editProduct(this.selectedProduct);
    },

    // تأكيد الحذف
    confirmDelete(product) {
      this.productToDelete = product;
      this.showDeleteModal = true;
    },

    // حذف منتج
    deleteProduct() {
      if (this.productToDelete) {
        this.products = this.products.filter((p) => p.id !== this.productToDelete.id);
        this.showDeleteModal = false;
        this.productToDelete = null;
      }
    },

    // حفظ المنتج
    saveProduct() {
      if (this.isEditing) {
        const index = this.products.findIndex((p) => p.id === this.selectedProduct.id);
        if (index !== -1) {
          this.products[index] = {
            ...this.selectedProduct,
            ...this.productForm,
            image: this.productForm.imagePreview || this.selectedProduct.image,
          };
        }
      } else {
        const newProduct = {
          id: this.products.length + 1,
          ...this.productForm,
          image: this.productForm.imagePreview || 'https://via.placeholder.com/200',
          sales: 0,
          rating: 0,
          reviews: 0,
          createdAt: new Date().toISOString().split('T')[0],
        };
        this.products.push(newProduct);
      }

      this.closeModal();
    },

    // رفع صورة
    triggerFileInput() {
      this.$refs.fileInput.click();
    },

    handleImageUpload(event) {
      const file = event.target.files[0];
      if (file) {
        if (file.size > 2 * 1024 * 1024) {
          alert('حجم الصورة يجب أن يكون أقل من 2MB');
          return;
        }

        this.productForm.image = file;
        const reader = new FileReader();
        reader.onload = (e) => {
          this.productForm.imagePreview = e.target.result;
        };
        reader.readAsDataURL(file);
      }
    },

    removeImage() {
      this.productForm.image = null;
      this.productForm.imagePreview = '';
      this.$refs.fileInput.value = '';
    },

    // إغلاق النافذة
    closeModal() {
      this.showProductModal = false;
      this.resetForm();
    },

    // إعادة تعيين النموذج
    resetForm() {
      this.productForm = {
        name: '',
        shortDesc: '',
        category: '',
        price: 0,
        oldPrice: null,
        stock: 0,
        sku: '',
        active: true,
        featured: false,
        description: '',
        image: null,
        imagePreview: '',
      };
      this.selectedProduct = null;
      this.isEditing = false;
    },

    // تصدير المنتجات
    exportProducts() {
      const data = this.filteredProducts.map((p) => ({
        الاسم: p.name,
        التصنيف: this.getCategoryLabel(p.category),
        السعر: p.price,
        المخزون: p.stock,
        الحالة: p.active ? 'نشط' : 'غير نشط',
      }));
      console.log('Export data:', data);
    },

    // مزامنة منتج واحد مع ERPNext
    async syncSingleProduct(product) {
      try {
        this.loading = true;
        const result = await ProductSyncService.syncSingleProduct(product.id);
        if (result.success) {
          product.erpnextSynced = true;
          this.$toast?.success('تمت المزامنة بنجاح');
        } else {
          this.$toast?.error('فشلت المزامنة');
        }
      } catch (error) {
        console.error('Sync error:', error);
        this.$toast?.error('حدث خطأ أثناء المزامنة');
      } finally {
        this.loading = false;
      }
    },

    // مزامنة جميع المنتجات
    async syncAllProducts() {
      if (this.syncingAll) return;

      const confirmResult = await this.showConfirmDialog(
        'تأكيد المزامنة',
        'هل أنت متأكد من مزامنة جميع المنتجات مع ERPNext؟',
        'سيتم إنشاء وتحديث المنتجات في نظام ERPNext'
      );

      if (!confirmResult) return;

      this.syncingAll = true;
      this.syncProgress = 0;
      this.showSyncResults = false;
      this.showNotification('info', 'جاري مزامنة المنتجات مع ERPNext...');

      try {
        const progressInterval = setInterval(() => {
          if (this.syncProgress < 90) {
            this.syncProgress += 10;
          }
        }, 500);

        const result = await ProductSyncService.syncProducts({
          create: true,
          update: true,
          delete: false,
        });

        clearInterval(progressInterval);
        this.syncProgress = 100;
        this.syncResults = result;
        this.showSyncResults = true;

        if (result.success) {
          const successMessage = this.formatSyncResultMessage(result);
          this.showNotification('success', successMessage, 8000);
          await this.fetchProducts();
          this.showSyncSummary(result);
        } else {
          throw new Error(result.message || 'فشلت المزامنة');
        }
      } catch (error) {
        console.error('Sync error:', error);
        this.showNotification('error', `❌ فشلت المزامنة: ${error.message}`, 6000);
        this.syncProgress = 0;
      } finally {
        this.syncingAll = false;
        setTimeout(() => {
          this.syncProgress = 0;
        }, 2000);
      }
    },

    // تنسيق رسالة النتيجة
    formatSyncResultMessage(result) {
      const { created, updated, failed } = result.stats;
      let message = '✅ تمت المزامنة بنجاح!\n\n';
      if (created > 0) message += `📦 تمت إضافة ${created} منتج جديد\n`;
      if (updated > 0) message += `🔄 تم تحديث ${updated} منتج\n`;
      if (failed > 0) message += `❌ فشل مزامنة ${failed} منتج\n`;
      return message;
    },

    // عرض ملخص المزامنة
    showSyncSummary(result) {
      const { created, updated, failed, timeMs } = result.stats;
      this.$swal?.fire({
        title: 'نتيجة المزامنة',
        html: `
        <div style="text-align: right; direction: rtl;">
          <p style="margin: 10px 0; color: #4CAF50;">✅ تمت المزامنة بنجاح</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 10px; margin: 15px 0;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
              <span>⏱️ الوقت المستغرق:</span>
              <strong>${(timeMs / 1000).toFixed(1)} ثانية</strong>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
              <span>📦 منتجات جديدة:</span>
              <strong style="color: #2196F3;">${created}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
              <span>🔄 منتجات محدثة:</span>
              <strong style="color: #FF9800;">${updated}</strong>
            </div>
            ${
              failed > 0
                ? `
            <div style="display: flex; justify-content: space-between; margin-top: 8px; padding-top: 8px; border-top: 1px solid #ddd;">
              <span>❌ فشل:</span>
              <strong style="color: #f44336;">${failed}</strong>
            </div>`
                : ''
            }
          </div>
        </div>
      `,
        icon: created > 0 || updated > 0 ? 'success' : 'info',
        confirmButtonText: 'حسناً',
        confirmButtonColor: '#d4af37',
      });
    },

    // نافذة تأكيد
    async showConfirmDialog(title, message, details) {
      const result = await this.$swal?.fire({
        title,
        html: `
        <div style="text-align: right; direction: rtl;">
          <p style="margin-bottom: 10px;">${message}</p>
          <p style="color: #666; font-size: 0.9rem;">${details}</p>
        </div>
      `,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'نعم، مزامنة',
        cancelButtonText: 'إلغاء',
        confirmButtonColor: '#d4af37',
        cancelButtonColor: '#999',
      });
      return result?.isConfirmed;
    },

    // عرض الإشعارات
    showNotification(type, message, duration = 4000) {
      this.$toast?.[type]?.(message, { duration });
      console.log(`${type}: ${message}`);
    },

    // جلب المنتجات (وهمي)
    async fetchProducts() {
      console.log('جاري تحديث قائمة المنتجات...');
    },
  },

  watch: {
    searchQuery() {
      this.currentPage = 1;
    },
    categoryFilter() {
      this.currentPage = 1;
    },
    stockFilter() {
      this.currentPage = 1;
    },
    statusFilter() {
      this.currentPage = 1;
    },
  },
};
</script>

<style scoped>
@import '@/assets/theme.css';
/* تحسينات الخط في ProductsManager */

/* تحسين عنوان الصفحة */
.page-header h1 {
  font-family: var(--font-heading);
  font-size: var(--text-3xl);
  font-weight: var(--font-bold);
}

.header-subtitle {
  font-size: var(--text-sm);
  color: var(--text-dim);
}

/* تحسين بطاقات المنتجات */
.product-name {
  font-size: var(--text-base);
  font-weight: var(--font-semibold);
}

.product-category {
  font-size: var(--text-xs);
  font-weight: var(--font-medium);
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.current-price {
  font-size: var(--text-xl);
  font-weight: var(--font-bold);
}

.old-price {
  font-size: var(--text-xs);
}

/* تحسين جدول المنتجات */
.products-table th {
  font-size: var(--text-xs);
  font-weight: var(--font-semibold);
}

.products-table td {
  font-size: var(--text-sm);
}

.stock-badge {
  font-size: var(--text-xs);
  font-weight: var(--font-semibold);
}

.products-manager {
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

.btn-primary::before,
.btn-export::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: width 0.6s, height 0.6s;
}

.btn-primary:hover::before,
.btn-export:hover::before {
  width: 300px;
  height: 300px;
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
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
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

.filter-group label {
  display: block;
  color: var(--text-dim);
  margin-bottom: 8px;
  font-size: 0.9rem;
}

.price-range {
  display: flex;
  align-items: center;
  gap: 10px;
}

.price-range input {
  flex: 1;
  padding: 10px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
}

.rating-filter {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--text-dim);
}

.rating-filter i {
  cursor: pointer;
  transition: color 0.3s;
}

.rating-filter i.active {
  color: var(--gold-1);
  text-shadow: var(--gold-glow);
}

.filter-actions {
  display: flex;
  gap: 10px;
  align-items: flex-end;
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

/* ===== عرض الشبكة ===== */
.view-toggle {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-bottom: 20px;
}

.view-btn {
  width: 45px;
  height: 45px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  color: var(--text-dim);
  cursor: pointer;
  transition: var(--transition-smooth);
}

.view-btn.active {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-color: transparent;
}

.view-btn:hover {
  transform: translateY(-2px);
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.product-card {
  background: var(--bg-card);
  border-radius: 24px;
  border: 1px solid var(--border-light);
  overflow: hidden;
  transition: var(--transition-smooth);
  cursor: pointer;
  position: relative;
  animation: cardAppear 0.5s ease;
}

@keyframes cardAppear {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.product-card:hover {
  transform: translateY(-8px);
  border-color: var(--gold-1);
  box-shadow: var(--shadow-gold-strong);
}

.card-actions {
  position: absolute;
  top: 10px;
  left: 10px;
  display: flex;
  gap: 8px;
  opacity: 0;
  transform: translateX(10px);
  transition: var(--transition-smooth);
  z-index: 2;
}

.product-card:hover .card-actions {
  opacity: 1;
  transform: translateX(0);
}

.card-action-btn {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: var(--transition-smooth);
  background: var(--bg-card);
  color: var(--gold-1);
  border: 1px solid var(--border-light);
}

.card-action-btn.edit:hover {
  background: var(--info);
  color: white;
}

.card-action-btn.delete:hover {
  background: var(--danger);
  color: white;
}

.product-image {
  height: 200px;
  position: relative;
  overflow: hidden;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s;
}

.product-card:hover .product-image img {
  transform: scale(1.1);
}

.stock-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 5px 12px;
  border-radius: 30px;
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stock-badge.in-stock {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
  border: 1px solid #4caf50;
}

.stock-badge.low-stock {
  background: rgba(255, 152, 0, 0.2);
  color: #ff9800;
  border: 1px solid #ff9800;
}

.stock-badge.out-stock {
  background: rgba(244, 67, 54, 0.2);
  color: #f44336;
  border: 1px solid #f44336;
}

.product-info {
  padding: 20px;
}

.product-name {
  color: white;
  font-size: 1.1rem;
  margin-bottom: 5px;
  font-weight: 600;
}

.product-category {
  color: var(--gold-1);
  font-size: 0.85rem;
  margin-bottom: 10px;
}

.product-rating {
  margin-bottom: 10px;
}

.product-rating i {
  color: var(--text-dim);
  font-size: 0.8rem;
  margin-left: 2px;
}

.product-rating i.filled {
  color: var(--gold-1);
  text-shadow: var(--gold-glow);
}

.product-price {
  margin-bottom: 15px;
}

.current-price {
  color: white;
  font-size: 1.3rem;
  font-weight: 700;
  margin-left: 8px;
}

.old-price {
  color: var(--text-dim);
  font-size: 0.9rem;
  text-decoration: line-through;
}

.product-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 15px;
  border-top: 1px solid var(--border-light);
}

.sales-count {
  color: var(--text-dim);
  font-size: 0.85rem;
}

.status {
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
}

.status.active {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
}

.status.inactive {
  background: rgba(244, 67, 54, 0.2);
  color: #f44336;
}

/* ===== عرض الجدول ===== */
.table-wrapper {
  background: var(--bg-card);
  border-radius: 24px;
  padding: 20px;
  overflow-x: auto;
  margin-bottom: 30px;
  border: 1px solid var(--border-light);
}

.products-table {
  width: 100%;
  border-collapse: collapse;
}

.products-table th {
  text-align: right;
  padding: 15px;
  color: var(--text-dim);
  font-weight: 600;
  font-size: 0.9rem;
  border-bottom: 2px solid var(--border-light);
  cursor: pointer;
  transition: color 0.3s;
}

.products-table th:hover {
  color: var(--gold-1);
}

.sort-icon {
  margin-right: 5px;
  font-size: 0.8rem;
  opacity: 0.5;
}

.products-table td {
  padding: 15px;
  border-bottom: 1px solid var(--border-light);
  color: var(--text-secondary);
}

.table-image {
  width: 50px;
  height: 50px;
  border-radius: 12px;
  object-fit: cover;
}

.table-product-name {
  display: flex;
  flex-direction: column;
}

.table-product-name small {
  color: var(--text-dim);
  font-size: 0.8rem;
  margin-top: 3px;
}

.table-price {
  color: var(--gold-1);
  font-weight: 600;
}

.stock-indicator {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 100px;
}

.stock-bar {
  flex: 1;
  height: 6px;
  background: var(--bg-primary);
  border-radius: 3px;
  overflow: hidden;
}

.stock-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.3s;
}

.stock-fill.in-stock {
  background: #4caf50;
}

.stock-fill.low-stock {
  background: #ff9800;
}

.stock-fill.out-stock {
  background: #f44336;
}

.table-rating i {
  color: var(--text-dim);
  font-size: 0.8rem;
  margin-left: 2px;
}

.table-rating i.filled {
  color: var(--gold-1);
}

.table-status {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
}

.table-status.active {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
}

.table-status.inactive {
  background: rgba(244, 67, 54, 0.2);
  color: #f44336;
}

.table-actions {
  display: flex;
  gap: 8px;
}

.table-action {
  width: 35px;
  height: 35px;
  border-radius: 10px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: var(--transition-smooth);
  background: var(--bg-primary);
  color: var(--text-dim);
}

.table-action.view:hover {
  background: var(--info);
  color: white;
}

.table-action.edit:hover {
  background: var(--gold-1);
  color: var(--bg-deep);
}

.table-action.delete:hover {
  background: var(--danger);
  color: white;
}

/* ===== Pagination ===== */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  margin-top: 30px;
}

.page-btn {
  width: 45px;
  height: 45px;
  border-radius: 14px;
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
  border-radius: 32px;
  width: 90%;
  max-width: 700px;
  max-height: 90vh;
  overflow-y: auto;
  border: 1px solid var(--border-glow);
  box-shadow: var(--shadow-xl), var(--shadow-gold-strong);
  animation: modalSlideUp 0.4s ease;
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
  padding: 25px;
  border-bottom: 1px solid var(--border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--bg-sidebar);
  border-radius: 32px 32px 0 0;
}

.modal-header h2 {
  color: white;
  font-size: 1.5rem;
  display: flex;
  align-items: center;
  gap: 10px;
}

.close-modal {
  width: 40px;
  height: 40px;
  border-radius: 12px;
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

/* ===== النموذج ===== */
.product-form .form-section {
  margin-bottom: 30px;
  padding: 20px;
  background: var(--bg-primary);
  border-radius: 20px;
}

.form-section h3 {
  color: var(--gold-1);
  font-size: 1.1rem;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-light);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  color: var(--text-secondary);
  margin-bottom: 8px;
  font-size: 0.9rem;
  font-weight: 500;
}

.required {
  color: var(--danger);
  margin-right: 3px;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 14px 16px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 16px;
  color: white;
  font-size: 0.95rem;
  transition: var(--transition-smooth);
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--gold-1);
  box-shadow: var(--shadow-gold);
}

.price-input {
  position: relative;
}

.price-input input {
  padding-left: 60px;
}

.currency {
  position: absolute;
  left: 15px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gold-1);
  font-weight: 600;
}

/* ===== رفع الصور ===== */
.image-upload-area {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 20px;
  min-height: 150px;
}

.image-preview {
  position: relative;
  width: 100%;
  height: 150px;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid var(--border-light);
}

.image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-image {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--danger);
  color: white;
  border: none;
  cursor: pointer;
  transition: var(--transition-smooth);
}

.remove-image:hover {
  transform: scale(1.1);
}

.upload-box {
  border: 2px dashed var(--border-light);
  border-radius: 16px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: var(--transition-smooth);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 150px;
}

.upload-box:hover {
  border-color: var(--gold-1);
  background: rgba(212, 175, 55, 0.05);
}

.upload-box i {
  font-size: 2.5rem;
  color: var(--gold-1);
  margin-bottom: 10px;
}

.upload-box p {
  color: white;
  margin-bottom: 5px;
}

.upload-box small {
  color: var(--text-dim);
  font-size: 0.8rem;
}

/* ===== Toggle Switch ===== */
.toggle-switch {
  display: flex;
  align-items: center;
  gap: 10px;
}

.toggle-switch input[type='checkbox'] {
  display: none;
}

.toggle-switch label {
  width: 50px;
  height: 26px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 30px;
  position: relative;
  cursor: pointer;
  transition: background 0.3s;
}

.toggle-switch label::after {
  content: '';
  position: absolute;
  width: 22px;
  height: 22px;
  background: var(--gold-1);
  border-radius: 50%;
  top: 1px;
  right: 1px;
  transition: transform 0.3s;
}

.toggle-switch input:checked + label {
  background: var(--gold-gradient);
}

.toggle-switch input:checked + label::after {
  transform: translateX(-24px);
  background: var(--bg-deep);
}

.toggle-switch span {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

/* ===== أزرار النموذج ===== */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 30px;
}

.btn-cancel,
.btn-save {
  padding: 16px 32px;
  border: none;
  border-radius: 16px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition-smooth);
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-cancel {
  background: var(--bg-primary);
  color: var(--text-secondary);
  border: 1px solid var(--border-light);
}

.btn-save {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  box-shadow: var(--shadow-gold);
}

.btn-cancel:hover,
.btn-save:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-gold-strong);
}

/* ===== نافذة الحذف ===== */
.delete-modal {
  max-width: 450px;
}

.delete-icon {
  text-align: center;
  font-size: 4rem;
  color: var(--danger);
  margin-bottom: 20px;
  animation: shake 0.5s ease;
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

.modal-body p {
  text-align: center;
  color: var(--text-secondary);
  margin-bottom: 5px;
}

.delete-product-name {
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

.modal-footer {
  padding: 20px 25px;
  border-top: 1px solid var(--border-light);
  display: flex;
  justify-content: flex-end;
  gap: 15px;
}

.btn-delete {
  padding: 14px 28px;
  background: var(--danger);
  color: white;
  border: none;
  border-radius: 14px;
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

/* ===== نافذة عرض المنتج ===== */
.view-modal {
  max-width: 800px;
}

.product-details {
  display: grid;
  grid-template-columns: 1fr 1.5fr;
  gap: 30px;
}

.detail-image {
  border-radius: 20px;
  overflow: hidden;
  border: 1px solid var(--border-light);
}

.detail-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail-info h3 {
  color: white;
  font-size: 1.8rem;
  margin-bottom: 8px;
}

.detail-category {
  color: var(--gold-1);
  margin-bottom: 15px;
}

.detail-rating {
  margin-bottom: 15px;
}

.detail-rating i {
  color: var(--text-dim);
  font-size: 1rem;
  margin-left: 3px;
}

.detail-rating i.filled {
  color: var(--gold-1);
}

.detail-price {
  margin-bottom: 20px;
}

.detail-price .current {
  font-size: 2rem;
  font-weight: 700;
  color: var(--gold-1);
  margin-left: 10px;
}

.detail-price .old {
  color: var(--text-dim);
  text-decoration: line-through;
}

.detail-stock {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.detail-stock span:first-child {
  color: var(--text-dim);
}

.detail-desc {
  margin-bottom: 20px;
}

.detail-desc h4 {
  color: var(--gold-1);
  margin-bottom: 10px;
}

.detail-desc p {
  color: var(--text-secondary);
  line-height: 1.6;
}

.detail-meta {
  background: var(--bg-primary);
  border-radius: 16px;
  padding: 15px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-dim);
  margin-bottom: 10px;
}

.meta-item i {
  color: var(--gold-1);
  width: 20px;
}

.btn-edit,
.btn-close {
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  font-size: 0.95rem;
  transition: var(--transition-smooth);
}

.btn-edit {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

.btn-close {
  background: var(--bg-primary);
  color: var(--text-secondary);
  border: 1px solid var(--border-light);
}

.btn-edit:hover,
.btn-close:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

/* ===== تأثيرات ===== */
.product-grid-enter-active,
.product-grid-leave-active {
  transition: all 0.4s;
}

.product-grid-enter {
  opacity: 0;
  transform: scale(0.8);
}

.product-grid-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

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

/* ===== استجابة ===== */
@media (max-width: 992px) {
  .filters-wrapper {
    flex-direction: column;
  }

  .filter-select {
    width: 100%;
  }

  .product-details {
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

  .image-upload-area {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .products-manager {
    padding: 15px;
  }

  .stats-cards {
    grid-template-columns: 1fr;
  }

  .modal-container {
    width: 95%;
  }

  .form-actions {
    flex-direction: column;
  }

  .btn-cancel,
  .btn-save {
    width: 100%;
    justify-content: center;
  }
}
/* حالة التكامل مع ERPNext */
.erpnext-col {
  min-width: 120px;
}

.erpnext-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.85rem;
}

.erpnext-status.synced {
  color: #4caf50;
}

.erpnext-status i {
  font-size: 1rem;
}

.erpnext-status span {
  flex: 1;
}

.sync-btn-small {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: none;
  background: var(--bg-primary);
  color: var(--gold-1);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: var(--transition-smooth);
}

.sync-btn-small:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

.btn-sync-all {
  padding: 14px 28px;
  background: #2196f3;
  color: white;
  border: none;
  border-radius: 16px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: var(--transition-smooth);
}

.btn-sync-all:hover {
  background: #1976d2;
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(33, 150, 243, 0.4);
}
/* شريط التقدم */
.sync-progress-container {
  position: fixed;
  bottom: 30px;
  right: 30px;
  width: 300px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 50px;
  padding: 3px;
  box-shadow: var(--shadow-lg), var(--shadow-gold);
  z-index: 1000;
  overflow: hidden;
  direction: ltr;
}

[dir='rtl'] .sync-progress-container {
  right: auto;
  left: 30px;
}

.sync-progress-bar {
  height: 44px;
  background: linear-gradient(90deg, var(--gold-1), var(--gold-light));
  border-radius: 50px;
  transition: width 0.3s ease;
  position: relative;
  overflow: hidden;
}

.sync-progress-bar::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

.sync-progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-weight: 600;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  gap: 8px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.sync-progress-text i {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* بطاقة النتائج */
.sync-results-card {
  position: fixed;
  bottom: 100px;
  right: 30px;
  width: 280px;
  background: var(--bg-card);
  border: 1px solid var(--border-glow);
  border-radius: 16px;
  box-shadow: var(--shadow-xl), var(--shadow-gold);
  z-index: 1000;
  overflow: hidden;
  animation: slideIn 0.3s ease;
}

[dir='rtl'] .sync-results-card {
  right: auto;
  left: 30px;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.sync-results-header {
  padding: 15px;
  background: var(--bg-sidebar);
  border-bottom: 1px solid var(--border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sync-results-header h4 {
  color: white;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.close-results {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  color: var(--text-dim);
  cursor: pointer;
  font-size: 1.2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.close-results:hover {
  background: var(--danger);
  color: white;
}

.sync-results-body {
  padding: 15px;
}

.result-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px dashed var(--border-light);
}

.result-item:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.result-label {
  color: var(--text-dim);
  font-size: 0.9rem;
}

.result-value {
  color: white;
  font-weight: 600;
}

/* تحسين زر المزامنة */
.btn-sync-all {
  position: relative;
  overflow: hidden;
}

.btn-sync-all.syncing {
  pointer-events: none;
  opacity: 0.7;
}

.btn-sync-all i {
  transition: transform 0.3s;
}

.btn-sync-all:hover i {
  transform: rotate(180deg);
}

.btn-sync-all.syncing i {
  animation: spin 1s linear infinite;
}
</style>
