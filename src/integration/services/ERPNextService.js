import config from '../config/erpnext.config';

class ERPNextService {
  constructor() {
    this.config = config;
    this.connectionStatus = false;
    this.lastSync = null;
    this.syncInProgress = false;
    this.errorLog = [];

    // بيانات وهمية للتجربة
    this.mockProducts = this.generateMockProducts();
    this.mockCustomers = this.generateMockCustomers();
  }

  // ========== دوال مساعدة للبيانات الوهمية ==========

  generateMockProducts() {
    return [
      {
        name: 'PROD-001',
        item_name: 'ملصق جدار وردة حمراء',
        item_code: 'WAL-001',
        stock_uom: 'Unit',
        standard_rate: 45,
        actual_qty: 23,
      },
      {
        name: 'PROD-002',
        item_name: 'ملصق باب خشبي كلاسيكي',
        item_code: 'DR-002',
        stock_uom: 'Unit',
        standard_rate: 89,
        actual_qty: 15,
      },
      {
        name: 'PROD-003',
        item_name: 'إطار سيارة رياضي أحمر',
        item_code: 'CAR-003',
        stock_uom: 'Unit',
        standard_rate: 120,
        actual_qty: 8,
      },
      {
        name: 'PROD-004',
        item_name: 'ملصق مطبخ فواكه',
        item_code: 'KIT-004',
        stock_uom: 'Unit',
        standard_rate: 65,
        actual_qty: 12,
      },
      {
        name: 'PROD-005',
        item_name: 'ملصق جدار ثلاثي أبعاد',
        item_code: 'WAL-005',
        stock_uom: 'Unit',
        standard_rate: 200,
        actual_qty: 5,
      },
    ];
  }

  generateMockCustomers() {
    return [
      {
        name: 'CUS-001',
        customer_name: 'أحمد محمد',
        customer_group: 'Individual',
        email_id: 'ahmed@example.com',
        mobile_no: '0555123456',
      },
      {
        name: 'CUS-002',
        customer_name: 'سارة أحمد',
        customer_group: 'Individual',
        email_id: 'sara@example.com',
        mobile_no: '0555987654',
      },
      {
        name: 'CUS-003',
        customer_name: 'محمد علي',
        customer_group: 'Individual',
        email_id: 'mohammed@example.com',
        mobile_no: '0555777888',
      },
    ];
  }

  // ========== دوال الاتصال الأساسية (وهمية) ==========

  // اختبار الاتصال - يحاكي اتصال ناجح
  async testConnection() {
    console.log('🔌 Testing ERPNext connection...');

    return new Promise((resolve) => {
      setTimeout(() => {
        this.connectionStatus = true;
        console.log('✅ ERPNext connection successful (Mock)');

        resolve({
          success: true,
          data: { message: 'Connected to mock ERPNext' },
          message: 'Connected successfully (Demo Mode)',
        });
      }, 1000);
    });
  }

  // ========== دوال المنتجات (وهمية) ==========

