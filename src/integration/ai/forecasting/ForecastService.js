import DataCollector from './data/DataCollector';
import SimplePredictor from './models/SimplePredictor';
import AlertService from '../../services/AlertService';

class ForecastService {
  constructor() {
    this.cache = {
      lastUpdate: null,
      forecasts: null,
      products: null,
    };
  }

  // ========== توقعات عامة ==========

  async getGeneralForecast(days = 30) {
    try {
      // جمع البيانات
      const data = await DataCollector.collectAllData();

      if (!data.success) {
        throw new Error('فشل جمع البيانات');
      }

      // استخراج المبيعات اليومية
      const dailySales = data.salesData.map((d) => d.revenue);

      if (dailySales.length < 7) {
        return this.getDefaultForecast();
      }

      // توقع باستخدام النموذج الموسمي
      const forecast = SimplePredictor.predictWithSeasonality(dailySales, days);

      if (!forecast) {
        return this.getDefaultForecast();
      }

      // تحليل الاتجاهات
      const trends = SimplePredictor.detectTrends(dailySales);

      // تحليل الموسمية الشهرية
      const seasonality = SimplePredictor.analyzeSeasonality(dailySales);

      const result = {
        success: true,
        generatedAt: new Date().toISOString(),
        basedOn: data.stats.daysOfData + ' يوم من البيانات',
        confidence: forecast.confidence,
        total: forecast.total,
        average: forecast.average,
        predictions: forecast.predictions,
        trends,
        seasonality,
        details: {
          nextDay: forecast.predictions[0],
          nextWeek: forecast.predictions.slice(0, 7).reduce((a, b) => a + b, 0),
          nextMonth: forecast.total,
        },
      };

      // حفظ في الكاش
      this.cache.lastUpdate = new Date().toISOString();
      this.cache.forecasts = result;

      // فحص التنبيهات
      this.checkAlerts(result);

      return result;
    } catch (error) {
      console.error('خطأ في التوقعات:', error);
      return this.getDefaultForecast();
    }
  }

  // ========== توقعات لمنتج معين ==========

  async getProductForecast(productId, days = 30) {
    const data = await DataCollector.collectAllData();
    const productSales = DataCollector.getProductSales(productId);

    if (productSales.length < 3) {
      return {
        success: false,
        message: 'بيانات غير كافية لهذا المنتج',
      };
    }

    const salesValues = productSales.map((p) => p.quantity);
    const forecast = SimplePredictor.predictWithSeasonality(salesValues, days);

    const product = data.products.find((p) => p.id === productId);

    return {
      success: true,
      product: product?.name || 'منتج',
      currentStock: product?.stock || 0,
      forecast,
      recommendations: this.getProductRecommendations(product, forecast),
    };
  }

  // ========== توقعات حسب التصنيف ==========

  async getCategoryForecast(category, days = 30) {
    const categorySales = DataCollector.getCategorySales(category);

    if (categorySales.length < 7) {
      return {
        success: false,
        message: 'بيانات غير كافية لهذا التصنيف',
      };
    }

    const salesValues = categorySales.map((c) => c.revenue);
    const forecast = SimplePredictor.predictWithSeasonality(salesValues, days);

    return {
      success: true,
      category,
      forecast,
      trends: SimplePredictor.detectTrends(salesValues),
    };
  }

  // ========== توقعات المخزون ==========

  async getInventoryForecast() {
    const data = await DataCollector.collectAllData();
    const predictions = [];

    for (const product of data.products) {
      const productSales = DataCollector.getProductSales(product.id);

      if (productSales.length > 3) {
        const salesValues = productSales.map((p) => p.quantity);
        const forecast = SimplePredictor.predictWithSeasonality(salesValues, 30);

        if (forecast) {
          const dailyAverage = forecast.average;
          const daysUntilZero = dailyAverage > 0 ? Math.floor(product.stock / dailyAverage) : 999;

          predictions.push({
            productId: product.id,
            productName: product.name,
            currentStock: product.stock,
            dailyAverage,
            daysUntilZero,
            risk: daysUntilZero < 7 ? 'high' : daysUntilZero < 15 ? 'medium' : 'low',
            suggestedOrder: Math.max(0, Math.ceil(dailyAverage * 30) - product.stock),
          });
        }
      }
    }

    // ترتيب حسب الأكثر خطورة
    predictions.sort((a, b) => a.daysUntilZero - b.daysUntilZero);

    return {
      success: true,
      predictions,
      critical: predictions.filter((p) => p.risk === 'high'),
      warning: predictions.filter((p) => p.risk === 'medium'),
      safe: predictions.filter((p) => p.risk === 'low'),
    };
  }

  // ========== توصيات ==========

  getProductRecommendations(product, forecast) {
    if (!product || !forecast) return [];

    const recommendations = [];
    const dailyAverage = forecast.average;
    const stock = product.stock;

    if (stock < dailyAverage * 7) {
      recommendations.push({
        type: 'urgent',
        message: `⚠️ مخزون ${product.name} سينفد خلال ${Math.floor(stock / dailyAverage)} أيام`,
        action: 'شراء فوري',
      });
    } else if (stock < dailyAverage * 15) {
      recommendations.push({
        type: 'warning',
        message: `📦 مخزون ${product.name} منخفض، ينصح بالشراء خلال أسبوع`,
        action: 'تخطيط شراء',
      });
    }

    if (forecast.confidence > 85) {
      recommendations.push({
        type: 'info',
        message: `✨ دقة التوقعات عالية (${forecast.confidence}%)، يمكن الاعتماد عليها`,
        action: 'متابعة',
      });
    }

    return recommendations;
  }

  // ========== فحص التنبيهات ==========

  async checkAlerts(forecast) {
    if (!forecast) return;

    // تنبيه نمو غير طبيعي
    if (forecast.trends.change > 30) {
      await AlertService.sendAlert({
        type: 'forecast',
        severity: 'high',
        title: '📈 نمو قوي في المبيعات',
        message: `المبيعات في ارتفاع بنسبة ${forecast.trends.change}%، تأكد من توفر المخزون`,
        actionable: true,
        action: {
          label: 'عرض التفاصيل',
          handler: () => {},
        },
      });
    }

    // تنبيه انخفاض حاد
    if (forecast.trends.change < -20) {
      await AlertService.sendAlert({
        type: 'forecast',
        severity: 'high',
        title: '📉 انخفاض في المبيعات',
        message: `المبيعات انخفضت بنسبة ${Math.abs(
          forecast.trends.change
        )}%، قد تحتاج لعروض ترويجية`,
        actionable: true,
        action: {
          label: 'تحليل',
          handler: () => {},
        },
      });
    }
  }

  // ========== توقعات افتراضية (للحالات الطارئة) ==========

  getDefaultForecast() {
    return {
      success: true,
      generatedAt: new Date().toISOString(),
      basedOn: 'بيانات محدودة',
      confidence: 60,
      total: 0,
      average: 0,
      predictions: [],
      trends: {
        trend: 'stable',
        change: 0,
        recentAvg: 0,
        olderAvg: 0,
      },
      details: {
        nextDay: 0,
        nextWeek: 0,
        nextMonth: 0,
      },
    };
  }

  // ========== الحصول على آخر توقعات ==========

  getCachedForecast() {
    return this.cache.forecasts;
  }
}

export default new ForecastService();
