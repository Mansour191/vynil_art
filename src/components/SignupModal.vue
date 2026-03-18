<template>
  <div class="login-modal" :class="{ show: value }" @click.self="close">
    <div class="modal-content">
      <div class="modal-header">
        <h3>
          <i class="fas fa-user-plus"></i>
          {{ $t('signupTitle') }}
        </h3>
        <button class="close-modal" @click="close">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="modal-body">
        <!-- أزرار التسجيل السريع (جديدة) -->
        <div class="social-signup">
          <p class="social-label">{{ $t('signupQuicklyWith') }}</p>

          <div class="social-buttons">
            <button
              class="social-btn google"
              @click="signupWithGoogle"
              :disabled="loading"
              type="button"
            >
              <i class="fab fa-google"></i>
              <span>{{ $t('google') }}</span>
            </button>

            <button
              class="social-btn facebook"
              @click="signupWithFacebook"
              :disabled="loading"
              type="button"
            >
              <i class="fab fa-facebook-f"></i>
              <span>{{ $t('facebook') }}</span>
            </button>

            <button
              class="social-btn microsoft"
              @click="signupWithMicrosoft"
              :disabled="loading"
              type="button"
            >
              <i class="fab fa-microsoft"></i>
              <span>{{ $t('microsoft') }}</span>
            </button>
          </div>
        </div>

        <div class="divider">
          <span class="divider-text">{{ $t('orSignupWithEmail') }}</span>
        </div>

        <form @submit.prevent="handleSignup">
          <div v-if="error" class="error-message">
            <i class="fas fa-exclamation-circle"></i>
            {{ error }}
          </div>

          <!-- الاسم الكامل -->
          <div class="form-group">
            <label>
              <i class="fas fa-user"></i>
              {{ $t('fullName') }}
            </label>
            <input type="text" v-model="form.name" :placeholder="$t('fullName')" required />
          </div>

          <!-- البريد الإلكتروني -->
          <div class="form-group">
            <label>
              <i class="fas fa-envelope"></i>
              {{ $t('email') }}
            </label>
            <input type="email" v-model="form.email" :placeholder="$t('email')" required />
          </div>

          <!-- كلمة المرور -->
          <div class="form-group">
            <label>
              <i class="fas fa-lock"></i>
              {{ $t('password') }}
            </label>
            <input
              type="password"
              v-model="form.password"
              :placeholder="$t('password')"
              required
              @input="checkPasswordStrength"
            />
            <!-- مؤشر قوة كلمة المرور -->
            <div v-if="form.password" class="password-strength">
              <div class="strength-bars">
                <div
                  v-for="n in 4"
                  :key="n"
                  class="strength-bar"
                  :class="{
                    active: n <= passwordStrength.score,
                    weak: passwordStrength.score <= 1,
                    medium: passwordStrength.score === 2,
                    strong: passwordStrength.score >= 3,
                  }"
                ></div>
              </div>
              <span class="strength-text">{{ passwordStrength.text }}</span>
            </div>
          </div>

          <!-- تأكيد كلمة المرور -->
          <div class="form-group">
            <label>
              <i class="fas fa-lock"></i>
              {{ $t('confirmPassword') }}
            </label>
            <input
              type="password"
              v-model="form.confirmPassword"
              :placeholder="$t('confirmPassword')"
              required
            />
            <div
              v-if="form.password && form.confirmPassword && form.password !== form.confirmPassword"
              class="error-text"
            >
              {{ $t('passwordMatch') }}
            </div>
          </div>

          <!-- الموافقة على الشروط -->
          <div class="form-options">
            <label class="terms">
              <input type="checkbox" v-model="form.acceptTerms" required />
              <span>{{ $t('agreeToTerms') }}</span>
            </label>
            <a href="/terms" target="_blank">{{ $t('terms') }}</a>
          </div>

          <button type="submit" class="submit-btn" :disabled="loading || !isFormValid">
            <i class="fas fa-user-plus"></i>
            <span v-if="!loading">{{ $t('signupTitle') }}</span>
            <span v-else><i class="fas fa-spinner fa-spin"></i> {{ $t('loading') }}</span>
          </button>
        </form>

        <div class="modal-footer">
          <p>{{ $t('haveAccount') }}</p>
          <a href="#" @click.prevent="switchToLogin">{{ $t('login') }}</a>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import zxcvbn from 'zxcvbn';

