<template>
  <header class="header-wrap">
    <div class="container header-inner">
      <!-- Logo -->
      <div class="site-title">
        <router-link to="/">{{ $t('siteTitle') }}</router-link>
      </div>

      <!-- Desktop Navigation -->
      <ul class="desktop-nav">
        <li>
          <router-link to="/"><i class="fas fa-home"></i> {{ $t('home') }}</router-link>
        </li>
        <li class="has-dropdown">
          <a href="#"
            ><i class="fas fa-th-large"></i> {{ $t('products') }} <i class="fas fa-chevron-down"></i
          ></a>
          <ul class="dropdown-menu">
            <li>
              <router-link to="/furniture"
                ><i class="fas fa-couch"></i> {{ $t('furniture') }}</router-link
              >
            </li>
            <li>
              <router-link to="/doors"
                ><i class="fas fa-door-open"></i> {{ $t('doors') }}</router-link
              >
            </li>
            <li>
              <router-link to="/walls"
                ><i class="fas fa-paint-roller"></i> {{ $t('walls') }}</router-link
              >
            </li>
            <li>
              <router-link to="/ceilings"
                ><i class="fas fa-arrow-up"></i> {{ $t('ceilings') }}</router-link
              >
            </li>
            <li>
              <router-link to="/tiles"
                ><i class="fas fa-border-all"></i> {{ $t('tiles') }}</router-link
              >
            </li>
            <li>
              <router-link to="/kitchens"
                ><i class="fas fa-utensils"></i> {{ $t('kitchens') }}</router-link
              >
            </li>
            <li>
              <router-link to="/cars"><i class="fas fa-car"></i> {{ $t('cars') }}</router-link>
            </li>
          </ul>
        </li>
        <li>
          <router-link to="/gallery"><i class="fas fa-images"></i> {{ $t('gallery') }}</router-link>
        </li>
        <li>
          <router-link to="/about"><i class="fas fa-users"></i> {{ $t('about') }}</router-link>
        </li>
        <li>
          <router-link to="/contact"
            ><i class="fas fa-phone-alt"></i> {{ $t('contact') }}</router-link
          >
        </li>
      </ul>

      <!-- Header Actions -->
      <div class="header-actions">
        <!-- أيقونة المفضلة -->
        <router-link to="/wishlist" class="header-icon" :title="$t('wishlist')">
          <i class="fas fa-heart" :class="{ 'has-items': wishlistCount > 0 }"></i>
          <span v-if="wishlistCount > 0" class="icon-badge">{{ wishlistCount }}</span>
        </router-link>

        <!-- أيقونة الإشعارات -->
        <NotificationsDropdown />

        <!-- Theme Switcher -->
        <button class="theme-btn" @click="toggleTheme" :title="$t('toggleTheme')">
          <i :class="isDarkMode ? 'fas fa-sun' : 'fas fa-moon'"></i>
        </button>

        <!-- Language Switcher -->
        <div class="language-switcher">
          <button class="lang-btn" @click="toggleLanguageMenu">
            <i class="fas fa-globe"></i>
            <span class="lang-text">{{
              currentLang === 'ar' ? 'AR' : currentLang === 'en' ? 'EN' : 'FR'
            }}</span>
          </button>
          <div class="lang-dropdown" :class="{ show: showLanguageMenu }">
            <div
              v-for="lang in languages"
              :key="lang.code"
              class="lang-option"
              :class="{ active: currentLang === lang.code }"
              @click="changeLanguage(lang.code)"
            >
              <i class="fas fa-language"></i>
              <span>{{ lang.name }}</span>
            </div>
          </div>
        </div>

        <!-- Login Button -->
        <button
          class="login-icon"
          @click="handleLoginClick"
          :class="{ 'logged-in': isAuthenticated }"
        >
          <i :class="isAuthenticated ? 'fas fa-check-circle' : 'fas fa-user-circle'"></i>
          <span class="login-text">{{ isAuthenticated ? userDisplayName : $t('login') }}</span>
        </button>

        <!-- Mobile Menu Toggle -->
        <button class="menu-toggle" @click="$emit('toggle-mobile-menu')">
          <i class="fas fa-bars"></i>
        </button>
      </div>
    </div>
  </header>
</template>

