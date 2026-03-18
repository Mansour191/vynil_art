import Vue from 'vue';
import Vuetify from 'vuetify';
import 'vuetify/dist/vuetify.min.css';
import '@mdi/font/css/materialdesignicons.css';
import ar from 'vuetify/lib/locale/ar';
import en from 'vuetify/lib/locale/en';
import fr from 'vuetify/lib/locale/fr';

Vue.use(Vuetify);

// استرجاع الوضع المحفوظ
const savedTheme = localStorage.getItem('theme');

const vuetify = new Vuetify({
  theme: {
    // ✅ كانت 'themes' والصح 'theme'
    dark: savedTheme !== 'light', // الوضع الداكن افتراضياً
    themes: {
      light: {
        primary: '#D4AF37',
        secondary: '#B8860B',
        accent: '#FFD700',
        error: '#FF5252',
        info: '#2196F3',
        success: '#4CAF50',
        warning: '#FFC107',
        background: '#FFFFFF',
        surface: '#F5F5F5',
      },
      dark: {
        primary: '#D4AF37',
        secondary: '#B8860B',
        accent: '#FFD700',
        error: '#FF5252',
        info: '#2196F3',
        success: '#4CAF50',
        warning: '#FFC107',
        background: '#0F0F0F',
        surface: '#1A1A1A',
      },
    },
  },
  icons: {
    iconfont: 'mdi', // ✅ 'mdi' وليس 'md'
  },
  lang: {
    locales: { ar, en, fr },
    current: 'ar',
  },
  rtl: true,
});

export default vuetify;
