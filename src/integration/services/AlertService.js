// src/integration/services/AlertService.js

import ERPNextService from './ERPNextService';
import ProductSyncService from './ProductSyncService';
import OrderSyncService from './OrderSyncService';

class AlertService {
  constructor() {
    this.alerts = [];
    this.listeners = [];
    this.checkInterval = 5 * 60 * 1000; // 5 دقائق
    this.init();
  }

  init() {
    // بدء المراقبة التلقائية
    setInterval(() => this.checkAllAlerts(), this.checkInterval);
    console.log('🤖 نظام التنبيهات الذكية نشط');
  }

  // ========== تسجيل المستمعين ==========
  subscribe(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  notify(alert) {
    this.listeners.forEach((callback) => callback(alert));
  }

  // ========== التحقق من جميع التنبيهات ==========
  async checkAllAlerts() {
    console.log('🔍 جاري التحقق من التنبيهات...');

    const checks = [
      this.checkInventoryDifferences(),
      this.checkPriceDifferences(),
      this.checkCustomerBalances(),
      this.checkPendingOrders(),
      this.checkLowStock(),
      this.checkSyncErrors(),
    ];

    const results = await Promise.allSettled(checks);
    const newAlerts = results
      .filter((r) => r.status === 'fulfilled' && r.value)
      .flatMap((r) => r.value);

    if (newAlerts.length > 0) {
      this.alerts = [...newAlerts, ...this.alerts].slice(0, 100);
      newAlerts.forEach((alert) => this.notify(alert));
    }
  }

  // ========== 1. تنبيه اختلاف المخزون ==========
  async checkInventoryDifferences() {
    const alerts = [];

    try {
      // جلب المنتجات من المصدرين
      const siteProducts = await ProductSyncService.getSiteProducts();
      const erpnextResponse = await ERPNextService.getProducts();

      if (!erpnextResponse.success) return [];

      const erpnextProducts = erpnextResponse.data;

      // مقارنة المخزون
      for (const siteProduct of siteProducts) {
        const erpProduct = erpnextProducts.find((p) => p.item_code === siteProduct.sku);

        if (erpProduct && siteProduct.stock !== erpProduct.actual_qty) {
          const diff = Math.abs(siteProduct.stock - erpProduct.actual_qty);
          const severity = diff > 10 ? 'high' : diff > 5 ? 'medium' : 'low';

          alerts.push({
            id: `inv-${Date.now()}-${siteProduct.id}`,
            type: 'inventory_difference',
            severity,
            title: 'اختلاف في المخزون',
            message: `المنتج "${siteProduct.name}" لديه مخزون مختلف: ${siteProduct.stock} في الموقع vs ${erpProduct.actual_qty} في ERPNext`,
            product: siteProduct,
            siteStock: siteProduct.stock,
            erpnextStock: erpProduct.actual_qty,
            diff,
            timestamp: new Date().toISOString(),
            read: false,
            actionable: true,
            action: {
              label: 'مزامنة المخزون',
              handler: () => this.syncInventory(siteProduct),
            },
          });
        }
      }
    } catch (error) {
      console.error('Error checking inventory:', error);
    }

    return alerts;
  }

  // ========== 2. تنبيه اختلاف الأسعار ==========
  async checkPriceDifferences() {
    const alerts = [];

    try {
      const siteProducts = await ProductSyncService.getSiteProducts();
      const erpnextResponse = await ERPNextService.getProducts();

      if (!erpnextResponse.success) return [];

      const erpnextProducts = erpnextResponse.data;

      for (const siteProduct of siteProducts) {
        const erpProduct = erpnextProducts.find((p) => p.item_code === siteProduct.sku);

        if (erpProduct && siteProduct.price !== erpProduct.standard_rate) {
          const diff = Math.abs(siteProduct.price - erpProduct.standard_rate);
          const diffPercentage = (diff / siteProduct.price) * 100;

          alerts.push({
            id: `price-${Date.now()}-${siteProduct.id}`,
            type: 'price_difference',
            severity: diffPercentage > 20 ? 'high' : diffPercentage > 10 ? 'medium' : 'low',
            title: 'اختلاف في السعر',
            message: `المنتج "${siteProduct.name}" له سعر مختلف: ${siteProduct.price} ر.س في الموقع vs ${erpProduct.standard_rate} ر.س في ERPNext`,
            product: siteProduct,
            sitePrice: siteProduct.price,
            erpnextPrice: erpProduct.standard_rate,
            diff,
            diffPercentage,
            timestamp: new Date().toISOString(),
            read: false,
            actionable: true,
            action: {
              label: 'تحديث السعر',
              handler: () => this.syncPrice(siteProduct),
            },
          });
        }
      }
    } catch (error) {
      console.error('Error checking prices:', error);
    }

    return alerts;
  }

  // ========== 3. تنبيه عملاء مدينون ==========
  async checkCustomerBalances() {
    const alerts = [];

    try {
      const customers = await ERPNextService.getCustomers();
      // في ERPNext، يمكن جلب الأرصدة المستحقة

      customers.data?.forEach((customer) => {
        // افترض أن هناك حقل outstanding_amount
        if (customer.outstanding_amount > 1000) {
          alerts.push({
            id: `cust-${Date.now()}-${customer.name}`,
            type: 'customer_balance',
            severity: customer.outstanding_amount > 5000 ? 'high' : 'medium',
            title: 'عميل مدين',
            message: `العميل "${customer.customer_name}" عليه مبلغ مستحق ${customer.outstanding_amount} ر.س`,
            customer,
            amount: customer.outstanding_amount,
            timestamp: new Date().toISOString(),
            read: false,
            actionable: true,
            action: {
              label: 'مراجعة الحساب',
              handler: () => this.viewCustomer(customer),
            },
          });
        }
      });
    } catch (error) {
      console.error('Error checking customer balances:', error);
    }

    return alerts;
  }

  // ========== 4. تنبيه طلبات غير مرحّلة ==========
  async checkPendingOrders() {
    const alerts = [];

    try {
      const orders = await OrderSyncService.getSiteOrders();
      const pendingOrders = orders.filter(
        (o) => !o.erpnextSynced && (o.status === 'delivered' || o.status === 'shipped')
      );

      if (pendingOrders.length > 0) {
        alerts.push({
          id: `order-${Date.now()}`,
          type: 'pending_orders',
          severity: pendingOrders.length > 10 ? 'high' : 'medium',
          title: 'طلبات غير مرحّلة',
          message: `هناك ${pendingOrders.length} طلبات مكتملة غير مرحّلة إلى ERPNext`,
          count: pendingOrders.length,
          orders: pendingOrders,
          timestamp: new Date().toISOString(),
          read: false,
          actionable: true,
          action: {
            label: 'ترحيل الكل',
            handler: () => this.syncAllOrders(),
          },
        });
      }
    } catch (error) {
      console.error('Error checking pending orders:', error);
    }

    return alerts;
  }

  // ========== 5. تنبيه مخزون منخفض ==========
  async checkLowStock() {
    const alerts = [];

    try {
      const siteProducts = await ProductSyncService.getSiteProducts();
      const lowStockProducts = siteProducts.filter((p) => p.stock > 0 && p.stock <= 10);

      lowStockProducts.forEach((product) => {
        alerts.push({
          id: `lowstock-${Date.now()}-${product.id}`,
          type: 'low_stock',
          severity: product.stock <= 3 ? 'high' : 'medium',
          title: 'مخزون منخفض',
          message: `المنتج "${product.name}" مخزنه منخفض: ${product.stock} قطع فقط`,
          product,
          stock: product.stock,
          timestamp: new Date().toISOString(),
          read: false,
          actionable: true,
          action: {
            label: 'طلب توريد',
            handler: () => this.createPurchaseOrder(product),
          },
        });
      });
    } catch (error) {
      console.error('Error checking low stock:', error);
    }

    return alerts;
  }

  // ========== 6. تنبيه أخطاء المزامنة ==========
  async checkSyncErrors() {
    const alerts = [];

    try {
      // التحقق من أخطاء المزامنة الأخيرة
      const syncErrors = JSON.parse(localStorage.getItem('syncErrors') || '[]');
      const recentErrors = syncErrors.filter(
        (e) => new Date(e.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000)
      );

      if (recentErrors.length > 0) {
        alerts.push({
          id: `error-${Date.now()}`,
          type: 'sync_errors',
          severity: 'high',
          title: 'أخطاء في المزامنة',
          message: `حدثت ${recentErrors.length} أخطاء في المزامنة خلال آخر 24 ساعة`,
          errors: recentErrors,
          timestamp: new Date().toISOString(),
          read: false,
          actionable: true,
          action: {
            label: 'عرض الأخطاء',
            handler: () => this.viewErrors(recentErrors),
          },
        });
      }
    } catch (error) {
      console.error('Error checking sync errors:', error);
    }

    return alerts;
  }

  // ========== إجراءات التنبيهات ==========
  async syncInventory(product) {
    console.log('🔄 مزامنة المخزون للمنتج:', product.name);
    await ProductSyncService.syncSingleProduct(product.id);
  }

  async syncPrice(product) {
    console.log('💰 تحديث سعر المنتج:', product.name);
    await ProductSyncService.syncSingleProduct(product.id);
  }

  viewCustomer(customer) {
    console.log('👤 عرض العميل:', customer);
    // توجيه لصفحة العميل
  }

  async syncAllOrders() {
    console.log('📦 ترحيل جميع الطلبات');
    await OrderSyncService.syncOrders();
  }

  createPurchaseOrder(product) {
    console.log('📝 إنشاء أمر شراء للمنتج:', product.name);
    // إنشاء أمر شراء في ERPNext
  }

  viewErrors(errors) {
    console.log('⚠️ عرض الأخطاء:', errors);
    // عرض صفحة الأخطاء
  }

  // ========== إدارة التنبيهات ==========
  getAlerts(options = {}) {
    let filtered = this.alerts;

    if (options.type) {
      filtered = filtered.filter((a) => a.type === options.type);
    }

    if (options.severity) {
      filtered = filtered.filter((a) => a.severity === options.severity);
    }

    if (options.unreadOnly) {
      filtered = filtered.filter((a) => !a.read);
    }

    if (options.limit) {
      filtered = filtered.slice(0, options.limit);
    }

    return filtered;
  }

  markAsRead(alertId) {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (alert) {
      alert.read = true;
    }
  }

  markAllAsRead() {
    this.alerts.forEach((a) => (a.read = true));
  }

  clearAlert(alertId) {
    this.alerts = this.alerts.filter((a) => a.id !== alertId);
  }

  clearAllAlerts() {
    this.alerts = [];
  }
}

export default new AlertService();
