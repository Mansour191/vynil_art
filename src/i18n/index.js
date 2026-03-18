// src/i18n/index.js
import Vue from 'vue';
import VueI18n from 'vue-i18n';

Vue.use(VueI18n);

const messages = {
  ar: {
    // الترجمات العربية
    home: 'الرئيسية',
    gallery: 'المعرض',
    about: 'من نحن',
    contact: 'اتصل بنا',
    privacy: 'سياسة الخصوصية',
    terms: 'اتفاقية الاستخدام',
    furniture: 'الأثاث',
    doors: 'الأبواب',
    walls: 'الجدران',
    ceilings: 'الأسقف',
    tiles: 'البلاط',
    kitchens: 'المطابخ',
    cars: 'السيارات',
  },
  en: {
    // الترجمات الإنجليزية
    home: 'Home',
    gallery: 'Gallery',
    about: 'About',
    contact: 'Contact',
    privacy: 'Privacy',
    terms: 'Terms',
    furniture: 'Furniture',
    doors: 'Doors',
    walls: 'Walls',
    ceilings: 'Ceilings',
    tiles: 'Tiles',
    kitchens: 'Kitchens',
    cars: 'Cars',
  },
  fr: {
    // الترجمات الفرنسية
    home: 'Accueil',
    gallery: 'Galerie',
    about: 'À Propos',
    contact: 'Contact',
    privacy: 'Confidentialité',
    terms: 'Conditions',
    furniture: 'Meubles',
    doors: 'Portes',
    walls: 'Murs',
    ceilings: 'Plafonds',
    tiles: 'Carrelage',
    kitchens: 'Cuisines',
    cars: 'Voitures',
  },
};

export default new VueI18n({
  locale: localStorage.getItem('language') || 'ar',
  fallbackLocale: 'ar',
  messages,
});
