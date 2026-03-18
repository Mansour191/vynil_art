<template>
  <div>
    <!-- Hero Slider -->
    <HeroSlider />

    <div class="container">
      <!-- Posts Section -->
      <div class="section-header">
        <h2 class="section-title">{{ $t('latestArticles') }}</h2>
        <router-link to="/blog" class="view-all">
          {{ $t('viewAll') }}
          <i :class="`fas fa-arrow-${directionIcon}`"></i>
        </router-link>
      </div>

      <div class="vinyl-products-grid">
        <article v-for="post in displayedPosts" :key="post.id" class="vinyl-product-card">
          <div class="product-image">
            <router-link :to="`/post/${post.id}`">
              <img :src="post.image" :alt="$t(post.titleKey)" />
            </router-link>
            <span class="product-badge">{{ $t('new') }}</span>
          </div>

          <div class="product-info">
            <span class="product-category">
              <i class="fas fa-tag"></i>
              {{ translateCategory(post.category) }}
            </span>

            <h3 class="product-title">
              <router-link :to="`/post/${post.id}`">{{ $t(post.titleKey) }}</router-link>
            </h3>

            <div class="post-meta">
              <span class="post-date">
                <i class="far fa-calendar-alt"></i>
                {{ $t(post.dateKey) }}
              </span>
              <span class="post-author">
                <i class="far fa-user"></i>
                {{ $t('by') }} {{ $t(post.authorKey) }}
              </span>
            </div>

            <p class="product-excerpt">{{ $t(post.excerptKey) }}</p>

            <div class="product-actions">
              <router-link class="btn-view" :to="`/post/${post.id}`">
                <i class="fas fa-eye"></i>
                <span>{{ $t('readMore') }}</span>
              </router-link>
            </div>
          </div>
        </article>
      </div>

      <!-- Load More Button -->
      <div v-if="hasMorePosts" class="load-more-container">
        <button class="load-more-btn" @click="loadMorePosts">
          <i class="fas fa-plus-circle"></i>
          {{ $t('loadMorePosts') }}
        </button>
      </div>

      <!-- Pagination -->
      <div v-if="hasPagination" class="blog-pager">
        <button
          v-if="currentPage > 1"
          class="blog-pager-btn prev"
          @click="changePage(currentPage - 1)"
        >
          <i class="fas fa-chevron-right"></i>
          {{ $t('previous') }}
        </button>

        <span class="page-info">
          {{ $t('page') }} {{ currentPage }} {{ $t('of') }} {{ totalPages }}
        </span>

        <button
          v-if="currentPage < totalPages"
          class="blog-pager-btn next"
          @click="changePage(currentPage + 1)"
        >
          {{ $t('next') }}
          <i class="fas fa-chevron-left"></i>
        </button>
      </div>

      <!-- Contact & Map Section -->
      <div class="contact-map-section">
        <div class="section-header">
          <h2 class="section-title">{{ $t('sendMessage') }}</h2>
        </div>

        <div class="contact-map-grid">
          <!-- Contact Form Column -->
          <div class="contact-form-column">
            <div class="contact-form-card">
              <form @submit.prevent="submitContactForm" class="contact-form">
                <div class="form-row">
                  <div class="form-group">
                    <label for="name">
                      <i class="fas fa-user"></i>
                      {{ $t('fullName') }}
                    </label>
                    <input
                      type="text"
                      id="name"
                      v-model="contactForm.name"
                      :placeholder="$t('fullName')"
                      required
                    />
                  </div>

                  <div class="form-group">
                    <label for="email">
                      <i class="fas fa-envelope"></i>
                      {{ $t('email') }}
                    </label>
                    <input
                      type="email"
                      id="email"
                      v-model="contactForm.email"
                      :placeholder="$t('email')"
                      required
                    />
                  </div>
                </div>

                <div class="form-group">
                  <label for="phone">
                    <i class="fas fa-phone"></i>
                    {{ $t('phone') }}
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    v-model="contactForm.phone"
                    :placeholder="$t('phone')"
                    required
                  />
                </div>

                <div class="form-group">
                  <label for="message">
                    <i class="fas fa-comment"></i>
                    {{ $t('message') }}
                  </label>
                  <textarea
                    id="message"
                    v-model="contactForm.message"
                    rows="5"
                    :placeholder="$t('messagePlaceholder')"
                    required
                  ></textarea>
                </div>

                <button type="submit" class="submit-btn" :disabled="sending">
                  <i class="fas fa-paper-plane"></i>
                  <span v-if="!sending">{{ $t('sendMessage') }}</span>
                  <span v-else>{{ $t('sending') }}</span>
                </button>

                <div v-if="formStatus" :class="['form-status', formStatus.type]">
                  <i :class="formStatus.icon"></i>
                  <span>{{ formStatus.message }}</span>
                </div>
              </form>
            </div>
          </div>

          <!-- Map Column -->
          <div class="map-column">
            <div class="map-card">
              <h3 class="map-title">
                <i class="fas fa-map-marker-alt"></i>
                {{ $t('visitUs') }}
              </h3>
              <div class="map-container">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d13374.981897722519!2d5.172593343991056!3d36.33623060243317!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12f32e2e76af0f63%3A0x123a8ef4c7f02763!2zQcOvbiBSb3Vh!5e1!3m2!1sen!2sdz!4v1773563421474!5m2!1sen!2sdz"
                  allowfullscreen
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                >
                </iframe>
              </div>

              <div class="contact-info-below">
                <div class="info-item">
                  <i class="fas fa-phone-alt"></i>
                  <div>
                    <h4>{{ $t('phone') }}</h4>
                    <a href="tel:0663140341">0663140341</a>
                  </div>
                </div>
                <div class="info-item">
                  <i class="fas fa-envelope"></i>
                  <div>
                    <h4>{{ $t('email') }}</h4>
                    <a href="mailto:remadnamansour7@gmail.com">remadnamansour7@gmail.com</a>
                  </div>
                </div>
                <div class="info-item">
                  <i class="fab fa-whatsapp"></i>
                  <div>
                    <h4>{{ $t('whatsapp') }}</h4>
                    <a href="https://wa.me/213663140341" target="_blank">0663140341</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import HeroSlider from '@/components/HeroSlider.vue';

