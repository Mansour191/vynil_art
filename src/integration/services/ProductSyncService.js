import ERPNextService from './ERPNextService';
import store from '@/store';

class ProductSyncService {
  constructor() {
    this.syncInProgress = false;
    this.lastSync = null;
    this.syncStats = {
      total: 0,
      created: 0,
      updated: 0,
      failed: 0,
      skipped: 0,
    };
  }

  // ========== جلب المنتجات من الموقع ==========
  async getSiteProducts() {
    // هنا بنجيب المنتجات من Vuex store بتاع الموقع
    // افترض أن المنتجات مخزنة في store.state.products
    const products = store.state.products?.products || [];

    // لو مفيش store للمنتجات، نستخدم بيانات وهمية
    if (products.length === 0) {
      return this.getMockSiteProducts();
    }

    return products;
  }

  // بيانات وهمية للموقع (للتجربة)
  getMockSiteProducts() {
    return [
      {
        id: 1,
        name: 'ملصق حائط زهور',
        sku: 'WAL-001',
        category: 'walls',
        price: 45,
        stock: 23,
        description: 'ملصق حائط بتصميم زهور طبيعية',
        image: 'https://images.unsplash.com/photo-1613545325278-f24b0cae1224?w=200',
        erpnextSynced: false,
        erpnextItemCode: null,
      },
      {
        id: 2,
        name: 'ملصق باب خشبي كلاسيكي',
        sku: 'DR-002',
        category: 'doors',
        price: 89,
        stock: 15,
        description: 'ملصق باب بتصميم خشبي كلاسيكي',
        image: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=200',
        erpnextSynced: true,
        erpnextItemCode: 'DR-002',
      },
      {
        id: 3,
        name: 'إطار سيارة رياضي أحمر',
        sku: 'CAR-003',
        category: 'cars',
        price: 120,
        stock: 8,
        description: 'إطارات جانبية للسيارات بتصميم رياضي',
        image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=200',
        erpnextSynced: false,
        erpnextItemCode: null,
      },
      {
        id: 4,
        name: 'ملصق مطبخ فواكه',
        sku: 'KIT-004',
        category: 'kitchens',
        price: 65,
        stock: 12,
        description: 'ملصق مطبخ بتصميم فواكه ملونة',
        image: 'https://images.unsplash.com/photo-1606913084609-3e77cc7055b8?w=200',
        erpnextSynced: false,
        erpnextItemCode: null,
      },
    ];
  }

  // ========== مقارنة المنتجات ==========
  compareProducts(siteProducts, erpnextProducts) {
    const result = {
      toCreate: [], // منتجات موجودة في الموقع بس مش في ERPNext
      toUpdate: [], // منتجات موجودة في الاتنين
      toDelete: [], // منتجات في ERPNext بس مش في الموقع (اختياري)
      alreadySynced: [], // منتجات متزامنة بالفعل
    };

    // إنشاء Map للبحث السريع في ERPNext
    const erpnextMap = new Map();
    erpnextProducts.forEach((p) => {
      erpnextMap.set(p.item_code, p);
      erpnextMap.set(p.item_name, p); // كمان بالاسم
    });

    // فحص كل منتج في الموقع
    siteProducts.forEach((siteProduct) => {
      // ابحث في ERPNext باستخدام SKU أو الاسم
      const erpnextProduct = erpnextMap.get(siteProduct.sku) || erpnextMap.get(siteProduct.name);

      if (!erpnextProduct) {
        // المنتج مش موجود في ERPNext
        result.toCreate.push(siteProduct);
      } else {
        // المنتج موجود، نفحص إذا في تغييرات
        const needsUpdate = this.checkIfNeedsUpdate(siteProduct, erpnextProduct);

        if (needsUpdate) {
          result.toUpdate.push({
            site: siteProduct,
            erpnext: erpnextProduct,
          });
        } else {
          result.alreadySynced.push(siteProduct);
        }
      }
    });

    // اختياري: فحص المنتجات الموجودة في ERPNext ومش في الموقع
    erpnextProducts.forEach((erpProduct) => {
      const exists = siteProducts.some(
        (p) => p.sku === erpProduct.item_code || p.name === erpProduct.item_name
      );
      if (!exists) {
        result.toDelete.push(erpProduct);
      }
    });

    return result;
  }

  // فحص إذا كان المنتج يحتاج تحديث
  checkIfNeedsUpdate(siteProduct, erpnextProduct) {
    return (
      siteProduct.price !== erpnextProduct.standard_rate ||
      siteProduct.name !== erpnextProduct.item_name ||
      siteProduct.description !== erpnextProduct.description
    );
  }

