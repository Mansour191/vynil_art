// router/routes/public.js
// المسارات العامة (لا تحتاج تسجيل دخول)
export default [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
    meta: { title: 'الرئيسية' },
  },
  {
    path: '/about',
    name: 'About',
    component: () => import('@/views/About.vue'),
    meta: { title: 'من نحن' },
  },
  {
    path: '/contact',
    name: 'Contact',
    component: () => import('@/views/Contact.vue'),
    meta: { title: 'اتصل بنا' },
  },
  {
    path: '/gallery',
    name: 'Gallery',
    component: () => import('@/views/Gallery.vue'),
    meta: { title: 'معرض الأعمال' },
  },
  {
    path: '/post/:id/:slug?',
    name: 'Post',
    component: () => import('@/views/Post.vue'),
    meta: { title: 'تفاصيل المقال' },
  },
  {
    path: '/privacy',
    name: 'Privacy',
    component: () => import('@/views/Privacy.vue'),
    meta: { title: 'سياسة الخصوصية' },
  },
  {
    path: '/terms',
    name: 'Terms',
    component: () => import('@/views/Terms.vue'),
    meta: { title: 'الشروط والأحكام' },
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('@/views/Home.vue'),
    meta: { title: 'البحث' },
  },
  {
    path: '/search/label/:label',
    name: 'Label',
    component: () => import('@/views/Home.vue'),
    meta: { title: 'التصنيفات' },
  },
  {
    path: '/wishlist',
    name: 'Wishlist',
    component: () => import('@/views/Wishlist.vue'),
    meta: {
      title: 'المفضلة',
      requiresAuth: true,
    },
  },
  {
    path: '/notifications',
    name: 'Notifications',
    component: () => import('@/views/Notifications.vue'),
    meta: {
      title: 'الإشعارات',
      requiresAuth: true,
    },
  },
  // مسار بسيط جداً للاختبار
  {
    path: '/simple',
    name: 'Simple',
    component: {
      template:
        '<div style="padding:20px; background:green; color:white;"><h1>✅ الموقع يعمل</h1></div>',
    },
  },
];