export default {
  name: 'HomeView',
  components: {
    HeroSlider,
  },
  data() {
    return {
      currentPage: 1,
      postsPerPage: 8,
      contactForm: {
        name: '',
        email: '',
        phone: '',
        message: '',
      },
      sending: false,
      formStatus: null,
      posts: [
        {
          id: 1,
          titleKey: 'post1Title',
          excerptKey: 'post1Excerpt',
          dateKey: 'post1Date',
          authorKey: 'post1Author',
          image: 'https://i.postimg.cc/0QKmBBJ9/kitchen2.png',
          category: 'دليل المبتدئين',
        },
        {
          id: 2,
          titleKey: 'post2Title',
          excerptKey: 'post2Excerpt',
          dateKey: 'post2Date',
          authorKey: 'post2Author',
          image: 'https://i.postimg.cc/7L0DfPgY/Entrance1.png',
          category: 'أفكار ديكور',
        },
        {
          id: 3,
          titleKey: 'post3Title',
          excerptKey: 'post3Excerpt',
          dateKey: 'post3Date',
          authorKey: 'post3Author',
          image: 'https://i.postimg.cc/htCcH3cZ/table1.png',
          category: 'نصائح ودليل',
        },
        {
          id: 4,
          titleKey: 'post4Title',
          excerptKey: 'post4Excerpt',
          dateKey: 'post4Date',
          authorKey: 'post4Author',
          image: 'https://i.postimg.cc/Qx9tkDDn/wardrobe.png',
          category: 'مشاريع ناجحة',
        },
        {
          id: 5,
          titleKey: 'post5Title',
          excerptKey: 'post5Excerpt',
          dateKey: 'post5Date',
          authorKey: 'post5Author',
          image: 'https://i.postimg.cc/7L0DfPgY/Entrance1.png',
          category: 'ديكور',
        },
        {
          id: 6,
          titleKey: 'post6Title',
          excerptKey: 'post6Excerpt',
          dateKey: 'post6Date',
          authorKey: 'post6Author',
          image: 'https://i.postimg.cc/htCcH3cZ/table1.png',
          category: 'نصائح',
        },
        {
          id: 7,
          titleKey: 'post7Title',
          excerptKey: 'post7Excerpt',
          dateKey: 'post7Date',
          authorKey: 'post7Author',
          image: 'https://i.postimg.cc/0QKmBBJ9/kitchen2.png',
          category: 'مطابخ',
        },
        {
          id: 8,
          titleKey: 'post8Title',
          excerptKey: 'post8Excerpt',
          dateKey: 'post8Date',
          authorKey: 'post8Author',
          image: 'https://i.postimg.cc/wjXjw0mj/slider-decore2.png',
          category: 'سيارات',
        },
      ],
    };
  },
  computed: {
    directionIcon() {
      return this.$i18n.locale === 'ar' ? 'left' : 'right';
    },
    displayedPosts() {
      const start = (this.currentPage - 1) * this.postsPerPage;
      const end = start + this.postsPerPage;
      return this.posts.slice(start, end);
    },
    totalPages() {
      return Math.ceil(this.posts.length / this.postsPerPage);
    },
    hasMorePosts() {
      return this.currentPage * this.postsPerPage < this.posts.length;
    },
    hasPagination() {
      return this.totalPages > 1;
    },
  },
  methods: {
    loadMorePosts() {
      if (this.hasMorePosts) {
        this.currentPage++;
      }
    },
    changePage(page) {
      this.currentPage = page;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    translateCategory(categoryText) {
      const categoryMap = {
        'دليل المبتدئين': 'beginnerGuide',
        'أفكار ديكور': 'decorIdeas',
        'نصائح ودليل': 'tipsGuide',
        'مشاريع ناجحة': 'successProjects',
        ديكور: 'decor',
        نصائح: 'tips',
        مطابخ: 'kitchens',
        سيارات: 'cars',
      };
      const key = categoryMap[categoryText];
      return key ? this.$t(key) : categoryText;
    },
    async submitContactForm() {
      this.sending = true;
      this.formStatus = null;
      try {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        this.formStatus = {
          type: 'success',
          icon: 'fas fa-check-circle',
          message: this.$t('messageSent'),
        };
        this.contactForm = {
          name: '',
          email: '',
          phone: '',
          message: '',
        };
      } catch (error) {
        this.formStatus = {
          type: 'error',
          icon: 'fas fa-exclamation-circle',
          message: this.$t('messageError'),
        };
      } finally {
        this.sending = false;
        setTimeout(() => {
          this.formStatus = null;
        }, 5000);
      }
    },
  },
};
</script>

<style scoped>
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 30px 0 20px;
}

