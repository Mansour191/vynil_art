<template>
  <div class="login-modal" :class="{ show: value }" @click.self="close">
    <div class="modal-content">
      <div class="modal-header">
        <h3>
          <i class="fas fa-user-circle"></i>
          {{ $t('loginTitle') }}
        </h3>
        <button class="close-modal" @click="close">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="modal-body">
        <!-- رسائل الخطأ -->
        <div v-if="error" class="error-message">
          <i class="fas fa-exclamation-circle"></i>
          {{ error }}
        </div>

        <!-- رسالة النجاح -->
        <div v-if="success" class="success-message">
          <i class="fas fa-check-circle"></i>
          {{ success }}
        </div>

        <!-- نموذج تسجيل الدخول التقليدي -->
        <form @submit.prevent="handleLogin" v-if="!loading">
          <div class="form-group">
            <label>
              <i class="fas fa-envelope"></i>
              {{ $t('email') }}
            </label>
            <input type="email" v-model="form.email" :placeholder="$t('email')" required />
          </div>

          <div class="form-group">
            <label>
              <i class="fas fa-lock"></i>
              {{ $t('password') }}
            </label>
            <input type="password" v-model="form.password" :placeholder="$t('password')" required />
          </div>

          <div class="form-options">
            <label class="remember-me">
              <input type="checkbox" v-model="remember" />
              <span>{{ $t('rememberMe') }}</span>
            </label>
            <a href="#" @click.prevent="forgotPassword">{{ $t('forgotPassword') }}</a>
          </div>

          <button type="submit" class="submit-btn" :disabled="loading">
            <i class="fas fa-sign-in-alt"></i>
            <span v-if="!loading">{{ $t('login') }}</span>
            <span v-else><i class="fas fa-spinner fa-spin"></i> {{ $t('loading') }}</span>
          </button>
        </form>

        <!-- خط فاصل -->
        <div class="divider">
          <span class="divider-text">{{ $t('orContinueWith') }}</span>
        </div>

        <!-- أزرار تسجيل الدخول الاجتماعي -->
        <div class="social-login">
          <button class="social-btn google" @click="loginWithGoogle" :disabled="loading">
            <i class="fab fa-google"></i>
            <span>{{ $t('continueWithGoogle') }}</span>
          </button>

          <button class="social-btn facebook" @click="loginWithFacebook" :disabled="loading">
            <i class="fab fa-facebook-f"></i>
            <span>{{ $t('continueWithFacebook') }}</span>
          </button>

          <button class="social-btn microsoft" @click="loginWithMicrosoft" :disabled="loading">
            <i class="fab fa-microsoft"></i>
            <span>{{ $t('continueWithMicrosoft') }}</span>
          </button>
        </div>

        <div class="modal-footer">
          <p>{{ $t('noAccount') }}</p>
          <a href="#" @click.prevent="$emit('switch-to-signup')">{{ $t('createAccount') }}</a>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { auth, googleProvider, facebookProvider, microsoftProvider } from '@/firebase';
import { signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';

export default {
  name: 'LoginModal',
  props: {
    value: Boolean,
  },
  data() {
    return {
      form: {
        email: '',
        password: '',
      },
      remember: false,
      loading: false,
      error: null,
      success: null,
    };
  },
  methods: {
    // تسجيل الدخول بالبريد الإلكتروني
    async handleLogin() {
      this.loading = true;
      this.error = null;

      try {
        const result = await signInWithEmailAndPassword(auth, this.form.email, this.form.password);

        // حفظ بيانات المستخدم
        const user = {
          email: result.user.email,
          name: result.user.displayName || this.form.email.split('@')[0],
          photoURL: result.user.photoURL,
          provider: 'email',
        };

        this.handleSuccessfulLogin(user);
      } catch (err) {
        this.handleLoginError(err);
      } finally {
        this.loading = false;
      }
    },

    // تسجيل الدخول بجوجل
    async loginWithGoogle() {
      this.loading = true;
      this.error = null;

      try {
        const result = await signInWithPopup(auth, googleProvider);

        const user = {
          email: result.user.email,
          name: result.user.displayName,
          photoURL: result.user.photoURL,
          provider: 'google',
        };

        this.handleSuccessfulLogin(user);
      } catch (err) {
        this.handleLoginError(err);
      } finally {
        this.loading = false;
      }
    },

    // تسجيل الدخول بفيسبوك
    async loginWithFacebook() {
      this.loading = true;
      this.error = null;

      try {
        const result = await signInWithPopup(auth, facebookProvider);

        const user = {
          email: result.user.email,
          name: result.user.displayName,
          photoURL: result.user.photoURL,
          provider: 'facebook',
        };

        this.handleSuccessfulLogin(user);
      } catch (err) {
        this.handleLoginError(err);
      } finally {
        this.loading = false;
      }
    },

    // تسجيل الدخول بمايكروسوفت
    async loginWithMicrosoft() {
      this.loading = true;
      this.error = null;

      try {
        const result = await signInWithPopup(auth, microsoftProvider);

        const user = {
          email: result.user.email,
          name: result.user.displayName,
          photoURL: result.user.photoURL,
          provider: 'microsoft',
        };

        this.handleSuccessfulLogin(user);
      } catch (err) {
        this.handleLoginError(err);
      } finally {
        this.loading = false;
      }
    },

    // معالجة تسجيل الدخول الناجح
    handleSuccessfulLogin(user) {
      // حفظ في Vuex
      this.$store.dispatch('auth/loginSuccess', user);

      // حفظ في localStorage إذا اختار "تذكرني"
      if (this.remember) {
        localStorage.setItem('currentUser', JSON.stringify(user));
      } else {
        sessionStorage.setItem('currentUser', JSON.stringify(user));
      }

      this.success = this.$t('loginSuccess');

      // إغلاق النافذة بعد ثانية
      setTimeout(() => {
        this.close();
      }, 1000);
    },

    // معالجة أخطاء تسجيل الدخول
    handleLoginError(err) {
      console.error('Login error:', err);

      switch (err.code) {
        case 'auth/user-not-found':
        case 'auth/wrong-password':
          this.error = this.$t('invalidEmailOrPassword');
          break;
        case 'auth/popup-closed-by-user':
          this.error = this.$t('loginPopupClosed');
          break;
        case 'auth/account-exists-with-different-credential':
          this.error = this.$t('accountExistsWithDifferentProvider');
          break;
        default:
          this.error = this.$t('loginError');
      }
    },

    close() {
      this.$emit('input', false);
      this.resetForm();
    },

    resetForm() {
      this.form = {
        email: '',
        password: '',
      };
      this.remember = false;
      this.error = null;
      this.success = null;
    },

    forgotPassword() {
      alert(this.$t('forgotPasswordMessage'));
    },
  },
};
</script>

<style scoped>
/* الأنماط الموجودة + أنماط جديدة */

.divider {
  position: relative;
  margin: 25px 0;
  text-align: center;
}

.divider::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--border-subtle);
  transform: translateY(-50%);
}

.divider-text {
  position: relative;
  background: var(--bg-card);
  padding: 0 15px;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.social-login {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}

.social-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.3s;
  font-size: 0.95rem;
}

.social-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

.social-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.social-btn.google:hover {
  background: #db4437;
  border-color: #db4437;
  color: white;
}

.social-btn.facebook:hover {
  background: #1877f2;
  border-color: #1877f2;
  color: white;
}

.social-btn.microsoft:hover {
  background: #00a4ef;
  border-color: #00a4ef;
  color: white;
}

.social-btn i {
  font-size: 1.2rem;
}

.success-message {
  background: rgba(76, 175, 80, 0.1);
  border: 1px solid #4caf50;
  color: #4caf50;
  padding: 12px 15px;
  border-radius: 8px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

@media (max-width: 480px) {
  .social-btn {
    font-size: 0.85rem;
  }
}

/* أنماط النافذة الأساسية */
.login-modal {
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.9);
  backdrop-filter: blur(8px);
  z-index: 2000;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.login-modal.show {
  display: flex;
  opacity: 1;
}

.modal-content {
  background: var(--bg-card);
  width: 90%;
  max-width: 450px;
  border-radius: 20px;
  border: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-soft), 0 0 30px rgba(212, 175, 55, 0.2);
  transform: scale(0.9);
  transition: transform 0.3s ease;
  max-height: 90vh;
  overflow-y: auto;
}

.login-modal.show .modal-content {
  transform: scale(1);
}

.modal-header {
  padding: 20px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, var(--bg-surface) 0%, var(--bg-card) 100%);
  border-radius: 20px 20px 0 0;
}

.modal-header h3 {
  color: var(--gold-primary);
  font-size: 1.3rem;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.close-modal {
  width: 35px;
  height: 35px;
  border-radius: 50%;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  color: var(--gold-primary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  font-size: 1rem;
}

.close-modal:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  transform: rotate(90deg);
  border-color: transparent;
}

.modal-body {
  padding: 30px 20px;
}

/* أنماط باقي العناصر */
.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.form-group label i {
  color: var(--gold-primary);
  width: 20px;
  font-size: 1rem;
}

.form-group input {
  width: 100%;
  padding: 12px 15px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  color: var(--text-primary);
  font-size: 0.95rem;
  transition: all 0.3s;
}

.form-group input:focus {
  border-color: var(--gold-primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.2);
}

.form-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  font-size: 0.9rem;
}

.remember-me {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-muted);
  cursor: pointer;
}

