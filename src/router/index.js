// src/router/index.js
import Vue from 'vue';
import VueRouter from 'vue-router';
import routes from './routes'; // استيراد المسارات من مجلد routes

Vue.use(VueRouter);

console.log('📦 المسارات القادمة من routes:', routes);

const router = new VueRouter({
  mode: 'history',
  base: process.env.BASE_URL,
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    } else {
      return { x: 0, y: 0 };
    }
  },
});

console.log('🚀 الراوتر بعد الإنشاء:', router);

// حماية المسارات
import authGuard from './guards/auth';
authGuard(router);

export default router;