export default {
  name: 'SignupModal',
  props: {
    value: Boolean,
  },
  data() {
    return {
      form: {
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        acceptTerms: false,
      },
      passwordStrength: {
        score: 0,
        text: '',
      },
      loading: false,
      error: null,
    };
  },
  computed: {
    isFormValid() {
      return (
        this.form.name &&
        this.form.email &&
        this.form.password &&
        this.form.confirmPassword &&
        this.form.password === this.form.confirmPassword &&
        this.form.acceptTerms &&
        this.form.password.length >= 8
      );
    },
  },
  methods: {
    checkPasswordStrength() {
      if (this.form.password) {
        const result = zxcvbn(this.form.password);
        this.passwordStrength.score = result.score;

        const strengthTexts = {
          0: this.$t('weak'),
          1: this.$t('weak'),
          2: this.$t('medium'),
          3: this.$t('strong'),
          4: this.$t('veryStrong'),
        };
        this.passwordStrength.text = strengthTexts[result.score];
      } else {
        this.passwordStrength.score = 0;
        this.passwordStrength.text = '';
      }
    },

    // تسجيل الدخول بجوجل
    signupWithGoogle() {
      this.$emit('social-signup', 'google');
      // هنا سيتم معالجة تسجيل الدخول بجوجل
      console.log('Signup with Google');
      alert('سيتم تفعيل تسجيل الدخول بجوجل قريباً');
    },

    // تسجيل الدخول بفيسبوك
    signupWithFacebook() {
      this.$emit('social-signup', 'facebook');
      console.log('Signup with Facebook');
      alert('سيتم تفعيل تسجيل الدخول بفيسبوك قريباً');
    },

    // تسجيل الدخول بمايكروسوفت
    signupWithMicrosoft() {
      this.$emit('social-signup', 'microsoft');
      console.log('Signup with Microsoft');
      alert('سيتم تفعيل تسجيل الدخول بمايكروسوفت قريباً');
    },

    async handleSignup() {
      if (!this.isFormValid) return;

      this.loading = true;
      this.error = null;

      try {
        // محاكاة طلب API
        await new Promise((resolve) => setTimeout(resolve, 1500));

        // هنا يمكنك إضافة منطق التسجيل الحقيقي
        console.log('Signup data:', this.form);

        // إظهار رسالة نجاح
        alert(this.$t('signupSuccess'));
        this.close();
        this.$emit('switch-to-login');
      } catch (err) {
        this.error = err.message || this.$t('signupError');
      } finally {
        this.loading = false;
      }
    },

    close() {
      this.$emit('input', false);
      this.resetForm();
    },

    switchToLogin() {
      this.close();
      this.$emit('switch-to-login');
    },

    resetForm() {
      this.form = {
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        acceptTerms: false,
      };
      this.passwordStrength = { score: 0, text: '' };
      this.error = null;
    },
  },
};
</script>

<style scoped>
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

/* ===== أنماط التسجيل الاجتماعي ===== */
.social-signup {
  margin-bottom: 20px;
}

.social-label {
  text-align: center;
  color: var(--text-muted);
  font-size: 0.9rem;
  margin-bottom: 15px;
}

.social-buttons {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}

.social-btn {
  flex: 1;
  min-width: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 10px;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.3s;
  font-size: 0.9rem;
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
  font-size: 1.1rem;
}

/* ===== الخط الفاصل ===== */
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

/* ===== باقي الأنماط ===== */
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

.password-strength {
  margin-top: 8px;
}

.strength-bars {
  display: flex;
  gap: 5px;
  margin-bottom: 5px;
}

.strength-bar {
  height: 4px;
  flex: 1;
  background: var(--border-subtle);
  border-radius: 2px;
  transition: all 0.3s;
}

.strength-bar.active.weak {
  background: #ff5252;
}

.strength-bar.active.medium {
  background: #ffc107;
}

.strength-bar.active.strong {
  background: #4caf50;
}

.strength-text {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.error-text {
  color: #ff5252;
  font-size: 0.8rem;
  margin-top: 5px;
}

.form-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  font-size: 0.9rem;
  flex-wrap: wrap;
  gap: 10px;
}

.terms {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-muted);
  cursor: pointer;
}

.terms input[type='checkbox'] {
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

@media (max-width: 480px) {
  .social-buttons {
    flex-direction: column;
  }

  .social-btn {
    width: 100%;
  }
}
</style>
