// router/guards/auth.js
export default function (router) {
  router.beforeEach((to, from, next) => {
    //     // تعيين عنوان الصفحة
    document.title = `${to.meta.title || 'فينيل آرت'} - Vinyl Art`;

    //     const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    //     const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);
    //     const isAdmin = to.matched.some((record) => record.meta.isAdmin);
    //     const isGuest = to.matched.some((record) => record.meta.guest);

    //     // إذا كان المسار يتطلب صلاحيات مدير والمستخدم ليس مديراً
    //     if (isAdmin && (!currentUser || currentUser.role !== 'admin')) {
    //       next({ name: 'Home' });
    //       return;
    //     }

    //     // إذا كان المسار يتطلب تسجيل دخول والمستخدم غير مسجل
    //     if (requiresAuth && !currentUser) {
    //       next({ name: 'Login', query: { redirect: to.fullPath } });
    //       return;
    //     }

    //     // إذا كان المسار للزوار فقط والمستخدم مسجل
    //     if (isGuest && currentUser) {
    //       next({ name: 'Home' });
    //       return;
    //     }

    //     // متابعة التنقل
    next();
  });
}
