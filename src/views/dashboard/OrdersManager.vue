<template>
  <div class="orders-manager">
    <!-- رأس الصفحة -->
    <div class="page-header">
      <div class="header-title">
        <h1>
          <i class="fas fa-shopping-cart header-icon"></i>
          إدارة الطلبات
        </h1>
        <p class="header-subtitle">عرض وإدارة جميع طلبات المتجر</p>
      </div>

      <div class="header-actions">
        <button class="btn-export" @click="exportOrders">
          <i class="fas fa-download"></i>
          <span>تصدير تقرير</span>
        </button>
        <button class="btn-primary" @click="openNewOrderModal">
          <i class="fas fa-plus"></i>
          <span>طلب جديد</span>
        </button>
      </div>
    </div>

    <!-- بطاقات الإحصائيات -->
    <div class="stats-cards">
      <div v-for="stat in orderStats" :key="stat.label" class="stat-card">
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

    <!-- فلاتر البحث المتقدمة -->
    <div class="filters-section">
      <div class="search-wrapper">
        <i class="fas fa-search search-icon"></i>
        <input
          type="text"
          v-model="searchQuery"
          placeholder="بحث برقم الطلب أو اسم العميل..."
          class="search-input"
          @input="debouncedSearch"
        />
        <button v-if="searchQuery" class="clear-search" @click="clearSearch">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="filters-wrapper">
        <select v-model="statusFilter" class="filter-select">
          <option value="">جميع الحالات</option>
          <option value="pending">قيد الانتظار</option>
          <option value="processing">قيد المعالجة</option>
          <option value="shipped">تم الشحن</option>
          <option value="delivered">تم التوصيل</option>
          <option value="cancelled">ملغي</option>
          <option value="refunded">مسترجع</option>
        </select>

        <select v-model="paymentFilter" class="filter-select">
          <option value="">جميع طرق الدفع</option>
          <option value="cash">الدفع عند الاستلام</option>
          <option value="card">بطاقة ائتمان</option>
          <option value="bank">تحويل بنكي</option>
          <option value="wallet">محفظة إلكترونية</option>
        </select>

        <select v-model="dateFilter" class="filter-select">
          <option value="">جميع التواريخ</option>
          <option value="today">اليوم</option>
          <option value="yesterday">أمس</option>
          <option value="week">آخر 7 أيام</option>
          <option value="month">آخر 30 يوم</option>
          <option value="custom">تحديد تواريخ</option>
        </select>

        <button class="btn-filter" @click="showAdvancedFilters = !showAdvancedFilters">
          <i class="fas fa-sliders-h"></i>
          <span>فلاتر متقدمة</span>
        </button>
      </div>

      <!-- نطاق التاريخ المخصص -->
      <div v-if="dateFilter === 'custom'" class="custom-date-range">
        <div class="date-input">
          <label>من</label>
          <input type="date" v-model="dateFrom" />
        </div>
        <div class="date-input">
          <label>إلى</label>
          <input type="date" v-model="dateTo" />
        </div>
        <button class="btn-apply-date" @click="applyDateRange">
          <i class="fas fa-check"></i> تطبيق
        </button>
      </div>
    </div>

    <!-- الفلاتر المتقدمة -->
    <transition name="slide">
      <div v-if="showAdvancedFilters" class="advanced-filters">
        <div class="filter-row">
          <div class="filter-group">
            <label>نطاق السعر</label>
            <div class="price-range">
              <input type="number" v-model="priceRange.min" placeholder="أقل سعر" />
              <span> - </span>
              <input type="number" v-model="priceRange.max" placeholder="أعلى سعر" />
            </div>
          </div>

          <div class="filter-group">
            <label>المدينة</label>
            <input type="text" v-model="cityFilter" placeholder="اسم المدينة" />
          </div>
        </div>

        <div class="filter-row">
          <div class="filter-group">
            <label>طريقة الشحن</label>
            <select v-model="shippingMethod">
              <option value="">الكل</option>
              <option value="standard">شحن عادي</option>
              <option value="express">شحن سريع</option>
              <option value="pickup">استلام من المتجر</option>
            </select>
          </div>

          <div class="filter-group">
            <label>حالة الدفع</label>
            <select v-model="paymentStatus">
              <option value="">الكل</option>
              <option value="paid">مدفوع</option>
              <option value="unpaid">غير مدفوع</option>
              <option value="partial">مدفوع جزئياً</option>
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
        <h3>قائمة الطلبات</h3>
        <span class="orders-count">{{ filteredOrders.length }} طلب</span>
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
        <button class="toolbar-btn" @click="exportOrders">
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

    <!-- جدول الطلبات -->
    <div class="table-wrapper">
      <table class="orders-table">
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
            v-for="order in paginatedOrders"
            :key="order.id"
            class="order-row"
            :class="{
              selected: selectedOrders.includes(order.id),
              [order.status]: true,
            }"
            @click="toggleRowSelection(order.id, $event)"
          >
            <td v-if="columns.find((c) => c.key === 'select').visible" class="select-col">
              <label class="checkbox-container">
                <input
                  type="checkbox"
                  :checked="selectedOrders.includes(order.id)"
                  @change="toggleOrderSelection(order.id)"
                  @click.stop
                />
                <span class="checkbox-custom"></span>
              </label>
            </td>

            <td v-if="columns.find((c) => c.key === 'id').visible" class="id-col">
              <span class="order-id-badge">#{{ order.id }}</span>
            </td>

            <td v-if="columns.find((c) => c.key === 'customer').visible" class="customer-col">
              <div class="customer-cell">
                <div class="customer-avatar-wrapper">
                  <img :src="order.customerAvatar" :alt="order.customer" class="customer-avatar" />
                  <span class="status-dot" :class="order.paymentStatus"></span>
                </div>
                <div class="customer-details">
                  <span class="customer-name">{{ order.customer }}</span>
                  <span class="customer-email">{{ order.email }}</span>
                </div>
              </div>
            </td>

            <td v-if="columns.find((c) => c.key === 'date').visible" class="date-col">
              <div class="date-cell">
                <i class="far fa-calendar-alt"></i>
                <div class="date-details">
                  <span class="order-date">{{ formatDate(order.date) }}</span>
                  <span class="order-time">{{ formatTime(order.date) }}</span>
                </div>
              </div>
            </td>

            <td v-if="columns.find((c) => c.key === 'total').visible" class="total-col">
              <span class="total-amount">{{ order.total }} <span class="currency">ر.س</span></span>
              <span class="payment-status" :class="order.paymentStatus">
                {{ getPaymentStatusText(order.paymentStatus) }}
              </span>
            </td>

            <td v-if="columns.find((c) => c.key === 'payment').visible" class="payment-col">
              <div class="payment-method-cell">
                <i :class="getPaymentIcon(order.paymentMethod)" class="payment-icon"></i>
                <span>{{ getPaymentMethodText(order.paymentMethod) }}</span>
              </div>
            </td>

            <td v-if="columns.find((c) => c.key === 'status').visible" class="status-col">
              <div class="status-cell">
                <div class="status-progress">
                  <div class="progress-steps">
                    <div class="step" :class="{ active: order.status !== 'cancelled' }">
                      <i class="fas fa-clock"></i>
                    </div>
                    <div
                      class="step"
                      :class="{
                        active: ['processing', 'shipped', 'delivered'].includes(order.status),
                      }"
                    >
                      <i class="fas fa-spinner"></i>
                    </div>
                    <div
                      class="step"
                      :class="{ active: ['shipped', 'delivered'].includes(order.status) }"
                    >
                      <i class="fas fa-truck"></i>
                    </div>
                    <div class="step" :class="{ active: order.status === 'delivered' }">
                      <i class="fas fa-check-circle"></i>
                    </div>
                  </div>
                  <span class="status-badge" :class="order.status">
                    {{ getStatusText(order.status) }}
                  </span>
                </div>
              </div>
            </td>

            <td v-if="columns.find((c) => c.key === 'items').visible" class="items-col">
              <div class="items-count">
                <i class="fas fa-box"></i>
                <span>{{ order.products?.length || 0 }} منتج</span>
              </div>
            </td>

            <td class="actions-col">
              <div class="action-buttons">
                <button class="action-btn view" @click.stop="viewOrder(order)" title="عرض التفاصيل">
                  <i class="fas fa-eye"></i>
                </button>
                <button class="action-btn edit" @click.stop="editOrder(order)" title="تعديل">
                  <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn print" @click.stop="printOrder(order)" title="طباعة">
                  <i class="fas fa-print"></i>
                </button>
                <div class="more-actions" @click.stop>
                  <button class="action-btn more" @click="toggleOrderMenu(order.id)">
                    <i class="fas fa-ellipsis-v"></i>
                  </button>
                  <transition name="fade">
                    <div v-if="activeOrderMenu === order.id" class="action-menu">
                      <button @click="updateOrderStatus(order, 'processing')">
                        <i class="fas fa-spinner"></i> <span>قيد المعالجة</span>
                      </button>
                      <button @click="updateOrderStatus(order, 'shipped')">
                        <i class="fas fa-truck"></i> <span>تم الشحن</span>
                      </button>
                      <button @click="updateOrderStatus(order, 'delivered')">
                        <i class="fas fa-check-circle"></i> <span>تم التوصيل</span>
                      </button>
                      <div class="menu-divider"></div>
                      <button @click="updateOrderStatus(order, 'cancelled')" class="text-danger">
                        <i class="fas fa-ban"></i> <span>إلغاء الطلب</span>
                      </button>
                      <div class="menu-divider"></div>
                      <button @click="sendInvoice(order)">
                        <i class="fas fa-envelope"></i> <span>إرسال الفاتورة</span>
                      </button>
                    </div>
                  </transition>
                </div>
              </div>
            </td>
          </tr>

          <!-- حالة عدم وجود بيانات -->
          <tr v-if="paginatedOrders.length === 0" class="no-data-row">
            <td :colspan="visibleColumns.length + 2" class="no-data">
              <div class="no-data-content">
                <div class="no-data-icon">
                  <i class="fas fa-shopping-cart"></i>
                  <i class="fas fa-search"></i>
                </div>
                <h4>لا توجد طلبات</h4>
                <p>لم يتم العثور على طلبات تطابق معايير البحث</p>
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
      <div v-if="selectedOrders.length > 0" class="selected-info">
        <i class="fas fa-check-circle"></i>
        <span>تم تحديد {{ selectedOrders.length }} طلب</span>
        <button class="clear-selection" @click="clearSelection">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div v-if="selectedOrders.length > 0" class="bulk-actions">
        <button class="bulk-btn" @click="bulkUpdateStatus('processing')">
          <i class="fas fa-spinner"></i> <span>قيد المعالجة</span>
        </button>
        <button class="bulk-btn" @click="bulkUpdateStatus('shipped')">
          <i class="fas fa-truck"></i> <span>تم الشحن</span>
        </button>
        <button class="bulk-btn" @click="bulkUpdateStatus('delivered')">
          <i class="fas fa-check-circle"></i> <span>مكتمل</span>
        </button>
        <button class="bulk-btn danger" @click="bulkUpdateStatus('cancelled')">
          <i class="fas fa-ban"></i> <span>إلغاء</span>
        </button>
      </div>

      <!-- Pagination -->
      <div class="pagination">
        <div class="pagination-info">
          عرض {{ (currentPage - 1) * itemsPerPage + 1 }} -
          {{ Math.min(currentPage * itemsPerPage, filteredOrders.length) }}
          من {{ filteredOrders.length }}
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

    <!-- نافذة تفاصيل الطلب -->
    <transition name="modal">
      <div v-if="showOrderModal" class="modal-overlay" @click.self="closeOrderModal">
        <div class="modal-container view-modal">
          <div class="modal-header">
            <h2><i class="fas fa-file-invoice"></i> تفاصيل الطلب #{{ selectedOrder?.id }}</h2>
            <button class="close-modal" @click="closeOrderModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div v-if="selectedOrder" class="modal-body">
            <!-- معلومات العميل -->
            <div class="order-details-grid">
              <div class="detail-card">
                <h3><i class="fas fa-user"></i> معلومات العميل</h3>
                <div class="detail-content">
                  <p><strong>الاسم:</strong> {{ selectedOrder.customer }}</p>
                  <p><strong>البريد:</strong> {{ selectedOrder.email }}</p>
                  <p><strong>الهاتف:</strong> {{ selectedOrder.phone }}</p>
                </div>
              </div>

              <div class="detail-card">
                <h3><i class="fas fa-map-marker-alt"></i> عنوان الشحن</h3>
                <div class="detail-content">
                  <p>{{ selectedOrder.shippingAddress?.street }}</p>
                  <p>
                    {{ selectedOrder.shippingAddress?.city }},
                    {{ selectedOrder.shippingAddress?.country }}
                  </p>
                  <p>{{ selectedOrder.shippingAddress?.zipCode }}</p>
                </div>
              </div>

              <div class="detail-card">
                <h3><i class="fas fa-credit-card"></i> معلومات الدفع</h3>
                <div class="detail-content">
                  <p>
                    <strong>طريقة الدفع:</strong>
                    {{ getPaymentMethodText(selectedOrder.paymentMethod) }}
                  </p>
                  <p>
                    <strong>حالة الدفع:</strong>
                    <span :class="['payment-status', selectedOrder.paymentStatus]">{{
                      getPaymentStatusText(selectedOrder.paymentStatus)
                    }}</span>
                  </p>
                  <p><strong>تاريخ الطلب:</strong> {{ formatDate(selectedOrder.date) }}</p>
                </div>
              </div>
            </div>

            <!-- منتجات الطلب -->
            <div class="order-products">
              <h3>
                <i class="fas fa-box"></i> المنتجات ({{ selectedOrder.products?.length || 0 }})
              </h3>
              <table class="products-table">
                <thead>
                  <tr>
                    <th>المنتج</th>
                    <th>السعر</th>
                    <th>الكمية</th>
                    <th>الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in selectedOrder.products" :key="item.id">
                    <td>
                      <div class="product-info">
                        <img :src="item.image" :alt="item.name" />
                        <div>
                          <div class="product-name">{{ item.name }}</div>
                          <div class="product-sku">{{ item.sku }}</div>
                        </div>
                      </div>
                    </td>
                    <td>{{ item.price }} ر.س</td>
                    <td>{{ item.quantity }}</td>
                    <td>{{ item.price * item.quantity }} ر.س</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="3" class="text-left">المجموع الفرعي</td>
                    <td>{{ selectedOrder.subtotal }} ر.س</td>
                  </tr>
                  <tr>
                    <td colspan="3" class="text-left">الشحن</td>
                    <td>{{ selectedOrder.shipping }} ر.س</td>
                  </tr>
                  <tr>
                    <td colspan="3" class="text-left">الضريبة</td>
                    <td>{{ selectedOrder.tax }} ر.س</td>
                  </tr>
                  <tr class="total-row">
                    <td colspan="3" class="text-left">الإجمالي</td>
                    <td>{{ selectedOrder.total }} ر.س</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <!-- سجل حالة الطلب -->
            <div class="order-timeline">
              <h3><i class="fas fa-history"></i> سجل الحالة</h3>
              <div class="timeline">
                <div
                  v-for="(event, index) in selectedOrder.timeline"
                  :key="index"
                  class="timeline-item"
                >
                  <div class="timeline-icon" :class="event.status">
                    <i :class="getTimelineIcon(event.status)"></i>
                  </div>
                  <div class="timeline-content">
                    <div class="timeline-header">
                      <span class="timeline-status">{{ getStatusText(event.status) }}</span>
                      <span class="timeline-date">{{ formatDateTime(event.date) }}</span>
                    </div>
                    <p class="timeline-note">{{ event.note }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <div class="footer-actions">
              <select
                v-model="selectedOrder.status"
                class="status-select"
                @change="updateOrderStatus(selectedOrder, selectedOrder.status)"
              >
                <option value="pending">قيد الانتظار</option>
                <option value="processing">قيد المعالجة</option>
                <option value="shipped">تم الشحن</option>
                <option value="delivered">تم التوصيل</option>
                <option value="cancelled">ملغي</option>
              </select>
              <button class="btn-print" @click="printOrder(selectedOrder)">
                <i class="fas fa-print"></i> طباعة
              </button>
              <button class="btn-invoice" @click="sendInvoice(selectedOrder)">
                <i class="fas fa-envelope"></i> إرسال الفاتورة
              </button>
            </div>
            <button class="btn-close" @click="closeOrderModal">إغلاق</button>
          </div>
        </div>
      </div>
    </transition>

    <!-- نافذة إنشاء طلب جديد -->
    <transition name="modal">
      <div v-if="showNewOrderModal" class="modal-overlay" @click.self="closeNewOrderModal">
        <div class="modal-container new-order-modal">
          <div class="modal-header">
            <h2><i class="fas fa-plus-circle"></i> إنشاء طلب جديد</h2>
            <button class="close-modal" @click="closeNewOrderModal">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <form @submit.prevent="createOrder" class="order-form">
              <!-- بحث عن عميل -->
              <div class="form-section">
                <h3>اختيار العميل</h3>
                <div class="customer-search">
                  <i class="fas fa-search"></i>
                  <input
                    type="text"
                    v-model="customerSearch"
                    placeholder="ابحث عن عميل بالاسم أو البريد..."
                    @input="searchCustomers"
                  />
                </div>
                <div v-if="customerResults.length > 0" class="customer-results">
                  <div
                    v-for="customer in customerResults"
                    :key="customer.id"
                    class="customer-item"
                    :class="{ selected: selectedCustomer?.id === customer.id }"
                    @click="selectCustomer(customer)"
                  >
                    <img :src="customer.avatar" alt="avatar" />
                    <div>
                      <div class="customer-name">{{ customer.name }}</div>
                      <div class="customer-email">{{ customer.email }}</div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- إضافة منتجات -->
              <div class="form-section">
                <h3>إضافة منتجات</h3>
                <div class="product-search">
                  <i class="fas fa-search"></i>
                  <input
                    type="text"
                    v-model="productSearch"
                    placeholder="ابحث عن منتج..."
                    @input="searchProducts"
                  />
                </div>

                <div class="selected-products">
                  <div
                    v-for="(item, index) in newOrder.products"
                    :key="index"
                    class="selected-product"
                  >
                    <img :src="item.image" :alt="item.name" />
                    <div class="product-details">
                      <div class="product-name">{{ item.name }}</div>
                      <div class="product-price">{{ item.price }} ر.س</div>
                    </div>
                    <div class="product-quantity">
                      <button @click="decreaseQuantity(index)">-</button>
                      <input type="number" v-model="item.quantity" min="1" @change="updateCart" />
                      <button @click="increaseQuantity(index)">+</button>
                    </div>
                    <button class="remove-product" @click="removeProduct(index)">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                  <div v-if="newOrder.products.length === 0" class="no-products">
                    <i class="fas fa-box-open fa-2x"></i>
                    <p>لم يتم إضافة منتجات بعد</p>
                  </div>
                </div>

                <!-- نتائج البحث عن منتجات -->
                <div v-if="productResults.length > 0" class="product-results">
                  <div
                    v-for="product in productResults"
                    :key="product.id"
                    class="product-result-item"
                    @click="addProduct(product)"
                  >
                    <img :src="product.image" :alt="product.name" />
                    <div>
                      <div class="product-name">{{ product.name }}</div>
                      <div class="product-price">{{ product.price }} ر.س</div>
                    </div>
                    <button class="btn-add"><i class="fas fa-plus"></i></button>
                  </div>
                </div>
              </div>

              <!-- معلومات الشحن -->
              <div class="form-section">
                <h3>معلومات الشحن</h3>
                <div class="form-row">
                  <div class="form-group">
                    <label>المدينة</label>
                    <input type="text" v-model="newOrder.shipping.city" required />
                  </div>
                  <div class="form-group">
                    <label>العنوان</label>
                    <input type="text" v-model="newOrder.shipping.address" required />
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label>طريقة الشحن</label>
                    <select v-model="newOrder.shipping.method">
                      <option value="standard">شحن عادي (+20 ر.س)</option>
                      <option value="express">شحن سريع (+45 ر.س)</option>
                      <option value="pickup">استلام من المتجر (مجاني)</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>ملاحظات</label>
                    <input type="text" v-model="newOrder.shipping.notes" placeholder="اختياري" />
                  </div>
                </div>
              </div>

              <!-- ملخص الطلب -->
              <div class="order-summary">
                <h3>ملخص الطلب</h3>
                <div class="summary-row">
                  <span>المجموع الفرعي</span>
                  <span>{{ calculateSubtotal }} ر.س</span>
                </div>
                <div class="summary-row">
                  <span>الشحن</span>
                  <span>{{ calculateShipping }} ر.س</span>
                </div>
                <div class="summary-row">
                  <span>الضريبة (15%)</span>
                  <span>{{ calculateTax }} ر.س</span>
                </div>
                <div class="summary-row total">
                  <span>الإجمالي</span>
                  <span>{{ calculateTotal }} ر.س</span>
                </div>
              </div>

              <div class="form-actions">
                <button type="button" class="btn-cancel" @click="closeNewOrderModal">إلغاء</button>
                <button type="submit" class="btn-save" :disabled="!canCreateOrder">
                  <i class="fas fa-check"></i> إنشاء الطلب
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import { debounce } from 'lodash';
import CurrencyService from '@/integration/services/CurrencyService';

export default {
  name: 'OrdersManager',
  data() {
    return {
      // إعدادات الجدول
      showColumnsSelector: false,
      selectedOrders: [],
      selectAll: false,
      columns: [
        {
          key: 'select',
          label: 'تحديد',
          visible: true,
          sortable: false,
          icon: 'fas fa-check-square',
        },
        { key: 'id', label: 'رقم الطلب', visible: true, sortable: true, icon: 'fas fa-hashtag' },
        { key: 'customer', label: 'العميل', visible: true, sortable: true, icon: 'fas fa-user' },
        { key: 'date', label: 'التاريخ', visible: true, sortable: true, icon: 'far fa-calendar' },
        {
          key: 'total',
          label: 'الإجمالي',
          visible: true,
          sortable: true,
          icon: 'fas fa-money-bill',
        },
        {
          key: 'payment',
          label: 'طريقة الدفع',
          visible: true,
          sortable: true,
          icon: 'fas fa-credit-card',
        },
        { key: 'status', label: 'الحالة', visible: true, sortable: true, icon: 'fas fa-clock' },
        { key: 'items', label: 'المنتجات', visible: false, sortable: false, icon: 'fas fa-box' },
      ],

      // قائمة الطلبات
      orders: [
        {
          id: 'ORD-001',
          customer: 'أحمد محمد',
          email: 'ahmed@example.com',
          phone: '0555123456',
          date: '2024-01-15T10:30:00',
          total: 450,
          subtotal: 400,
          shipping: 30,
          tax: 20,
          status: 'delivered',
          paymentStatus: 'paid',
          paymentMethod: 'card',
          customerAvatar: 'https://ui-avatars.com/api/?name=أحمد+محمد&background=d4af37&color=fff',
          shippingAddress: {
            street: 'شارع الملك فهد',
            city: 'الرياض',
            country: 'السعودية',
            zipCode: '12345',
          },
          products: [
            {
              id: 1,
              name: 'ملصق حائط زهور',
              price: 45,
              quantity: 2,
              sku: 'WAL-001',
              image: 'https://via.placeholder.com/50',
            },
            {
              id: 2,
              name: 'ملصق باب خشبي',
              price: 89,
              quantity: 1,
              sku: 'DR-002',
              image: 'https://via.placeholder.com/50',
            },
          ],
          timeline: [
            { status: 'pending', date: '2024-01-15T10:30:00', note: 'تم إنشاء الطلب' },
            { status: 'processing', date: '2024-01-15T11:00:00', note: 'تم تأكيد الدفع' },
            { status: 'shipped', date: '2024-01-16T09:00:00', note: 'تم الشحن عبر سمسا' },
            { status: 'delivered', date: '2024-01-18T14:00:00', note: 'تم التوصيل للعميل' },
          ],
        },
        {
          id: 'ORD-002',
          customer: 'سارة أحمد',
          email: 'sara@example.com',
          phone: '0555987654',
          date: '2024-01-16T14:20:00',
          total: 280,
          subtotal: 250,
          shipping: 20,
          tax: 10,
          status: 'processing',
          paymentStatus: 'paid',
          paymentMethod: 'cash',
          customerAvatar: 'https://ui-avatars.com/api/?name=سارة+أحمد&background=d4af37&color=fff',
          shippingAddress: {
            street: 'شارع العليا',
            city: 'الرياض',
            country: 'السعودية',
            zipCode: '12222',
          },
          products: [
            {
              id: 3,
              name: 'إطار سيارة رياضي',
              price: 120,
              quantity: 1,
              sku: 'CAR-003',
              image: 'https://via.placeholder.com/50',
            },
            {
              id: 4,
              name: 'ملصق مطبخ فواكه',
              price: 65,
              quantity: 2,
              sku: 'KIT-004',
              image: 'https://via.placeholder.com/50',
            },
          ],
          timeline: [
            { status: 'pending', date: '2024-01-16T14:20:00', note: 'تم إنشاء الطلب' },
            { status: 'processing', date: '2024-01-16T15:00:00', note: 'قيد التحضير' },
          ],
        },
        {
          id: 'ORD-003',
          customer: 'محمد علي',
          email: 'mohammed@example.com',
          phone: '0555777888',
          date: '2024-01-17T09:45:00',
          total: 650,
          subtotal: 600,
          shipping: 35,
          tax: 15,
          status: 'pending',
          paymentStatus: 'unpaid',
          paymentMethod: 'bank',
          customerAvatar: 'https://ui-avatars.com/api/?name=محمد+علي&background=d4af37&color=fff',
          shippingAddress: {
            street: 'شارع التحلية',
            city: 'جدة',
            country: 'السعودية',
            zipCode: '23456',
          },
          products: [
            {
              id: 5,
              name: 'ملصق جدار ثلاثي أبعاد',
              price: 200,
              quantity: 2,
              sku: 'WAL-005',
              image: 'https://via.placeholder.com/50',
            },
            {
              id: 6,
              name: 'ملصق باب زجاجي',
              price: 150,
              quantity: 1,
              sku: 'DR-006',
              image: 'https://via.placeholder.com/50',
            },
          ],
          timeline: [
            { status: 'pending', date: '2024-01-17T09:45:00', note: 'في انتظار تأكيد الدفع' },
          ],
        },
      ],

      // بيانات تجريبية للعملاء
      customers: [
        {
          id: 1,
          name: 'أحمد محمد',
          email: 'ahmed@example.com',
          phone: '0555123456',
          avatar: 'https://ui-avatars.com/api/?name=أحمد+محمد&background=d4af37&color=fff',
        },
        {
          id: 2,
          name: 'سارة أحمد',
          email: 'sara@example.com',
          phone: '0555987654',
          avatar: 'https://ui-avatars.com/api/?name=سارة+أحمد&background=d4af37&color=fff',
        },
        {
          id: 3,
          name: 'محمد علي',
          email: 'mohammed@example.com',
          phone: '0555777888',
          avatar: 'https://ui-avatars.com/api/?name=محمد+علي&background=d4af37&color=fff',
        },
        {
          id: 4,
          name: 'فاطمة عمر',
          email: 'fatima@example.com',
          phone: '0555666777',
          avatar: 'https://ui-avatars.com/api/?name=فاطمة+عمر&background=d4af37&color=fff',
        },
      ],

      // إحصائيات
      orderStats: [
        {
          label: 'إجمالي الطلبات',
          value: '156',
          icon: 'fas fa-shopping-cart',
          color: '#d4af37',
          trend: 12,
        },
        {
          label: 'طلبات مكتملة',
          value: '98',
          icon: 'fas fa-check-circle',
          color: '#4CAF50',
          trend: 8,
        },
        { label: 'قيد المعالجة', value: '42', icon: 'fas fa-spinner', color: '#2196F3', trend: -5 },
        { label: 'طلبات ملغية', value: '16', icon: 'fas fa-ban', color: '#f44336', trend: 3 },
      ],

      // الفلاتر
      searchQuery: '',
      statusFilter: '',
      paymentFilter: '',
      dateFilter: '',
      cityFilter: '',
      shippingMethod: '',
      paymentStatus: '',
      priceRange: { min: '', max: '' },
      dateFrom: '',
      dateTo: '',
      showAdvancedFilters: false,

      // الترتيب
      sortKey: 'id',
      sortOrder: 'desc',

      // Pagination
      currentPage: 1,
      itemsPerPage: 10,

      // حالة النوافذ
      showOrderModal: false,
      showNewOrderModal: false,
      selectedOrder: null,
      activeOrderMenu: null,

      // بيانات الطلب الجديد
      newOrder: {
        customer: null,
        products: [],
        shipping: {
          city: '',
          address: '',
          method: 'standard',
          notes: '',
        },
      },

      // البحث عن العملاء والمنتجات
      customerSearch: '',
      productSearch: '',
      customerResults: [],
      productResults: [],
      selectedCustomer: null,

      // قائمة المنتجات المتاحة (للبحث)
      availableProducts: [
        {
          id: 1,
          name: 'ملصق حائط زهور',
          price: 45,
          sku: 'WAL-001',
          stock: 23,
          image: 'https://via.placeholder.com/50',
        },
        {
          id: 2,
          name: 'ملصق باب خشبي',
          price: 89,
          sku: 'DR-002',
          stock: 15,
          image: 'https://via.placeholder.com/50',
        },
        {
          id: 3,
          name: 'إطار سيارة رياضي',
          price: 120,
          sku: 'CAR-003',
          stock: 8,
          image: 'https://via.placeholder.com/50',
        },
        {
          id: 4,
          name: 'ملصق مطبخ فواكه',
          price: 65,
          sku: 'KIT-004',
          stock: 12,
          image: 'https://via.placeholder.com/50',
        },
        {
          id: 5,
          name: 'ملصق جدار ثلاثي أبعاد',
          price: 200,
          sku: 'WAL-005',
          stock: 5,
          image: 'https://via.placeholder.com/50',
        },
        {
          id: 6,
          name: 'ملصق باب زجاجي',
          price: 150,
          sku: 'DR-006',
          stock: 7,
          image: 'https://via.placeholder.com/50',
        },
      ],
    };
  },

  computed: {
    // الأعمدة المرئية
    visibleColumns() {
      return this.columns.filter((c) => c.visible && c.key !== 'select');
    },

    // الطلبات المفلترة
    filteredOrders() {
      return this.orders.filter((order) => {
        const matchesSearch =
          !this.searchQuery ||
          order.id.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          order.customer.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          order.email.toLowerCase().includes(this.searchQuery.toLowerCase());

        const matchesStatus = !this.statusFilter || order.status === this.statusFilter;
        const matchesPayment = !this.paymentFilter || order.paymentMethod === this.paymentFilter;
        const matchesPrice =
          (!this.priceRange.min || order.total >= this.priceRange.min) &&
          (!this.priceRange.max || order.total <= this.priceRange.max);
        const matchesCity =
          !this.cityFilter ||
          order.shippingAddress?.city.toLowerCase().includes(this.cityFilter.toLowerCase());

        return matchesSearch && matchesStatus && matchesPayment && matchesPrice && matchesCity;
      });
    },

    // الطلبات المرتبة
    sortedOrders() {
      const sorted = [...this.filteredOrders];
      sorted.sort((a, b) => {
        let aVal = a[this.sortKey];
        let bVal = b[this.sortKey];

        if (this.sortKey === 'total') {
          return this.sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
        }

        if (this.sortKey === 'date') {
          return this.sortOrder === 'asc'
            ? new Date(aVal) - new Date(bVal)
            : new Date(bVal) - new Date(aVal);
        }

        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();

        return this.sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      });
      return sorted;
    },

    // الطلبات المعروضة
    paginatedOrders() {
      const start = (this.currentPage - 1) * this.itemsPerPage;
      const end = start + this.itemsPerPage;
      return this.sortedOrders.slice(start, end);
    },

    totalPages() {
      return Math.ceil(this.filteredOrders.length / this.itemsPerPage);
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

    calculateSubtotal() {
      return this.newOrder.products.reduce((sum, item) => sum + item.price * item.quantity, 0);
    },

    calculateShipping() {
      const method = this.newOrder.shipping.method;
      if (method === 'express') return 45;
      if (method === 'standard') return 20;
      return 0;
    },

    calculateTax() {
      return Math.round(this.calculateSubtotal * 0.15);
    },

    calculateTotal() {
      return this.calculateSubtotal + this.calculateShipping + this.calculateTax;
    },

    canCreateOrder() {
      return (
        this.selectedCustomer &&
        this.newOrder.products.length > 0 &&
        this.newOrder.shipping.city &&
        this.newOrder.shipping.address
      );
    },
  },

  methods: {
    formatAmount(amount) {
      return CurrencyService.formatAmount(amount);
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
        this.selectedOrders = this.paginatedOrders.map((o) => o.id);
      } else {
        this.selectedOrders = [];
      }
    },

    toggleOrderSelection(orderId) {
      const index = this.selectedOrders.indexOf(orderId);
      if (index === -1) {
        this.selectedOrders.push(orderId);
      } else {
        this.selectedOrders.splice(index, 1);
      }
      this.selectAll = this.selectedOrders.length === this.paginatedOrders.length;
    },

    toggleRowSelection(orderId, event) {
      if (event.target.type === 'checkbox' || event.target.closest('button')) return;
      this.toggleOrderSelection(orderId);
    },

    clearSelection() {
      this.selectedOrders = [];
      this.selectAll = false;
    },

    bulkUpdateStatus(status) {
      this.selectedOrders.forEach((orderId) => {
        const order = this.orders.find((o) => o.id === orderId);
        if (order) this.updateOrderStatus(order, status);
      });
      this.clearSelection();
    },

    resetFilters() {
      this.searchQuery = '';
      this.statusFilter = '';
      this.paymentFilter = '';
      this.dateFilter = '';
      this.priceRange = { min: '', max: '' };
      this.cityFilter = '';
      this.showAdvancedFilters = false;
      this.currentPage = 1;
    },

    // تنسيق التواريخ
    formatDate(dateString) {
      const date = new Date(dateString);
      return date.toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
    },

    formatTime(dateString) {
      const date = new Date(dateString);
      return date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    },

    formatDateTime(dateString) {
      const date = new Date(dateString);
      return date.toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    },

    // ترجمة الحالات
    getStatusText(status) {
      const map = {
        pending: 'قيد الانتظار',
        processing: 'قيد المعالجة',
        shipped: 'تم الشحن',
        delivered: 'تم التوصيل',
        cancelled: 'ملغي',
        refunded: 'مسترجع',
      };
      return map[status] || status;
    },

    getPaymentStatusText(status) {
      const map = { paid: 'مدفوع', unpaid: 'غير مدفوع', partial: 'مدفوع جزئياً' };
      return map[status] || status;
    },

    getPaymentMethodText(method) {
      const map = {
        cash: 'الدفع عند الاستلام',
        card: 'بطاقة ائتمان',
        bank: 'تحويل بنكي',
        wallet: 'محفظة إلكترونية',
      };
      return map[method] || method;
    },

    getPaymentIcon(method) {
      const map = {
        cash: 'fas fa-money-bill-wave',
        card: 'fas fa-credit-card',
        bank: 'fas fa-university',
        wallet: 'fas fa-wallet',
      };
      return map[method] || 'fas fa-money-bill';
    },

    getTimelineIcon(status) {
      const map = {
        pending: 'fas fa-clock',
        processing: 'fas fa-spinner',
        shipped: 'fas fa-truck',
        delivered: 'fas fa-check-circle',
        cancelled: 'fas fa-ban',
      };
      return map[status] || 'fas fa-circle';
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
      this.priceRange = { min: '', max: '' };
      this.cityFilter = '';
      this.shippingMethod = '';
      this.paymentStatus = '';
      this.showAdvancedFilters = false;
    },

    applyDateRange() {
      this.currentPage = 1;
    },

    viewOrder(order) {
      this.selectedOrder = { ...order };
      this.showOrderModal = true;
    },

    closeOrderModal() {
      this.showOrderModal = false;
      this.selectedOrder = null;
    },

    editOrder(order) {
      console.log('Edit order:', order);
    },

    printOrder(order) {
      console.log('Print order:', order);
      alert('تم إرسال الطلب للطباعة');
    },

    sendInvoice(order) {
      console.log('Send invoice:', order);
      alert('تم إرسال الفاتورة إلى البريد الإلكتروني للعميل');
    },

    updateOrderStatus(order, status) {
      order.status = status;
      order.timeline.push({
        status,
        date: new Date().toISOString(),
        note: `تم تحديث الحالة إلى ${this.getStatusText(status)}`,
      });
      this.activeOrderMenu = null;
    },

    toggleOrderMenu(orderId) {
      this.activeOrderMenu = this.activeOrderMenu === orderId ? null : orderId;
    },

    exportOrders() {
      const data = this.filteredOrders.map((o) => ({
        'رقم الطلب': o.id,
        العميل: o.customer,
        التاريخ: this.formatDate(o.date),
        الإجمالي: o.total,
        الحالة: this.getStatusText(o.status),
        'طريقة الدفع': this.getPaymentMethodText(o.paymentMethod),
      }));
      console.log('Export data:', data);
      alert('تم تصدير الطلبات بنجاح');
    },

    // إنشاء طلب جديد
    openNewOrderModal() {
      this.showNewOrderModal = true;
      this.newOrder = {
        customer: null,
        products: [],
        shipping: { city: '', address: '', method: 'standard', notes: '' },
      };
      this.selectedCustomer = null;
      this.customerSearch = '';
      this.productSearch = '';
    },

    closeNewOrderModal() {
      this.showNewOrderModal = false;
    },

    searchCustomers() {
      if (this.customerSearch.length < 2) {
        this.customerResults = [];
        return;
      }
      this.customerResults = this.customers.filter(
        (c) => c.name.includes(this.customerSearch) || c.email.includes(this.customerSearch)
      );
    },

    selectCustomer(customer) {
      this.selectedCustomer = customer;
      this.newOrder.customer = customer;
      this.customerResults = [];
      this.customerSearch = customer.name;
    },

    searchProducts() {
      if (this.productSearch.length < 2) {
        this.productResults = [];
        return;
      }
      this.productResults = this.availableProducts.filter(
        (p) => p.name.includes(this.productSearch) || p.sku.includes(this.productSearch)
      );
    },

    addProduct(product) {
      const existing = this.newOrder.products.find((p) => p.id === product.id);
      if (existing) {
        existing.quantity++;
      } else {
        this.newOrder.products.push({ ...product, quantity: 1 });
      }
      this.productSearch = '';
      this.productResults = [];
    },

    removeProduct(index) {
      this.newOrder.products.splice(index, 1);
    },

    increaseQuantity(index) {
      this.newOrder.products[index].quantity++;
    },

    decreaseQuantity(index) {
      const item = this.newOrder.products[index];
      if (item.quantity > 1) {
        item.quantity--;
      } else {
        this.removeProduct(index);
      }
    },

    updateCart() {},

    createOrder() {
      const newOrder = {
        id: 'ORD-' + String(this.orders.length + 1).padStart(3, '0'),
        customer: this.selectedCustomer.name,
        email: this.selectedCustomer.email,
        phone: this.selectedCustomer.phone,
        date: new Date().toISOString(),
        total: this.calculateTotal,
        subtotal: this.calculateSubtotal,
        shipping: this.calculateShipping,
        tax: this.calculateTax,
        status: 'pending',
        paymentStatus: 'unpaid',
        paymentMethod: 'cash',
        customerAvatar: this.selectedCustomer.avatar,
        shippingAddress: {
          city: this.newOrder.shipping.city,
          address: this.newOrder.shipping.address,
          country: 'السعودية',
        },
        products: this.newOrder.products,
        timeline: [{ status: 'pending', date: new Date().toISOString(), note: 'تم إنشاء الطلب' }],
      };
      this.orders.unshift(newOrder);
      this.closeNewOrderModal();
    },
  },

  watch: {
    searchQuery() {
      this.currentPage = 1;
    },
    statusFilter() {
      this.currentPage = 1;
    },
    paymentFilter() {
      this.currentPage = 1;
    },
    dateFilter() {
      if (this.dateFilter !== 'custom') this.currentPage = 1;
    },
    'priceRange.min'() {
      this.currentPage = 1;
    },
    'priceRange.max'() {
      this.currentPage = 1;
    },
    cityFilter() {
      this.currentPage = 1;
    },
  },
};
</script>

<style scoped>
@import '@/assets/theme.css';

.orders-manager {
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

.custom-date-range {
  display: flex;
  gap: 15px;
  align-items: flex-end;
  margin-top: 15px;
  padding: 15px;
  background: var(--bg-primary);
  border-radius: 14px;
}

.date-input {
  flex: 1;
}

.date-input label {
  display: block;
  color: var(--text-dim);
  margin-bottom: 5px;
  font-size: 0.85rem;
}

.date-input input {
  width: 100%;
  padding: 10px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
}

.btn-apply-date {
  padding: 10px 20px;
  background: var(--gold-gradient);
  border: none;
  border-radius: 10px;
  color: var(--bg-deep);
  cursor: pointer;
  font-weight: 600;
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

.orders-count {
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

.orders-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1200px;
}

/* رأس الجدول */
.orders-table thead tr {
  background: var(--bg-sidebar);
  border-bottom: 2px solid var(--gold-1);
}

.orders-table th {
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

.orders-table th:hover {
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
.id-col {
  width: 120px;
}
.customer-col {
  width: 220px;
}
.date-col {
  width: 160px;
}
.total-col {
  width: 130px;
}
.payment-col {
  width: 150px;
}
.status-col {
  width: 180px;
}
.items-col {
  width: 100px;
}
.actions-col {
  width: 150px;
}

/* صفوف الجدول */
.orders-table tbody tr {
  border-bottom: 1px solid var(--border-light);
  transition: var(--transition-smooth);
  cursor: pointer;
}

.orders-table tbody tr:hover {
  background: var(--bg-primary);
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

.orders-table tbody tr.selected {
  background: linear-gradient(135deg, var(--bg-card), rgba(212, 175, 55, 0.15));
  border-right: 4px solid var(--gold-1);
}

.orders-table tbody tr.pending {
  border-right: 4px solid #ffc107;
}
.orders-table tbody tr.processing {
  border-right: 4px solid #2196f3;
}
.orders-table tbody tr.shipped {
  border-right: 4px solid #9c27b0;
}
.orders-table tbody tr.delivered {
  border-right: 4px solid #4caf50;
}
.orders-table tbody tr.cancelled {
  border-right: 4px solid #f44336;
  opacity: 0.8;
}

.orders-table td {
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

/* عمود رقم الطلب */
.order-id-badge {
  background: linear-gradient(135deg, var(--gold-1), var(--gold-light));
  color: var(--bg-deep);
  padding: 5px 10px;
  border-radius: 30px;
  font-weight: 700;
  font-family: monospace;
  font-size: 0.9rem;
  display: inline-block;
  box-shadow: var(--shadow-gold);
}

/* عمود العميل */
.customer-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.customer-avatar-wrapper {
  position: relative;
}

.customer-avatar {
  width: 45px;
  height: 45px;
  border-radius: 12px;
  border: 2px solid var(--gold-1);
  transition: var(--transition-smooth);
}

.order-row:hover .customer-avatar {
  transform: scale(1.05);
}

.status-dot {
  position: absolute;
  bottom: 2px;
  right: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--bg-card);
}

.status-dot.paid {
  background: #4caf50;
  box-shadow: 0 0 10px #4caf50;
}
.status-dot.unpaid {
  background: #f44336;
  box-shadow: 0 0 10px #f44336;
}
.status-dot.partial {
  background: #ff9800;
  box-shadow: 0 0 10px #ff9800;
}

.customer-details {
  display: flex;
  flex-direction: column;
}

.customer-name {
  color: white;
  font-weight: 600;
  font-size: 0.95rem;
  margin-bottom: 3px;
}

.customer-email {
  color: var(--text-dim);
  font-size: 0.8rem;
}

/* عمود التاريخ */
.date-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.date-cell i {
  color: var(--gold-1);
  font-size: 1.1rem;
}

.date-details {
  display: flex;
  flex-direction: column;
}

.order-date {
  color: white;
  font-size: 0.9rem;
  font-weight: 500;
  margin-bottom: 3px;
}

.order-time {
  color: var(--text-dim);
  font-size: 0.8rem;
}

/* عمود الإجمالي */
.total-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.total-amount {
  color: white;
  font-weight: 700;
  font-size: 1.2rem;
}

.currency {
  color: var(--gold-1);
  font-size: 0.8rem;
  margin-right: 2px;
}

.payment-status {
  font-size: 0.75rem;
  padding: 3px 8px;
  border-radius: 20px;
  display: inline-block;
  width: fit-content;
}

.payment-status.paid {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
  border: 1px solid #4caf50;
}

.payment-status.unpaid {
  background: rgba(244, 67, 54, 0.2);
  color: #f44336;
  border: 1px solid #f44336;
}

.payment-status.partial {
  background: rgba(255, 152, 0, 0.2);
  color: #ff9800;
  border: 1px solid #ff9800;
}

/* عمود طريقة الدفع */
.payment-method-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  background: var(--bg-primary);
  border-radius: 30px;
  width: fit-content;
}

.payment-icon {
  color: var(--gold-1);
  font-size: 0.9rem;
}

/* عمود الحالة */
.status-cell {
  min-width: 160px;
}

.status-progress {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.progress-steps {
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
}

.progress-steps::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 10%;
  right: 10%;
  height: 2px;
  background: var(--border-light);
  transform: translateY(-50%);
  z-index: 1;
}

.step {
  width: 28px;
  height: 28px;
  background: var(--bg-primary);
  border: 2px solid var(--border-light);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
  font-size: 0.8rem;
  position: relative;
  z-index: 2;
  transition: var(--transition-smooth);
}

.step.active {
  background: var(--gold-gradient);
  border-color: var(--gold-1);
  color: var(--bg-deep);
  transform: scale(1.1);
  box-shadow: var(--shadow-gold);
}

.status-badge {
  font-size: 0.8rem;
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 30px;
  text-align: center;
  width: fit-content;
}

.status-badge.pending {
  background: rgba(255, 193, 7, 0.2);
  color: #ffc107;
  border: 1px solid #ffc107;
}

.status-badge.processing {
  background: rgba(33, 150, 243, 0.2);
  color: #2196f3;
  border: 1px solid #2196f3;
}

.status-badge.shipped {
  background: rgba(156, 39, 176, 0.2);
  color: #9c27b0;
  border: 1px solid #9c27b0;
}

.status-badge.delivered {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
  border: 1px solid #4caf50;
}

.status-badge.cancelled {
  background: rgba(244, 67, 54, 0.2);
  color: #f44336;
  border: 1px solid #f44336;
}

/* عمود عدد المنتجات */
.items-count {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-dim);
  font-size: 0.9rem;
}

.items-count i {
  color: var(--gold-1);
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
.action-btn.print:hover {
  background: #4caf50;
  color: white;
}
.action-btn.more:hover {
  background: var(--gold-1);
  color: var(--bg-deep);
}

.more-actions {
  position: relative;
}

.action-menu {
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 160px;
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
  margin-top: 20px;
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
  max-width: 900px;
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

/* ===== تفاصيل الطلب ===== */
.order-details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.detail-card {
  background: var(--bg-primary);
  border-radius: 16px;
  padding: 20px;
  border: 1px solid var(--border-light);
}

.detail-card h3 {
  color: var(--gold-1);
  font-size: 1rem;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-content p {
  color: var(--text-secondary);
  margin-bottom: 8px;
  font-size: 0.95rem;
}

.detail-content strong {
  color: white;
  margin-left: 5px;
}

.order-products {
  margin-bottom: 30px;
}

.order-products h3 {
  color: var(--gold-1);
  font-size: 1.1rem;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.products-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--bg-primary);
  border-radius: 16px;
  overflow: hidden;
}

.products-table th {
  background: var(--bg-sidebar);
  padding: 12px 15px;
  color: var(--text-dim);
  font-weight: 600;
  font-size: 0.9rem;
  text-align: right;
}

.products-table td {
  padding: 12px 15px;
  border-bottom: 1px solid var(--border-light);
  color: var(--text-secondary);
}

.products-table tfoot tr {
  background: var(--bg-sidebar);
}
.products-table tfoot td {
  padding: 10px 15px;
  font-size: 0.95rem;
}

.total-row td {
  color: white;
  font-weight: 700;
  font-size: 1.1rem !important;
}

.text-left {
  text-align: left;
}

.product-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.product-info img {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  object-fit: cover;
}

.product-name {
  color: white;
  font-weight: 600;
  font-size: 0.95rem;
  margin-bottom: 3px;
}

.product-sku {
  color: var(--text-dim);
  font-size: 0.8rem;
}

/* ===== سجل الحالة ===== */
.order-timeline {
  margin-top: 30px;
}

.order-timeline h3 {
  color: var(--gold-1);
  font-size: 1.1rem;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.timeline {
  position: relative;
  padding-right: 30px;
}

.timeline::before {
  content: '';
  position: absolute;
  right: 7px;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--border-light);
}

.timeline-item {
  position: relative;
  padding-bottom: 25px;
  display: flex;
  gap: 15px;
}

.timeline-item:last-child {
  padding-bottom: 0;
}

.timeline-icon {
  position: absolute;
  right: -30px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--bg-card);
  border: 2px solid;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.6rem;
  z-index: 1;
}

.timeline-icon.pending {
  border-color: #ffc107;
  color: #ffc107;
}
.timeline-icon.processing {
  border-color: #2196f3;
  color: #2196f3;
}
.timeline-icon.shipped {
  border-color: #9c27b0;
  color: #9c27b0;
}
.timeline-icon.delivered {
  border-color: #4caf50;
  color: #4caf50;
}
.timeline-icon.cancelled {
  border-color: #f44336;
  color: #f44336;
}

.timeline-content {
  flex: 1;
  background: var(--bg-primary);
  padding: 15px;
  border-radius: 12px;
  border: 1px solid var(--border-light);
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.timeline-status {
  color: var(--gold-1);
  font-weight: 600;
  font-size: 0.95rem;
}

.timeline-date {
  color: var(--text-dim);
  font-size: 0.8rem;
}

.timeline-note {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.modal-footer {
  padding: 20px 25px;
  border-top: 1px solid var(--border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.footer-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.status-select {
  padding: 10px 15px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
  cursor: pointer;
}

.btn-print,
.btn-invoice,
.btn-close {
  padding: 10px 20px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: var(--transition-smooth);
}

.btn-print {
  background: var(--bg-primary);
  color: var(--text-secondary);
  border: 1px solid var(--border-light);
}

.btn-invoice {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

.btn-close {
  background: var(--bg-primary);
  color: var(--text-secondary);
  border: 1px solid var(--border-light);
}

.btn-print:hover,
.btn-close:hover,
.btn-invoice:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

/* ===== نافذة إنشاء طلب جديد ===== */
.new-order-modal {
  max-width: 800px;
}

.order-form .form-section {
  margin-bottom: 25px;
  padding: 20px;
  background: var(--bg-primary);
  border-radius: 16px;
}

.form-section h3 {
  color: var(--gold-1);
  font-size: 1rem;
  margin-bottom: 15px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-light);
}

.customer-search,
.product-search {
  position: relative;
  margin-bottom: 15px;
}

.customer-search i,
.product-search i {
  position: absolute;
  right: 15px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
}

.customer-search input,
.product-search input {
  width: 100%;
  padding: 12px 40px 12px 15px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 10px;
  color: white;
}

.customer-results,
.product-results {
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  margin-top: 10px;
  max-height: 250px;
  overflow-y: auto;
}

.customer-item,
.product-result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  cursor: pointer;
  transition: background 0.3s;
  border-bottom: 1px solid var(--border-light);
}

.customer-item:last-child,
.product-result-item:last-child {
  border-bottom: none;
}

.customer-item:hover,
.product-result-item:hover {
  background: var(--bg-primary);
}

.customer-item.selected {
  background: rgba(212, 175, 55, 0.1);
  border-right: 3px solid var(--gold-1);
}

.customer-item img {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 2px solid var(--gold-1);
}

.product-result-item img {
  width: 50px;
  height: 50px;
  border-radius: 8px;
  object-fit: cover;
}

.btn-add {
  margin-right: auto;
  width: 35px;
  height: 35px;
  border-radius: 8px;
  background: var(--gold-gradient);
  border: none;
  color: var(--bg-deep);
  cursor: pointer;
}

.selected-products {
  margin-top: 20px;
}

.selected-product {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--bg-card);
  border-radius: 12px;
  margin-bottom: 10px;
}

.selected-product img {
  width: 50px;
  height: 50px;
  border-radius: 8px;
  object-fit: cover;
}

.product-details {
  flex: 1;
}

.product-quantity {
  display: flex;
  align-items: center;
  gap: 5px;
}

.product-quantity button {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  border: none;
  background: var(--bg-primary);
  color: var(--gold-1);
  cursor: pointer;
  transition: var(--transition-smooth);
}

.product-quantity button:hover {
  background: var(--gold-1);
  color: var(--bg-deep);
}

.product-quantity input {
  width: 50px;
  text-align: center;
  padding: 5px;
  background: var(--bg-primary);
  border: 1px solid var(--border-light);
  border-radius: 6px;
  color: white;
}

.remove-product {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--danger);
  cursor: pointer;
  transition: var(--transition-smooth);
}

.remove-product:hover {
  background: var(--danger);
  color: white;
}

.no-products {
  text-align: center;
  padding: 30px;
  color: var(--text-dim);
  background: var(--bg-card);
  border-radius: 12px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-bottom: 15px;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  color: var(--text-dim);
  margin-bottom: 5px;
  font-size: 0.9rem;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 10px;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: 8px;
  color: white;
}

.order-summary {
  background: var(--bg-card);
  border-radius: 16px;
  padding: 20px;
  margin: 20px 0;
}

.order-summary h3 {
  color: var(--gold-1);
  margin-bottom: 15px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-light);
}

.summary-row.total {
  border-bottom: none;
  margin-top: 10px;
  padding-top: 15px;
  border-top: 2px solid var(--border-light);
  color: white;
  font-size: 1.2rem;
  font-weight: 700;
}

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
  .order-details-grid {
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
  .form-row {
    grid-template-columns: 1fr;
  }
  .footer-actions {
    flex-direction: column;
    width: 100%;
  }
  .status-select {
    width: 100%;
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
}

@media (max-width: 480px) {
  .orders-manager {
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
}
</style>
