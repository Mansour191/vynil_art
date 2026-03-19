import AlertService from './AlertService';

class EmailService {
  constructor() {
    this.config = {
      enabled: true,
      smtp: {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
      },
      recipients: {
        admin: 'admin@vinylart.com',
        accountant: 'accountant@vinylart.com',
        manager: 'manager@vinylart.com',
      },
    };
    this.loadConfig();
  }

  loadConfig() {
    const saved = localStorage.getItem('emailConfig');
    if (saved) {
      this.config = JSON.parse(saved);
    }
  }

  saveConfig() {
    localStorage.setItem('emailConfig', JSON.stringify(this.config));
  }

  // إرسال بريد إلكتروني
  async sendEmail(options) {
    if (!this.config.enabled) {
      console.log('📧 نظام البريد معطل');
      return { success: false, message: 'Email system disabled' };
    }

    console.log(`📧 إرسال بريد إلى ${options.to}:`, options.subject);
    console.log('📝 المحتوى:', options.body);

    // محاكاة إرسال بريد
    await AlertService.sendAlert({
      type: 'email_sent',
      severity: 'low',
      title: '📧 تم إرسال بريد إلكتروني',
      message: `إلى: ${options.to}\nالموضوع: ${options.subject}`,
    });

    // حفظ في سجل البريد
    this.logEmail(options);

    return { success: true };
  }

  logEmail(email) {
    const logs = JSON.parse(localStorage.getItem('emailLogs') || '[]');
    logs.unshift({
      ...email,
      timestamp: new Date().toISOString(),
    });

    // احتفظ بآخر 50 بريد فقط
    if (logs.length > 50) logs.pop();

    localStorage.setItem('emailLogs', JSON.stringify(logs));
  }

  // إشعارات للمدير
  async notifyAdmin(type, data) {
    const messages = {
      sync_error: {
        subject: '⚠️ خطأ في مزامنة ERPNext',
        template: (data) => `حدث خطأ أثناء مزامنة ${data.entity}: ${data.error}`,
      },
      low_stock: {
        subject: '📦 تنبيه مخزون منخفض',
        template: (data) => `المنتج "${data.product}" مخزنه منخفض: ${data.stock} قطع فقط`,
      },
      new_order: {
        subject: '🛍️ طلب جديد',
        template: (data) => `تم إنشاء طلب جديد رقم ${data.orderId} بقيمة ${data.total} ر.س`,
      },
    };

    const message = messages[type];
    if (message) {
      await this.sendEmail({
        to: this.config.recipients.admin,
        subject: message.subject,
        body: message.template(data),
      });
    }
  }

  // إشعارات للمحاسب
  async notifyAccountant(type, data) {
    const messages = {
      invoice_created: {
        subject: '💰 فاتورة جديدة',
        template: (data) =>
          `تم إنشاء فاتورة رقم ${data.invoiceId} للعميل ${data.customer} بقيمة ${data.amount} ر.س`,
      },
      payment_received: {
        subject: '💳 دفعة مستلمة',
        template: (data) => `تم استلام دفعة بقيمة ${data.amount} ر.س من ${data.customer}`,
      },
    };

    const message = messages[type];
    if (message) {
      await this.sendEmail({
        to: this.config.recipients.accountant,
        subject: message.subject,
        body: message.template(data),
      });
    }
  }

  // إرسال تقارير دورية
  async sendPeriodicReport(type, data) {
    const reports = {
      daily: {
        subject: '📊 التقرير اليومي',
        template: (data) =>
          `📈 ملخص اليوم:\nمبيعات: ${data.sales} ر.س\nطلبات جديدة: ${data.orders}\nعملاء جدد: ${data.customers}`,
      },
      weekly: {
        subject: '📈 التقرير الأسبوعي',
        template: (data) =>
          `📊 ملخص الأسبوع:\nمبيعات: ${data.sales} ر.س\nأفضل منتج: ${data.topProduct}\nنمو: ${data.growth}%`,
      },
      monthly: {
        subject: '📉 التقرير الشهري',
        template: (data) =>
          `📈 ملخص الشهر:\nمبيعات: ${data.sales} ر.س\nإجمالي الأرباح: ${data.profit} ر.س\nنمو سنوي: ${data.yearlyGrowth}%`,
      },
    };

    const report = reports[type];
    if (report) {
      await this.sendEmail({
        to: this.config.recipients.manager,
        subject: report.subject,
        body: report.template(data),
      });
    }
  }

  // الحصول على سجل البريد
  getEmailLogs(limit = 20) {
    const logs = JSON.parse(localStorage.getItem('emailLogs') || '[]');
    return logs.slice(0, limit);
  }

  // تحديث إعدادات البريد
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    this.saveConfig();
  }
}

export default new EmailService();