<script>
import { mapGetters, mapActions } from 'vuex';
import NotificationsDropdown from './NotificationsDropdown.vue'; // استيراد المكون

export default {
  name: 'Header',
  components: {
    NotificationsDropdown, // تسجيل المكون
  },
  props: {
    isDarkMode: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      showLanguageMenu: false,
      languages: [
        { code: 'ar', name: 'العربية' },
        { code: 'en', name: 'English' },
        { code: 'fr', name: 'Français' },
      ],
    };
  },
  computed: {
    ...mapGetters('auth', ['isAuthenticated', 'currentUser']),
    ...mapGetters('user', ['wishlistCount']), // إضافة عداد المفضلة
    currentLang() {
      return this.$i18n.locale;
    },
    userDisplayName() {
      return this.currentUser?.name?.split(' ')[0] || '';
    },
  },
  methods: {
    ...mapActions('auth', ['logout']),

    toggleLanguageMenu() {
      this.showLanguageMenu = !this.showLanguageMenu;
    },

    openLoginModal() {
      console.log('📢 App: تم استقبال حدث فتح نافذة تسجيل الدخول');
      console.log('قيمة showLoginModal قبل:', this.showLoginModal);
      this.showLoginModal = true;
      console.log('قيمة showLoginModal بعد:', this.showLoginModal);
    },

    handleLoginClick() {
      console.log('✅ Header: تم النقر على زر تسجيل الدخول');
      this.$emit('open-login'); // إرسال الحدث إلى App.vue
    },

    changeLanguage(lang) {
      this.$i18n.locale = lang;
      localStorage.setItem('language', lang);
      document.documentElement.lang = lang;
      document.body.dir = lang === 'ar' ? 'rtl' : 'ltr';
      this.showLanguageMenu = false;
      this.$emit('change-language', lang);
    },

    toggleTheme() {
      this.$emit('toggle-theme');
    },
  },
  mounted() {
    // Close language menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.language-switcher')) {
        this.showLanguageMenu = false;
      }
    });
  },
};
</script>

<style scoped>
.header-wrap {
  background: rgba(15, 15, 15, 0.98);
  backdrop-filter: blur(10px);
  position: sticky;
  top: 0;
  z-index: 50;
  border-bottom: 1px solid var(--border-subtle);
  width: 100%;
}

body.light-mode .header-wrap {
  background: rgba(255, 255, 255, 0.98);
  border-bottom: 1px solid var(--border-subtle);
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--header-height, 80px);
  padding: 0 20px;
  max-width: 1200px;
  margin: 0 auto;
}

/* Logo */
.site-title {
  font-size: 1.5rem;
  font-weight: 800;
  background: var(--gold-gradient);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 0.5px;
  white-space: nowrap;
}

.site-title a {
  color: transparent;
}

/* Desktop Navigation */
.desktop-nav {
  display: none;
  list-style: none;
  margin: 0;
  padding: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* الأيقونات الموحدة */
.header-icon {
  position: relative;
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 50%;
  color: var(--gold-primary);
  transition: all 0.3s;
  text-decoration: none;
  cursor: pointer;
}

.header-icon:hover {
  border-color: var(--gold-primary);
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

.header-icon i {
  font-size: 1.2rem;
  transition: all 0.3s;
}

.header-icon:hover i {
  transform: scale(1.1);
}

/* لون القلب عند وجود عناصر */
.header-icon i.has-items {
  color: #f44336;
}

/* البadge الموحد */
.icon-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  background: #f44336;
  color: white;
  border-radius: 9px;
  font-size: 0.65rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--bg-surface);
  animation: popIn 0.3s;
}

[dir='ltr'] .icon-badge {
  right: auto;
  left: -5px;
}

@keyframes popIn {
  0% {
    transform: scale(0);
  }
  80% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}

/* Theme Button */
.theme-btn {
  width: 42px;
  height: 42px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 50%;
  color: var(--gold-primary);
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
}

.theme-btn:hover {
  border-color: var(--gold-primary);
  background: rgba(212, 175, 55, 0.1);
  transform: translateY(-2px);
}

/* Login Icon */
.login-icon {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 15px;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.15) 0%, rgba(212, 175, 55, 0.05) 100%);
  border: 1px solid var(--border-subtle);
  border-radius: 30px;
  color: var(--gold-primary);
  cursor: pointer;
  transition: all 0.3s;
  font-size: 0.95rem;
  font-weight: 500;
  backdrop-filter: blur(5px);
  white-space: nowrap;
}