  // ========== تنفيذ المزامنة ==========
  async syncProducts(options = { create: true, update: true, delete: false }) {
    if (this.syncInProgress) {
      console.log('⚠️ Product sync already in progress');
      return {
        success: false,
        message: 'Sync already in progress',
      };
    }

    this.syncInProgress = true;
    const startTime = Date.now();
    const results = {
      created: [],
      updated: [],
      deleted: [],
      errors: [],
      stats: {
        total: 0,
        created: 0,
        updated: 0,
        deleted: 0,
        failed: 0,
        timeMs: 0,
      },
    };

    try {
      // 1. جلب المنتجات من المصدرين
      console.log('📥 Fetching products from site...');
      const siteProducts = await this.getSiteProducts();

      console.log('📥 Fetching products from ERPNext...');
      const erpnextResponse = await ERPNextService.getProducts();
      const erpnextProducts = erpnextResponse.success ? erpnextResponse.data : [];

      // 2. مقارنة المنتجات
      console.log('🔄 Comparing products...');
      const comparison = this.compareProducts(siteProducts, erpnextProducts);

      // 3. إنشاء المنتجات الجديدة
      if (options.create && comparison.toCreate.length > 0) {
        console.log(`➕ Creating ${comparison.toCreate.length} products in ERPNext...`);

        for (const product of comparison.toCreate) {
          try {
            const result = await ERPNextService.createProduct(product);
            if (result.success) {
              results.created.push({
                product: product.name,
                erpnextCode: result.data.item_code,
              });

              // تحديث حالة المنتج في الموقع
              await this.markProductAsSynced(product.id, result.data.item_code);
            } else {
              results.errors.push({
                product: product.name,
                action: 'create',
                error: result.message,
              });
            }
          } catch (error) {
            results.errors.push({
              product: product.name,
              action: 'create',
              error: error.message,
            });
          }

          // تأخير بسيط بين الطلبات
          await this.sleep(200);
        }
      }

      // 4. تحديث المنتجات الموجودة
      if (options.update && comparison.toUpdate.length > 0) {
        console.log(`🔄 Updating ${comparison.toUpdate.length} products in ERPNext...`);

        for (const item of comparison.toUpdate) {
          try {
            const result = await ERPNextService.updateProduct(item.erpnext.item_code, item.site);

            if (result.success) {
              results.updated.push({
                product: item.site.name,
                erpnextCode: item.erpnext.item_code,
              });
            } else {
              results.errors.push({
                product: item.site.name,
                action: 'update',
                error: result.message,
              });
            }
          } catch (error) {
            results.errors.push({
              product: item.site.name,
              action: 'update',
              error: error.message,
            });
          }

          await this.sleep(200);
        }
      }

      // 5. حذف المنتجات (اختياري)
      if (options.delete && comparison.toDelete.length > 0) {
        console.log(`🗑️ Deleting ${comparison.toDelete.length} products from ERPNext...`);
        // تنفيذ الحذف إذا أردت
      }

      // 6. تحديث الإحصائيات
      results.stats = {
        total: siteProducts.length,
        created: results.created.length,
        updated: results.updated.length,
        deleted: results.deleted.length,
        failed: results.errors.length,
        timeMs: Date.now() - startTime,
      };

      // 7. تسجيل المزامنة في Vuex
      this.logSyncToStore(results);

      console.log('✅ Product sync completed:', results.stats);

      return {
        success: true,
        ...results,
      };
    } catch (error) {
      console.error('❌ Product sync failed:', error);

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
      this.lastSync = new Date().toISOString();
    }
  }

  // ========== دوال مساعدة ==========

  // تأخير
  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // تحديث حالة المنتج في الموقع
  async markProductAsSynced(productId, erpnextCode) {
    // هنا هتعدل store بتاع المنتجات
    // مثلاً: store.commit('products/SET_SYNCED', { id: productId, erpnextCode })
    console.log(`✅ Product ${productId} synced to ERPNext as ${erpnextCode}`);
    return true;
  }

  // تسجيل المزامنة في Vuex
  logSyncToStore(results) {
    const syncRecord = {
      id: Date.now(),
      type: 'products',
      timestamp: new Date().toISOString(),
      stats: results.stats,
      errors: results.errors.length,
    };

    // store.commit('integration/ADD_SYNC_HISTORY', syncRecord);
    console.log('📝 Sync record:', syncRecord);
  }

  // ========== دوال للتحكم في المزامنة ==========

  // مزامنة منتج واحد
  async syncSingleProduct(productId) {
    const siteProducts = await this.getSiteProducts();
    const product = siteProducts.find((p) => p.id === productId);

    if (!product) {
      return {
        success: false,
        message: 'Product not found',
      };
    }

    const erpnextResponse = await ERPNextService.getProducts();
    const erpnextProducts = erpnextResponse.data || [];

    const existing = erpnextProducts.find(
      (p) => p.item_code === product.sku || p.item_name === product.name
    );

    if (existing) {
      return await ERPNextService.updateProduct(existing.item_code, product);
    } else {
      return await ERPNextService.createProduct(product);
    }
  }

  // جلب حالة المزامنة
  getSyncStatus() {
    return {
      inProgress: this.syncInProgress,
      lastSync: this.lastSync,
      stats: this.syncStats,
    };
  }

  // إعادة تعيين الإحصائيات
  resetStats() {
    this.syncStats = {
      total: 0,
      created: 0,
      updated: 0,
      failed: 0,
      skipped: 0,
    };
  }
}

export default new ProductSyncService();
