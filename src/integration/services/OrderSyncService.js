import ERPNextService from './ERPNextService';
import store from '@/store';

class OrderSyncService {
  constructor() {
    this.syncInProgress = false;
    this.lastSync = null;
    this.syncStats = {
      total: 0,
      created: 0,
      updated: 0,
      failed: 0,
    };
  }

  // ========== جلب الطلبات من الموقع ==========
  async getSiteOrders() {
    // هنا بنجيب الطلبات من Vuex store
    const orders = store.state.orders?.orders || [];

    // إذا مفيش بيانات حقيقية، نستخدم بيانات وهمية للتجربة
    if (orders.length === 0) {
      return this.getMockSiteOrders();
    }

    return orders;
  }

  // بيانات وهمية للطلبات
  getMockSiteOrders() {
    return [
      {
        id: 'ORD-001',
        customer: 'أحمد محمد',
        customerEmail: 'ahmed@example.com',
        date: '2024-03-15T14:30:00',
        total: 450,
        subtotal: 400,
        shipping: 30,
        tax: 20,
        status: 'delivered',
        items: [
          { sku: 'WAL-001', name: 'ملصق حائط زهور', quantity: 2, price: 45 },
          { sku: 'DR-002', name: 'ملصق باب خشبي', quantity: 1, price: 89 },
        ],
        erpnextSynced: false,
        erpnextInvoiceId: null,
      },
      {
        id: 'ORD-002',
        customer: 'سارة أحمد',
        customerEmail: 'sara@example.com',
        date: '2024-03-10T09:15:00',
        total: 280,
        subtotal: 250,
        shipping: 20,
        tax: 10,
        status: 'delivered',
        items: [
          { sku: 'CAR-003', name: 'إطار سيارة رياضي', quantity: 1, price: 120 },
          { sku: 'KIT-004', name: 'ملصق مطبخ فواكه', quantity: 2, price: 65 },
        ],
        erpnextSynced: true,
        erpnextInvoiceId: 'INV-002',
      },
      {
        id: 'ORD-003',
        customer: 'محمد علي',
        customerEmail: 'mohammed@example.com',
        date: '2024-03-05T16:45:00',
        total: 120,
        subtotal: 100,
        shipping: 15,
        tax: 5,
        status: 'shipped',
        items: [{ sku: 'WAL-005', name: 'ملصق جدار ثلاثي أبعاد', quantity: 1, price: 100 }],
        erpnextSynced: false,
        erpnextInvoiceId: null,
      },
    ];
  }

  // ========== تحويل طلب الموقع إلى فاتورة ERPNext ==========
  transformOrderToInvoice(order) {
    return {
      customer: order.customerEmail,
      date: order.date.split('T')[0], // نأخذ التاريخ فقط
      items: order.items.map((item) => ({
        sku: item.sku,
        quantity: item.quantity,
        price: item.price,
      })),
      total: order.total,
      subtotal: order.subtotal,
      shipping: order.shipping,
      tax: order.tax,
    };
  }

  // ========== مزامنة الطلبات المكتملة فقط ==========
  async syncOrders(options = { create: true }) {
    if (this.syncInProgress) {
      return {
        success: false,
        message: 'Sync already in progress',
      };
    }

    this.syncInProgress = true;
    const startTime = Date.now();
    const results = {
      created: [],
      errors: [],
      stats: {
        total: 0,
        created: 0,
        failed: 0,
        timeMs: 0,
      },
    };

    try {
      // جلب الطلبات من الموقع
      const siteOrders = await this.getSiteOrders();

      // تصفية الطلبات المكتملة فقط وغير المتزامنة
      const pendingOrders = siteOrders.filter(
        (order) =>
          !order.erpnextSynced && (order.status === 'delivered' || order.status === 'shipped')
      );

      results.stats.total = pendingOrders.length;

      // إنشاء فواتير في ERPNext
      if (options.create && pendingOrders.length > 0) {
        console.log(`💰 Creating ${pendingOrders.length} invoices in ERPNext...`);

        for (const order of pendingOrders) {
          try {
            const invoiceData = this.transformOrderToInvoice(order);
            const result = await ERPNextService.createSalesInvoice(invoiceData);

            if (result.success) {
              results.created.push({
                orderId: order.id,
                invoiceId: result.invoiceName,
              });

              // تحديث حالة الطلب في الموقع
              await this.markOrderAsSynced(order.id, result.invoiceName);
            } else {
              results.errors.push({
                order: order.id,
                action: 'create',
                error: result.message,
              });
            }
          } catch (error) {
            results.errors.push({
              order: order.id,
              action: 'create',
              error: error.message,
            });
          }

          await this.sleep(300); // تأخير بين الطلبات
        }
      }

      // تحديث الإحصائيات
      results.stats.created = results.created.length;
      results.stats.failed = results.errors.length;
      results.stats.timeMs = Date.now() - startTime;

      this.logSyncToStore(results);
      this.lastSync = new Date().toISOString();

      console.log('✅ Order sync completed:', results.stats);

      return {
        success: true,
        ...results,
      };
    } catch (error) {
      console.error('❌ Order sync failed:', error);

      return {
        success: false,
        message: error.message,
        errors: [
          {
            action: 'sync',
            error: error.message,
          },
        ],
      };
    } finally {
      this.syncInProgress = false;
    }
  }

  // ========== مزامنة طلب واحد ==========
  async syncSingleOrder(orderId) {
    const siteOrders = await this.getSiteOrders();
    const order = siteOrders.find((o) => o.id === orderId);

    if (!order) {
      return {
        success: false,
        message: 'Order not found',
      };
    }

    if (order.erpnextSynced) {
      return {
        success: false,
        message: 'Order already synced',
      };
    }

    try {
      const invoiceData = this.transformOrderToInvoice(order);
      const result = await ERPNextService.createSalesInvoice(invoiceData);

      if (result.success) {
        await this.markOrderAsSynced(order.id, result.invoiceName);
        return {
          success: true,
          message: 'Order synced successfully',
          invoiceId: result.invoiceName,
        };
      } else {
        return {
          success: false,
          message: result.message,
        };
      }
    } catch (error) {
      return {
        success: false,
        message: error.message,
      };
    }
  }

  // ========== دوال مساعدة ==========
  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async markOrderAsSynced(orderId, invoiceId) {
    // هنا هتعدل store بتاع الطلبات
    console.log(`✅ Order ${orderId} synced to ERPNext as invoice ${invoiceId}`);
    return true;
  }

  logSyncToStore(results) {
    const syncRecord = {
      id: Date.now(),
      type: 'orders',
      timestamp: new Date().toISOString(),
      stats: results.stats,
      errors: results.errors.length,
    };
    console.log('📝 Sync record:', syncRecord);
  }

  getSyncStatus() {
    return {
      inProgress: this.syncInProgress,
      lastSync: this.lastSync,
      stats: this.syncStats,
    };
  }
}

export default new OrderSyncService();