.section-title {
  font-size: 1.4rem;
  font-weight: 700;
  background: var(--gold-gradient);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  position: relative;
  padding-right: 12px;
}

[dir='ltr'] .section-title {
  padding-right: 0;
  padding-left: 12px;
}

.section-title::before {
  content: '';
  position: absolute;
  right: 0;
  top: 50%;
  width: 3px;
  height: 24px;
  background: var(--gold-gradient);
  transform: translateY(-50%);
}

[dir='ltr'] .section-title::before {
  right: auto;
  left: 0;
}

.view-all {
  color: var(--gold-primary);
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
  font-size: 0.9rem;
  white-space: nowrap;
  text-decoration: none;
}

.vinyl-products-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 15px;
}

.vinyl-product-card {
  background: var(--bg-card);
  border-radius: 16px;
  overflow: hidden;
  transition: all 0.3s;
  border: 1px solid var(--border-subtle);
  width: 100%;
}

.vinyl-product-card:hover {
  transform: translateY(-5px);
  border-color: var(--gold-primary);
  box-shadow: var(--shadow-gold);
}

.product-image {
  position: relative;
  aspect-ratio: 4/3;
  overflow: hidden;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s;
}

.vinyl-product-card:hover .product-image img {
  transform: scale(1.1);
}

.product-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  background: var(--gold-gradient);
  color: var(--bg-deep);
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 0.7rem;
  font-weight: 700;
  z-index: 2;
}

.product-info {
  padding: 15px;
}

.product-category {
  display: inline-block;
  padding: 4px 10px;
  background: var(--bg-surface);
  border-radius: 20px;
  font-size: 0.7rem;
  color: var(--gold-primary);
  margin-bottom: 8px;
}

.post-meta {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 8px;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.post-meta i {
  color: var(--gold-primary);
  margin-left: 4px;
  font-size: 0.7rem;
}

[dir='ltr'] .post-meta i {
  margin-left: 0;
  margin-right: 4px;
}

.post-date,
.post-author {
  display: flex;
  align-items: center;
}

.product-title {
  font-size: 1rem;
  margin-bottom: 8px;
  font-weight: 600;
  line-height: 1.4;
}

.product-title a {
  color: var(--text-primary);
  text-decoration: none;
}

.product-title a:hover {
  color: var(--gold-primary);
}

.product-excerpt {
  color: var(--text-muted);
  font-size: 0.85rem;
  margin-bottom: 12px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-actions {
  display: flex;
  gap: 8px;
}

.btn-view {
  flex: 1;
  padding: 8px;
  text-align: center;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: var(--bg-surface);
  color: var(--text-primary);
  border: 1px solid var(--border-subtle);
}

.btn-view:hover {
  background: var(--bg-deep);
  border-color: var(--gold-primary);
}

.load-more-container {
  text-align: center;
  margin: 40px 0;
}

.load-more-btn {
  background: transparent;
  border: 2px solid var(--gold-primary);
  color: var(--gold-primary);
  padding: 12px 30px;
  border-radius: 30px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  transition: all 0.3s;
}

.load-more-btn:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-color: transparent;
  transform: translateY(-3px);
  box-shadow: var(--shadow-gold);
}

.blog-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin: 40px 0;
  padding: 20px 0;
  border-top: 1px solid var(--border-subtle);
  border-bottom: 1px solid var(--border-subtle);
}

