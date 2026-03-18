// src/router/routes/dashboard.js

// مسارات لوحة التحكم
export default [
  {
    path: '/dashboard',
    // name: 'Dashboard', // أضف اسم للمسار الرئيسي
    component: () => import('@/views/dashboard/DashboardLayout.vue'), // استخدم نفس اسم المجلد
    meta: {
      requiresAuth: false,
      isAdmin: false,
      title: 'لوحة التحكم',
    },
    children: [
      {
        path: '',
        name: 'DashboardHome',
        component: () => import('@/views/dashboard/DashboardHome.vue'),
        meta: {
          title: 'الرئيسية',
          icon: 'fas fa-home',
        },
      },
      {
        path: 'products',
        name: 'DashboardProducts',
        component: () => import('@/views/dashboard/ProductsManager.vue'),
        meta: {
          title: 'المنتجات',
          icon: 'fas fa-box',
        },
      },
      {
        path: 'orders',
        name: 'DashboardOrders',
        component: () => import('@/views/dashboard/OrdersManager.vue'),
        meta: {
          title: 'الطلبات',
          icon: 'fas fa-shopping-cart',
        },
      },
      {
        path: 'users',
        name: 'DashboardUsers',
        component: () => import('@/views/dashboard/UsersManager.vue'),
        meta: {
          title: 'المستخدمين',
          icon: 'fas fa-users',
        },
      },
      {
        path: 'designs',
        name: 'DashboardDesigns',
        component: () => import('@/views/dashboard/DesignsManager.vue'),
        meta: {
          title: 'التصاميم',
          icon: 'fas fa-paint-brush',
        },
      },
      {
        path: 'settings',
        name: 'DashboardSettings',
        component: () => import('@/views/dashboard/SettingsManager.vue'),
        meta: {
          title: 'الإعدادات',
          icon: 'fas fa-cog',
        },
      },
      {
        path: 'profile',
        name: 'DashboardProfile',
        component: () => import('@/views/dashboard/Profile.vue'),
        meta: {
          title: 'الملف الشخصي',
          icon: 'fas fa-user-circle',
        },
      },
      {
        path: '/erpnext-test',
        name: 'ERPNextTest',
        component: () => import('@/views/ERPNextTest.vue'),
      },
      {
        path: '/product-sync-test',
        name: 'ProductSyncTest',
        component: () => import('@/views/ProductSyncTest.vue'),
      },
    ],
  },
];
