// src/router/routes/index.js

import PublicRoutes from './public';
import DashboardRoutes from './dashboard';

// دمج جميع المسارات
const routes = [...PublicRoutes, ...DashboardRoutes];

console.log('📊 المسارات المحملة:', routes); // أضف هذا السطر للتحقق

export default routes;