.remember-me input[type='checkbox'] {
  width: 16px;
  height: 16px;
  accent-color: var(--gold-primary);
}

.form-options a {
  color: var(--gold-primary);
  text-decoration: none;
  transition: color 0.3s;
}

.form-options a:hover {
  color: var(--gold-light);
  text-decoration: underline;
}

.submit-btn {
  width: 100%;
  padding: 14px;
  background: var(--gold-gradient);
  border: none;
  border-radius: 12px;
  color: var(--bg-deep);
  font-weight: 700;
  font-size: 1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.3s;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-3px);
  box-shadow: var(--shadow-gold);
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.error-message {
  background: rgba(255, 82, 82, 0.1);
  border: 1px solid #ff5252;
  color: #ff5252;
  padding: 10px;
  border-radius: 8px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.modal-footer {
  margin-top: 25px;
  padding-top: 20px;
  border-top: 1px solid var(--border-subtle);
  text-align: center;
}

.modal-footer p {
  color: var(--text-muted);
  margin-bottom: 10px;
}

.modal-footer a {
  color: var(--gold-primary);
  text-decoration: none;
  font-weight: 600;
  transition: all 0.3s;
  display: inline-block;
  padding: 8px 20px;
  background: rgba(212, 175, 55, 0.1);
  border-radius: 30px;
}

.modal-footer a:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  transform: translateY(-2px);
}

.fa-spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* تحسين أيقونات الهيدر */
.modal-header {
  padding: 20px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, var(--bg-surface) 0%, var(--bg-card) 100%);
  border-radius: 20px 20px 0 0;
  position: relative;
  overflow: hidden;
}

.modal-header::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(212, 175, 55, 0.1) 0%, transparent 70%);
  animation: rotate 10s linear infinite;
  pointer-events: none;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.modal-header h3 {
  color: var(--gold-primary);
  font-size: 1.4rem;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  position: relative;
  z-index: 1;
}

.modal-header h3 i {
  font-size: 1.8rem;
  background: var(--gold-gradient);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 0 10px rgba(212, 175, 55, 0.5));
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

.close-modal {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  color: var(--gold-primary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  font-size: 1.1rem;
  position: relative;
  z-index: 1;
  overflow: hidden;
}

.close-modal::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  background: var(--gold-gradient);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: all 0.5s;
  z-index: -1;
}

.close-modal:hover {
  color: var(--bg-deep);
  border-color: transparent;
  transform: rotate(90deg);
}

.close-modal:hover::before {
  width: 100%;
  height: 100%;
}

/* تحسين أيقونات حقول الإدخال */
.form-group {
  margin-bottom: 20px;
  position: relative;
}

.form-group label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  color: var(--text-secondary);
  font-size: 0.95rem;
  font-weight: 500;
}

.form-group label i {
  color: var(--gold-primary);
  width: 20px;
  font-size: 1.1rem;
  filter: drop-shadow(0 0 5px rgba(212, 175, 55, 0.3));
}

.form-group input {
  width: 100%;
  padding: 14px 15px 14px 45px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  color: var(--text-primary);
  font-size: 0.95rem;
  transition: all 0.3s;
  position: relative;
}

.form-group::before {
  font-family: 'Font Awesome 6 Free';
  font-weight: 900;
  position: absolute;
  left: 15px;
  bottom: 14px;
  color: var(--gold-primary);
  font-size: 1rem;
  opacity: 0.7;
  z-index: 1;
}

.form-group:has(input[type='email'])::before {
  content: '\f0e0';
}

.form-group:has(input[type='password'])::before {
  content: '\f023';
}

.form-group:has(input[type='text'])::before {
  content: '\f007';
}

.form-group input:focus {
  border-color: var(--gold-primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.2);
  padding-left: 45px;
}

/* تحسين أيقونة المفضلة */
.header-icon {
  position: relative;
  width: 45px;
  height: 45px;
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
  overflow: hidden;
}

.header-icon::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  background: var(--gold-gradient);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: all 0.5s;
  z-index: 0;
  opacity: 0.2;
}

.header-icon:hover::before {
  width: 100%;
  height: 100%;
  opacity: 0.3;
}

.header-icon i {
  font-size: 1.3rem;
  transition: all 0.3s;
  position: relative;
  z-index: 1;
}

.header-icon:hover i {
  transform: scale(1.2);
  color: var(--gold-light);
}

.header-icon i.has-items {
  color: #f44336;
  animation: heartbeat 1.5s ease-in-out infinite;
}

@keyframes heartbeat {
  0%,
  100% {
    transform: scale(1);
  }
  14% {
    transform: scale(1.3);
  }
  28% {
    transform: scale(1);
  }
  42% {
    transform: scale(1.3);
  }
  70% {
    transform: scale(1);
  }
}
</style>