.login-icon:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-color: transparent;
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

.login-icon.logged-in {
  background: var(--gold-gradient);
  color: var(--bg-deep);
}

/* Language Switcher */
.language-switcher {
  position: relative;
}

.lang-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 30px;
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.3s;
  font-size: 0.9rem;
}

.lang-btn:hover {
  border-color: var(--gold-primary);
  background: rgba(212, 175, 55, 0.1);
}

.lang-btn i {
  color: var(--gold-primary);
}

.lang-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  min-width: 150px;
  background: var(--bg-dark);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  margin-top: 5px;
  opacity: 0;
  visibility: hidden;
  transform: translateY(10px);
  transition: all 0.3s;
  z-index: 100;
  box-shadow: var(--shadow-soft);
  overflow: hidden;
}

.lang-dropdown.show {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.lang-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 15px;
  cursor: pointer;
  border-bottom: 1px solid var(--border-subtle);
  transition: all 0.3s;
  color: var(--text-secondary);
}

.lang-option:last-child {
  border-bottom: none;
}

.lang-option:hover {
  background: rgba(212, 175, 55, 0.1);
}

.lang-option.active {
  background: var(--gold-primary);
  color: var(--bg-deep);
}

.lang-option i {
  color: var(--gold-primary);
}

.lang-option.active i {
  color: var(--bg-deep);
}

/* Menu Toggle */
.menu-toggle {
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid var(--border-subtle);
  color: var(--gold-primary);
  font-size: 1.2rem;
  cursor: pointer;
  border-radius: 50%;
  transition: all 0.3s;
  flex-shrink: 0;
}

.menu-toggle:hover {
  background: var(--gold-primary);
  color: var(--bg-deep);
  border-color: var(--gold-primary);
}

/* Media Queries */
@media (min-width: 768px) {
  .menu-toggle {
    display: none;
  }

  .desktop-nav {
    display: flex;
    gap: 20px;
  }

  .desktop-nav li {
    position: relative;
  }

  .desktop-nav li a {
    color: var(--text-secondary);
    text-decoration: none;
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 8px 15px;
    border-radius: 30px;
    transition: all 0.3s;
    font-weight: 500;
    font-size: 0.95rem;
  }

  .desktop-nav li a i {
    color: var(--gold-primary);
    font-size: 0.9rem;
  }

  .desktop-nav li a:hover {
    background: rgba(212, 175, 55, 0.1);
    color: var(--text-primary);
  }

  .dropdown-menu {
    position: absolute;
    top: 100%;
    right: 0;
    min-width: 220px;
    background: var(--bg-dark);
    border: 1px solid var(--border-subtle);
    border-radius: 10px;
    padding: 8px 0;
    opacity: 0;
    visibility: hidden;
    transform: translateY(10px);
    transition: all 0.3s;
    z-index: 100;
    box-shadow: var(--shadow-soft);
    list-style: none;
  }

  .desktop-nav li:hover .dropdown-menu {
    opacity: 1;
    visibility: visible;
    transform: translateY(0);
  }

  .dropdown-menu li {
    list-style: none;
  }

  .dropdown-menu li a {
    padding: 10px 20px;
    border-radius: 0;
    white-space: nowrap;
  }

  .dropdown-menu li a:hover {
    background: rgba(212, 175, 55, 0.15);
    padding-right: 25px;
  }

  [dir='ltr'] .dropdown-menu li a:hover {
    padding-right: 20px;
    padding-left: 25px;
  }
}

@media (min-width: 1024px) {
  .desktop-nav {
    gap: 30px;
  }

  .desktop-nav li a {
    font-size: 1rem;
    padding: 8px 18px;
  }
}

@media (max-width: 768px) {
  .header-actions {
    gap: 5px;
  }

  .header-icon,
  .theme-btn,
  .menu-toggle {
    width: 38px;
    height: 38px;
  }

  .lang-btn {
    padding: 6px 8px;
  }
}

@media (max-width: 480px) {
  .login-text {
    display: none;
  }

  .login-icon {
    padding: 8px 12px;
  }

  .login-icon i {
    font-size: 1.3rem;
    margin: 0;
  }

  .lang-text {
    display: none;
  }

  .lang-btn {
    width: 42px;
    padding: 0;
    justify-content: center;
  }
}