  // جلب جميع المنتجات
  async getProducts() {
    console.log('📦 Fetching products from mock ERPNext...');

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: this.mockProducts,
          count: this.mockProducts.length,
        });
      }, 500);
    });
  }

  // جلب منتج محدد
  async getProduct(itemCode) {
    const product = this.mockProducts.find((p) => p.item_code === itemCode);

    return new Promise((resolve) => {
      setTimeout(() => {
        if (product) {
          resolve({
            success: true,
            data: product,
          });
        } else {
          resolve({
            success: false,
            message: 'Product not found',
          });
        }
      }, 300);
    });
  }

  // إنشاء منتج جديد
  async createProduct(productData) {
    console.log('➕ Creating product in mock ERPNext:', productData);

    return new Promise((resolve) => {
      setTimeout(() => {
        const newProduct = {
          name: `PROD-${Date.now()}`,
          item_code: productData.sku || `PROD-${this.mockProducts.length + 1}`,
          item_name: productData.name,
          stock_uom: 'Unit',
          standard_rate: productData.price,
          actual_qty: 0,
        };

        this.mockProducts.push(newProduct);

        resolve({
          success: true,
          data: newProduct,
          message: 'Product created successfully (Mock)',
        });
      }, 800);
    });
  }

  // تحديث منتج
  async updateProduct(itemCode, productData) {
    console.log('🔄 Updating product in mock ERPNext:', itemCode, productData);

    return new Promise((resolve) => {
      setTimeout(() => {
        const index = this.mockProducts.findIndex((p) => p.item_code === itemCode);

        if (index !== -1) {
          this.mockProducts[index] = {
            ...this.mockProducts[index],
            item_name: productData.name || this.mockProducts[index].item_name,
            standard_rate: productData.price || this.mockProducts[index].standard_rate,
          };

          resolve({
            success: true,
            data: this.mockProducts[index],
            message: 'Product updated successfully (Mock)',
          });
        } else {
          resolve({
            success: false,
            message: 'Product not found',
          });
        }
      }, 600);
    });
  }

  // حذف منتج
  async deleteProduct(itemCode) {
    console.log('🗑️ Deleting product from mock ERPNext:', itemCode);

    return new Promise((resolve) => {
      setTimeout(() => {
        const initialLength = this.mockProducts.length;
        this.mockProducts = this.mockProducts.filter((p) => p.item_code !== itemCode);

        if (this.mockProducts.length < initialLength) {
          resolve({
            success: true,
            message: 'Product deleted successfully (Mock)',
          });
        } else {
          resolve({
            success: false,
            message: 'Product not found',
          });
        }
      }, 500);
    });
  }

  // ========== دوال المخزون (وهمية) ==========

  // جلب رصيد المخزون
  async getStockBalance(itemCode) {
    const product = this.mockProducts.find((p) => p.item_code === itemCode);

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          quantity: product?.actual_qty || 0,
          data: product?.actual_qty || 0,
        });
      }, 300);
    });
  }

  // ========== دوال العملاء (وهمية) ==========

  // جلب جميع العملاء
  async getCustomers() {
    console.log('👥 Fetching customers from mock ERPNext...');

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: this.mockCustomers,
          count: this.mockCustomers.length,
        });
      }, 500);
    });
  }

  // إنشاء عميل جديد
  async createCustomer(customerData) {
    console.log('➕ Creating customer in mock ERPNext:', customerData);

    return new Promise((resolve) => {
      setTimeout(() => {
        const newCustomer = {
          name: `CUS-${Date.now()}`,
          customer_name: customerData.name,
          customer_group: 'Individual',
          email_id: customerData.email,
          mobile_no: customerData.phone,
        };

        this.mockCustomers.push(newCustomer);

        resolve({
          success: true,
          data: newCustomer,
          message: 'Customer created successfully (Mock)',
        });
      }, 800);
    });
  }

  // ========== دوال الفواتير (وهمية) ==========

  // إنشاء فاتورة مبيعات
  async createSalesInvoice(invoiceData) {
    console.log('💰 Creating sales invoice in mock ERPNext:', invoiceData);

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: {
            name: `INV-${Date.now()}`,
            ...invoiceData,
          },
          invoiceName: `INV-${Date.now()}`,
          message: 'Invoice created successfully (Mock)',
        });
      }, 1000);
    });
  }

  // ========== دوال الحالة ==========

  getConnectionStatus() {
    return {
      connected: this.connectionStatus,
      lastSync: this.lastSync,
      syncInProgress: this.syncInProgress,
      errors: this.errorLog.length,
      mode: 'DEMO', // 👈 مؤشر أننا في وضع التجربة
    };
  }

  // إعادة تعيين البيانات الوهمية
  resetMockData() {
    this.mockProducts = this.generateMockProducts();
    this.mockCustomers = this.generateMockCustomers();
    console.log('🔄 Mock data reset complete');
  }

  // تحديث عميل
  async updateCustomer(customerId, customerData) {
    console.log('🔄 Updating customer in mock ERPNext:', customerId, customerData);

    return new Promise((resolve) => {
      setTimeout(() => {
        const index = this.mockCustomers.findIndex((c) => c.name === customerId);
        if (index !== -1) {
          this.mockCustomers[index] = {
            ...this.mockCustomers[index],
            customer_name: customerData.name,
            email_id: customerData.email,
            mobile_no: customerData.phone,
          };
          resolve({
            success: true,
            data: this.mockCustomers[index],
            message: 'Customer updated successfully (Mock)',
          });
        } else {
          resolve({
            success: false,
            message: 'Customer not found',
          });
        }
      }, 600);
    });
  }

  // جلب عميل محدد
  async getCustomer(customerId) {
    const customer = this.mockCustomers.find((c) => c.name === customerId);
    return new Promise((resolve) => {
      setTimeout(() => {
        if (customer) {
          resolve({
            success: true,
            data: customer,
          });
        } else {
          resolve({
            success: false,
            message: 'Customer not found',
          });
        }
      }, 300);
    });
  }

  // حذف عميل
  async deleteCustomer(customerId) {
    console.log('🗑️ Deleting customer from mock ERPNext:', customerId);
    return new Promise((resolve) => {
      setTimeout(() => {
        const initialLength = this.mockCustomers.length;
        this.mockCustomers = this.mockCustomers.filter((c) => c.name !== customerId);
        if (this.mockCustomers.length < initialLength) {
          resolve({
            success: true,
            message: 'Customer deleted successfully (Mock)',
          });
        } else {
          resolve({
            success: false,
            message: 'Customer not found',
          });
        }
      }, 500);
    });
  }
  // جلب فاتورة محددة
  async getSalesInvoice(invoiceId) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: {
            name: invoiceId,
            customer: 'أحمد محمد',
            total: 450,
            status: 'Paid',
          },
        });
      }, 300);
    });
  }

  // جلب جميع الفواتير
  async getSalesInvoices() {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: [
            { name: 'INV-001', customer: 'أحمد محمد', total: 450, status: 'Paid' },
            { name: 'INV-002', customer: 'سارة أحمد', total: 280, status: 'Draft' },
          ],
        });
      }, 500);
    });
  }

  // تحديث فاتورة
  async updateSalesInvoice() {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          message: 'Invoice updated successfully (Mock)',
        });
      }, 600);
    });
  }
  // إنشاء أمر بيع
  async createSalesOrder(orderData) {
    console.log('📝 Creating sales order in mock ERPNext:', orderData);
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: {
            name: `SO-${Date.now()}`,
            ...orderData,
          },
          message: 'Sales order created successfully (Mock)',
        });
      }, 800);
    });
  }

  // جلب أوامر البيع
  async getSalesOrders() {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: [{ name: 'SO-001', customer: 'أحمد محمد', total: 450, status: 'To Deliver' }],
        });
      }, 500);
    });
  }
  // بحث عن منتجات
  async searchProducts(query) {
    const results = this.mockProducts.filter(
      (p) => p.item_name.includes(query) || p.item_code.includes(query)
    );
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: results,
          count: results.length,
        });
      }, 300);
    });
  }

  // بحث عن عملاء
  async searchCustomers(query) {
    const results = this.mockCustomers.filter(
      (c) => c.customer_name.includes(query) || c.email_id.includes(query)
    );
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: results,
          count: results.length,
        });
      }, 300);
    });
  }
}

export default new ERPNextService();