.blog-pager-btn {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  padding: 10px 20px;
  border-radius: 30px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
  font-size: 0.9rem;
}

.blog-pager-btn:hover:not(:disabled) {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  border-color: transparent;
  transform: translateY(-2px);
  box-shadow: var(--shadow-gold);
}

.blog-pager-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.page-info {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.contact-map-section {
  margin: 60px 0;
  padding: 40px 0;
  background: linear-gradient(135deg, var(--bg-dark) 0%, var(--bg-deep) 100%);
  border-radius: 30px;
  border: 1px solid var(--border-subtle);
}

.contact-map-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 30px;
  margin-top: 30px;
}

.contact-form-card {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 30px;
  border: 1px solid var(--border-subtle);
  height: 100%;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--gold-primary);
  margin-bottom: 8px;
  font-size: 0.95rem;
}

.form-group label i {
  font-size: 1rem;
  color: var(--gold-primary);
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 12px 15px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  color: var(--text-primary);
  font-size: 0.95rem;
  transition: all 0.3s;
  font-family: var(--font-arabic);
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: var(--gold-primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.2);
}

.form-group input::placeholder,
.form-group textarea::placeholder {
  color: var(--text-dim);
}

.submit-btn {
  width: 100%;
  padding: 15px;
  background: var(--gold-gradient);
  border: none;
  border-radius: 12px;
  color: var(--bg-deep);
  font-weight: 700;
  font-size: 1.1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  transition: all 0.3s;
  margin-top: 10px;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-3px);
  box-shadow: var(--shadow-gold);
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.form-status {
  margin-top: 20px;
  padding: 15px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  animation: slideIn 0.3s ease;
}

.form-status.success {
  background: rgba(76, 175, 80, 0.1);
  border: 1px solid #4caf50;
  color: #4caf50;
}

.form-status.error {
  background: rgba(244, 67, 54, 0.1);
  border: 1px solid #f44336;
  color: #f44336;
}

.form-status i {
  font-size: 1.2rem;
}

.map-card {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 30px;
  border: 1px solid var(--border-subtle);
  height: 100%;
}

.map-title {
  color: var(--gold-primary);
  font-size: 1.3rem;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.map-title i {
  color: var(--gold-primary);
  font-size: 1.5rem;
  animation: bounce 2s infinite;
}

.map-container {
  position: relative;
  width: 100%;
  height: 0;
  padding-bottom: 56.25%;
  border-radius: 15px;
  overflow: hidden;
  border: 2px solid var(--border-subtle);
  margin-bottom: 25px;
}

.map-container iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: 0;
  filter: grayscale(50%) invert(90%) hue-rotate(180deg);
  transition: filter 0.3s;
}

.map-container:hover iframe {
  filter: grayscale(30%) invert(90%) hue-rotate(180deg);
}

.contact-info-below {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-top: 20px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: var(--bg-surface);
  border-radius: 12px;
  border: 1px solid var(--border-subtle);
  transition: all 0.3s;
}

.info-item:hover {
  border-color: var(--gold-primary);
  transform: translateY(-3px);
  box-shadow: var(--shadow-gold);
}

.info-item i {
  width: 35px;
  height: 35px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--gold-gradient);
  border-radius: 50%;
  color: var(--bg-deep);
  font-size: 1rem;
}

.info-item h4 {
  color: var(--gold-primary);
  font-size: 0.8rem;
  margin-bottom: 2px;
}

.info-item a {
  color: var(--text-primary);
  font-size: 0.9rem;
  text-decoration: none;
  transition: color 0.3s;
  word-break: break-word;
}

.info-item a:hover {
  color: var(--gold-light);
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

@media (min-width: 480px) {
  .vinyl-products-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 15px;
  }
}

@media (min-width: 768px) {
  .section-title {
    font-size: 1.6rem;
  }

  .vinyl-products-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
  }

  .blog-pager {
    gap: 30px;
  }
}

@media (min-width: 1024px) {
  .section-title {
    font-size: 1.8rem;
  }

  .vinyl-products-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 25px;
  }
}

@media (max-width: 768px) {
  .contact-map-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .form-row {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .contact-info-below {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .info-item {
    padding: 10px;
  }

  .contact-form-card,
  .map-card {
    padding: 20px;
  }

  .post-meta {
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }

  .blog-pager {
    flex-direction: column;
    gap: 15px;
  }

  .blog-pager-btn {
    width: 100%;
    justify-content: center;
  }
}

@media (min-width: 769px) and (max-width: 1024px) {
  .contact-info-below {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