/* تطوير القائمة المنسدلة */
.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  min-width: 260px;
  background: var(--bg-dark);
  border: 1px solid var(--border-subtle);
  border-radius: 15px;
  padding: 12px 8px;
  opacity: 0;
  visibility: hidden;
  transform: translateY(20px) scale(0.95);
  transition: all 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
  z-index: 100;
  box-shadow: var(--shadow-soft), 0 10px 30px rgba(212, 175, 55, 0.1);
  list-style: none;
  backdrop-filter: blur(10px);
  border-top: 2px solid var(--gold-primary);
}

.desktop-nav li:hover .dropdown-menu {
  opacity: 1;
  visibility: visible;
  transform: translateY(10px) scale(1);
}

.dropdown-menu::before {
  content: '';
  position: absolute;
  top: -8px;
  right: 30px;
  width: 0;
  height: 0;
  border-left: 8px solid transparent;
  border-right: 8px solid transparent;
  border-bottom: 8px solid var(--gold-primary);
  filter: drop-shadow(0 -2px 5px rgba(212, 175, 55, 0.3));
}

.dropdown-menu li {
  list-style: none;
  margin: 4px 0;
  opacity: 0;
  transform: translateX(20px);
  transition: all 0.3s ease;
  transition-delay: calc(0.05s * var(--i, 0));
}

.desktop-nav li:hover .dropdown-menu li {
  opacity: 1;
  transform: translateX(0);
}

/* تأخير ظهور كل عنصر */
.dropdown-menu li:nth-child(1) {
  --i: 1;
}
.dropdown-menu li:nth-child(2) {
  --i: 2;
}
.dropdown-menu li:nth-child(3) {
  --i: 3;
}
.dropdown-menu li:nth-child(4) {
  --i: 4;
}
.dropdown-menu li:nth-child(5) {
  --i: 5;
}
.dropdown-menu li:nth-child(6) {
  --i: 6;
}
.dropdown-menu li:nth-child(7) {
  --i: 7;
}

.dropdown-menu li a {
  padding: 12px 20px;
  border-radius: 10px;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 12px;
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
}

.dropdown-menu li a::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  width: 0;
  background: var(--gold-gradient);
  opacity: 0.2;
  transition: width 0.3s ease;
  z-index: 0;
}

.dropdown-menu li a:hover::before {
  width: 100%;
}

.dropdown-menu li a i {
  color: var(--gold-primary);
  font-size: 1.1rem;
  transition: all 0.3s;
  position: relative;
  z-index: 1;
}

.dropdown-menu li a span {
  position: relative;
  z-index: 1;
}

.dropdown-menu li a:hover i {
  transform: scale(1.2) rotate(5deg);
  color: var(--gold-light);
}

.dropdown-menu li a:hover {
  padding-right: 25px;
  color: var(--text-primary);
}

[dir='ltr'] .dropdown-menu li a:hover {
  padding-right: 20px;
  padding-left: 25px;
}

/* تحسين أيقونة السهم */
.has-dropdown > a i.fa-chevron-down {
  font-size: 0.8rem;
  margin-left: 5px;
  transition: transform 0.3s ease;
}

.desktop-nav li:hover .has-dropdown > a i.fa-chevron-down {
  transform: rotate(180deg);
}

/* تحسين الشريط المنزلق في الموبايل */
.mobile-dropdown {
  list-style: none;
  padding-right: 30px;
  margin: 5px 0 10px;
  display: none;
  animation: slideDown 0.3s ease;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.mobile-dropdown.show {
  display: block;
}

.mobile-dropdown li a {
  padding: 12px 15px;
  font-size: 0.95rem;
  background: var(--bg-deep);
  border-radius: 10px;
  margin-bottom: 5px;
  border-left: 2px solid transparent;
  transition: all 0.3s;
}

.mobile-dropdown li a:hover {
  border-left-color: var(--gold-primary);
  background: rgba(212, 175, 55, 0.1);
  transform: translateX(5px);
}

[dir='ltr'] .mobile-dropdown li a:hover {
  border-left-color: var(--gold-primary);
  border-right-color: transparent;
  transform: translateX(-5px);
}
</style>
