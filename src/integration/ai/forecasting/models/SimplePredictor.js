import * as ss from 'simple-statistics';
import regression from 'regression';

class SimplePredictor {
  constructor() {
    this.models = {
      linear: null,
      seasonal: {},
    };
  }

  // توقع باستخدام الانحدار الخطي
  linearRegression(data, daysToPredict = 30) {
    if (data.length < 2) return null;

    // تحضير البيانات
    const points = data.map((val, i) => [i, val]);

    // حساب الانحدار
    const result = regression.linear(points);

    // توقع الأيام القادمة
    const predictions = [];
    for (let i = data.length; i < data.length + daysToPredict; i++) {
      const predicted = result.equation[0] * i + result.equation[1];
      predictions.push(Math.max(0, Math.round(predicted)));
    }

    return {
      predictions,
      equation: result.equation,
      r2: result.r2,
      nextDay: predictions[0],
      nextWeek: predictions.slice(0, 7).reduce((a, b) => a + b, 0),
      nextMonth: predictions.slice(0, 30).reduce((a, b) => a + b, 0),
    };
  }

  // توقع موسمي (حسب أيام الأسبوع)
  seasonalForecast(data, period = 7) {
    if (data.length < period) return null;

    const seasonal = [];

    // حساب المتوسط لكل يوم في الأسبوع
    for (let i = 0; i < period; i++) {
      const values = [];
      for (let j = i; j < data.length; j += period) {
        if (data[j] !== undefined) values.push(data[j]);
      }
      if (values.length > 0) {
        seasonal.push(ss.mean(values));
      }
    }

    return seasonal;
  }

  // المتوسط المتحرك
  movingAverage(data, window = 7) {
    if (data.length < window) return [];

    const averages = [];
    for (let i = window; i < data.length; i++) {
      const sum = data.slice(i - window, i).reduce((a, b) => a + b, 0);
      averages.push(Math.round(sum / window));
    }
    return averages;
  }

  // توقع مع الموسمية (الأكثر دقة)
  predictWithSeasonality(data, daysToPredict = 30) {
    if (data.length < 14) return null;

    const seasonal = this.seasonalForecast(data, 7);
    const trend = this.linearRegression(data);

    if (!trend) return null;

    const predictions = [];
    for (let i = 0; i < daysToPredict; i++) {
      const dayOfWeek = i % 7;
      const trendValue = trend.equation[0] * (data.length + i) + trend.equation[1];

      // إذا كان عندنا بيانات موسمية
      if (seasonal && seasonal[dayOfWeek]) {
        const seasonalMean = ss.mean(seasonal);
        const seasonalFactor = seasonal[dayOfWeek] / (seasonalMean || 1);
        predictions.push(Math.max(0, Math.round(trendValue * seasonalFactor)));
      } else {
        predictions.push(Math.max(0, Math.round(trendValue)));
      }
    }

    return {
      predictions,
      total: predictions.reduce((a, b) => a + b, 0),
      average: Math.round(ss.mean(predictions)),
      confidence: this.calculateConfidence(data, predictions),
      seasonal,
    };
  }

  // حساب الثقة في التوقعات
  calculateConfidence(historical) {
    if (historical.length < 30) return 70; // ثقة أساسية

    const recentData = historical.slice(-30);
    const variance = ss.variance(recentData);
    const mean = ss.mean(recentData);

    if (mean === 0) return 50;

    const cv = variance / mean; // معامل الاختلاف

    // ثقة أقل كلما زاد التباين
    let confidence = Math.max(0, Math.min(100, 100 - cv * 50));

    // تعديل حسب كمية البيانات
    if (historical.length > 100) confidence += 10;
    if (historical.length > 200) confidence += 5;

    return Math.min(95, Math.round(confidence));
  }

  // تحليل الموسمية (شهرية)
  analyzeSeasonality(data) {
    if (data.length < 60) return null;

    const monthly = {};

    for (let i = 0; i < data.length; i++) {
      const month = i % 12;
      if (!monthly[month]) monthly[month] = [];
      monthly[month].push(data[i]);
    }

    const analysis = {};
    for (let month = 0; month < 12; month++) {
      if (monthly[month]?.length > 0) {
        analysis[month] = {
          avg: ss.mean(monthly[month]),
          min: Math.min(...monthly[month]),
          max: Math.max(...monthly[month]),
        };
      }
    }

    return analysis;
  }

  // اكتشاف الاتجاهات (Trend Detection)
  detectTrends(data) {
    const recent = data.slice(-30);
    const older = data.slice(-60, -30);

    const recentAvg = ss.mean(recent);
    const olderAvg = ss.mean(older);

    const change = ((recentAvg - olderAvg) / (olderAvg || 1)) * 100;

    let trend = 'stable';
    if (change > 10) trend = 'rising';
    if (change > 20) trend = 'strong_rise';
    if (change < -10) trend = 'falling';
    if (change < -20) trend = 'strong_fall';

    return {
      trend,
      change: Math.round(change * 10) / 10,
      recentAvg: Math.round(recentAvg),
      olderAvg: Math.round(olderAvg),
    };
  }
}

export default new SimplePredictor();
