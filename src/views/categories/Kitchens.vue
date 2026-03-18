<template>
  <div class="kitchens-page">
    <div class="container">
      <!-- ===== الهيدر الرئيسي ===== -->
      <div class="page-header">
        <h1>
          <i class="fas fa-utensils"></i>
          {{ $t('kitchensTitle') }}
        </h1>
        <p>{{ $t('kitchensDescription') }}</p>
      </div>

      <!-- ===== أقسام المطابخ ===== -->
      <div class="kitchen-categories">
        <div
          v-for="category in kitchenCategories"
          :key="category.id"
          class="kitchen-category-card"
          @click="navigateToCategory(category.link)"
        >
          <div class="category-icon">{{ category.emoji }}</div>
          <h3>{{ $t(category.titleKey) }}</h3>
          <p>{{ $t(category.descKey) }}</p>
        </div>
      </div>

      <!-- ===== أحدث تصاميم المطابخ ===== -->
      <div class="section-title">
        <h2>
          <i class="fas fa-clock"></i>
          {{ $t('latestKitchenDesigns') }}
        </h2>
        <router-link :to="'/search/label/' + $t('kitchensLabel')">
          {{ $t('viewAll') }} <i class="fas fa-arrow-left"></i>
        </router-link>
      </div>

      <div class="products-grid" id="featured-kitchens">
        <div v-if="loading" class="loading-state">
          <i class="fas fa-spinner fa-spin"></i>
          <p>{{ $t('loading') }}</p>
        </div>
        <div v-else-if="products.length === 0" class="empty-state">
          <p>{{ $t('noKitchenDesigns') }}</p>
        </div>
        <template v-else>
          <article v-for="product in products" :key="product.id" class="product-card">
            <div class="product-image">
              <router-link :to="product.link">
                <img :src="product.thumbnail" :alt="product.title" loading="lazy" />
              </router-link>
              <span class="product-badge">{{ $t('kitchenDesign') }}</span>
            </div>
            <div class="product-info">
              <span class="product-category">
                <i class="fas fa-tag"></i> {{ product.category }}
              </span>
              <h3 class="product-title">
                <router-link :to="product.link">{{ product.title }}</router-link>
              </h3>
              <p class="product-excerpt">{{ product.snippet }}</p>
              <div class="product-actions">
                <router-link :to="product.link" class="btn-view">
                  <i class="fas fa-eye"></i> {{ $t('preview') }}
                </router-link>
                <a
                  :href="
                    'https://wa.me/213663140341?text=' +
                    encodeURIComponent($t('whatsappInquiry') + ': ' + product.title)
                  "
                  class="btn-whatsapp"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i class="fab fa-whatsapp"></i> {{ $t('inquiry') }}
                </a>
              </div>
            </div>
          </article>
        </template>
      </div>

      <!-- ===== أفكار للمطابخ ===== -->
      <div class="section-title">
        <h2>
          <i class="fas fa-lightbulb"></i>
          {{ $t('kitchenIdeas') }}
        </h2>
      </div>

      <div class="ideas-section">
        <div v-for="idea in ideas" :key="idea.id" class="idea-card">
          <div class="idea-image">
            <img :src="idea.image" :alt="$t(idea.titleKey)" loading="lazy" />
          </div>
          <div class="idea-content">
            <div class="idea-icon">
              <i :class="idea.icon"></i>
            </div>
            <h4>{{ $t(idea.titleKey) }}</h4>
            <p>{{ $t(idea.descKey) }}</p>
            <span class="idea-tag">{{ $t(idea.tagKey) }}</span>
          </div>
        </div>
      </div>

      <!-- ===== إحصائيات ===== -->
      <div class="stats-section">
        <div v-for="stat in stats" :key="stat.id" class="stat-box">
          <div class="stat-number">{{ stat.number }}</div>
          <div class="stat-label">{{ $t(stat.labelKey) }}</div>
        </div>
      </div>

      <!-- ===== معرض سريع ===== -->
      <div class="section-title">
        <h2>
          <i class="fas fa-images"></i>
          {{ $t('quickGallery') }}
        </h2>
        <router-link to="/gallery">
          {{ $t('fullGallery') }} <i class="fas fa-arrow-left"></i>
        </router-link>
      </div>

      <div class="gallery-grid">
        <div
          v-for="(image, index) in galleryImages"
          :key="index"
          class="gallery-item"
          @click="openImage(image)"
        >
          <img :src="image" :alt="$t('galleryImage') + ' ' + (index + 1)" loading="lazy" />
        </div>
      </div>

      <!-- ===== نصائح للمطابخ ===== -->
      <div class="tips-section">
        <h2>{{ $t('kitchenTipsTitle') }}</h2>

        <div class="tips-grid">
          <div v-for="tip in tips" :key="tip.id" class="tip-item">
            <div class="tip-icon">
              <i :class="tip.icon"></i>
            </div>
            <h4>{{ $t(tip.titleKey) }}</h4>
            <p>{{ $t(tip.descKey) }}</p>
          </div>
        </div>
      </div>

      <!-- ===== الأسئلة الشائعة ===== -->
      <div class="faq-section">
        <h2>{{ $t('kitchenFaqTitle') }}</h2>

        <div class="faq-grid">
          <div v-for="faq in faqs" :key="faq.id" class="faq-item">
            <h4>
              <i class="fas fa-question-circle"></i>
              {{ $t(faq.questionKey) }}
            </h4>
            <p>{{ $t(faq.answerKey) }}</p>
          </div>
        </div>
      </div>

      <!-- ===== قسم التواصل ===== -->
      <div class="contact-section">
        <h3>🍳 {{ $t('customKitchenTitle') }}</h3>
        <p>{{ $t('customKitchenDesc') }}</p>

        <div class="contact-buttons">
          <a
            href="https://wa.me/213663140341"
            class="btn-contact whatsapp"
            target="_blank"
            rel="noopener noreferrer"
          >
            <i class="fab fa-whatsapp"></i> {{ $t('contactViaWhatsapp') }}
          </a>
          <router-link to="/gallery" class="btn-contact gallery">
            <i class="fas fa-images"></i> {{ $t('viewGallery') }}
          </router-link>
        </div>
      </div>
    </div>

    <!-- Lightbox لعرض الصور -->
    <div v-if="lightbox.show" class="lightbox" @click.self="closeLightbox">
      <div class="lightbox-content">
        <button class="lightbox-close" @click="closeLightbox">
          <i class="fas fa-times"></i>
        </button>
        <img :src="lightbox.image" :alt="$t('galleryImage')" />
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'KitchensView',
  data() {
    return {
      loading: true,
      products: [],
      lightbox: {
        show: false,
        image: '',
      },
      kitchenCategories: [
        {
          id: 1,
          emoji: '🏛️',
          titleKey: 'classicKitchens',
          descKey: 'classicKitchensDesc',
          link: '/search/label/مطابخ-كلاسيكية',
        },
        {
          id: 2,
          emoji: '✨',
          titleKey: 'modernKitchens',
          descKey: 'modernKitchensDesc',
          link: '/search/label/مطابخ-مودرن',
        },
        {
          id: 3,
          emoji: '🎨',
          titleKey: 'bohoKitchens',
          descKey: 'bohoKitchensDesc',
          link: '/search/label/مطابخ-بوهيمية',
        },
        {
          id: 4,
          emoji: '💼',
          titleKey: 'smallKitchens',
          descKey: 'smallKitchensDesc',
          link: '/search/label/مطابخ-صغيرة',
        },
      ],
      ideas: [
        {
          id: 1,
          image: 'https://i.postimg.cc/0QKmBBJ9/kitchen2.png',
          icon: 'fas fa-crown',
          titleKey: 'classicKitchenIdea',
          descKey: 'classicKitchenIdeaDesc',
          tagKey: 'classicTag',
        },
        {
          id: 2,
          image: 'https://i.postimg.cc/Qx9tkDDn/wardrobe.png',
          icon: 'fas fa-shapes',
          titleKey: 'geometricKitchenIdea',
          descKey: 'geometricKitchenIdeaDesc',
          tagKey: 'modernTag',
        },
        {
          id: 3,
          image: 'https://i.postimg.cc/htCcH3cZ/table1.png',
          icon: 'fas fa-feather',
          titleKey: 'bohoKitchenIdea',
          descKey: 'bohoKitchenIdeaDesc',
          tagKey: 'bohoTag',
        },
      ],
      stats: [
        { id: 1, number: '+80', labelKey: 'kitchenDesignsCount' },
        { id: 2, number: '+50', labelKey: 'completedKitchens' },
        { id: 3, number: '15', labelKey: 'warrantyYears' },
        { id: 4, number: '100%', labelKey: 'waterResistant' },
      ],
      galleryImages: [
        'https://i.postimg.cc/0QKmBBJ9/kitchen2.png',
        'https://i.postimg.cc/Qx9tkDDn/wardrobe.png',
        'https://i.postimg.cc/htCcH3cZ/table1.png',
        'https://i.postimg.cc/wjXjw0mj/slider-decore2.png',
        'https://i.postimg.cc/0QKmBBJ9/kitchen2.png',
        'https://i.postimg.cc/Qx9tkDDn/wardrobe.png',
      ],
      tips: [
        {
          id: 1,
          icon: 'fas fa-water',
          titleKey: 'waterResistanceTip',
          descKey: 'waterResistanceTipDesc',
        },
        {
          id: 2,
          icon: 'fas fa-fire',
          titleKey: 'heatResistanceTip',
          descKey: 'heatResistanceTipDesc',
        },
        {
          id: 3,
          icon: 'fas fa-paint-brush',
          titleKey: 'colorCoordinationTip',
          descKey: 'kitchenColorTipDesc',
        },
      ],
      faqs: [
        {
          id: 1,
          questionKey: 'kitchenFaq1Question',
          answerKey: 'kitchenFaq1Answer',
        },
        {
          id: 2,
          questionKey: 'kitchenFaq2Question',
          answerKey: 'kitchenFaq2Answer',
        },
        {
          id: 3,
          questionKey: 'kitchenFaq3Question',
          answerKey: 'kitchenFaq3Answer',
        },
        {
          id: 4,
          questionKey: 'kitchenFaq4Question',
          answerKey: 'kitchenFaq4Answer',
        },
        {
          id: 5,
          questionKey: 'kitchenFaq5Question',
          answerKey: 'kitchenFaq5Answer',
        },
        {
          id: 6,
          questionKey: 'kitchenFaq6Question',
          answerKey: 'kitchenFaq6Answer',
        },
      ],
    };
  },
  mounted() {
    this.loadKitchenProducts();
  },
  methods: {
    async loadKitchenProducts() {
      const blogUrl = 'https://storepaclos.blogspot.com';
      const label = this.$i18n.locale === 'ar' ? 'مطابخ' : 'Kitchens';
      const maxItems = 4;

      const feedUrl = `${blogUrl}/feeds/posts/default/-/${label}?alt=json&max-results=${maxItems}`;

      try {
        const response = await axios.get(feedUrl);
        const entries = response.data.feed.entry || [];

        if (entries.length === 0) {
          this.products = [];
          this.loading = false;
          return;
        }

        this.products = entries.map((entry) => {
          const title = entry.title.$t;
          const link = entry.link.find((l) => l.rel === 'alternate').href;

          let thumbnail = 'https://i.postimg.cc/0QKmBBJ9/kitchen2.png';
          if (entry.media$thumbnail) {
            thumbnail = entry.media$thumbnail.url.replace('/s72-c/', '/s400-c/');
          }

          let snippet = '';
          if (entry.summary) {
            snippet = entry.summary.$t.replace(/<[^>]*>/g, '').substring(0, 80) + '...';
          } else if (entry.content) {
            snippet = entry.content.$t.replace(/<[^>]*>/g, '').substring(0, 80) + '...';
          }

          let category = this.$t('kitchens');
          if (entry.category && entry.category.length > 0) {
            category = entry.category[0].term;
          }

          return {
            id: entry.id.$t,
            title,
            link,
            thumbnail,
            snippet,
            category,
          };
        });
      } catch (error) {
        console.error('Error loading products:', error);
        this.products = [];
      } finally {
        this.loading = false;
      }
    },

    navigateToCategory(link) {
      this.$router.push(link);
    },

    openImage(image) {
      this.lightbox = {
        show: true,
        image,
      };
      document.body.style.overflow = 'hidden';
    },

    closeLightbox() {
      this.lightbox.show = false;
      document.body.style.overflow = '';
    },
  },
};
</script>

<style scoped>
.kitchens-page {
  background: var(--bg-deep);
  min-height: 100vh;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

/* الهيدر الرئيسي */
.page-header {
  background: linear-gradient(135deg, #1a1a1a 0%, #222222 100%);
  padding: 60px 40px;
  border-radius: 30px;
  margin-bottom: 40px;
  text-align: center;
  border: 1px solid #333;
  position: relative;
  overflow: hidden;
}

.page-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(135deg, #d4af37 0%, #ffd700 50%, #d4af37 100%);
}

.page-header h1 {
  color: #d4af37;
  font-size: 3rem;
  margin-bottom: 20px;
  position: relative;
}

.page-header h1 i {
  margin-left: 15px;
  animation: cook 3s infinite alternate;
}

@keyframes cook {
  0% {
    transform: scale(1);
  }
  100% {
    transform: scale(1.1);
  }
}

.page-header p {
  color: #e0e0e0;
  font-size: 1.3rem;
  max-width: 800px;
  margin: 0 auto;
}

/* أقسام المطابخ */
.kitchen-categories {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin: 50px 0;
}

@media (max-width: 768px) {
  .kitchen-categories {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .kitchen-categories {
    grid-template-columns: 1fr;
  }
}

.kitchen-category-card {
  background: #222222;
  border-radius: 20px;
  padding: 30px 20px;
  text-align: center;
  border: 1px solid #333;
  transition: all 0.3s;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}

.kitchen-category-card::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(135deg, #d4af37 0%, #ffd700 100%);
  transform: scaleX(0);
  transition: transform 0.3s;
}

.kitchen-category-card:hover::after {
  transform: scaleX(1);
}

.kitchen-category-card:hover {
  transform: translateY(-10px);
  border-color: #d4af37;
  box-shadow: 0 10px 30px rgba(212, 175, 55, 0.2);
}

.category-icon {
  background: #d4af37;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
  font-size: 2.5rem;
  color: #0f0f0f;
}

.kitchen-category-card h3 {
  color: #d4af37;
  font-size: 1.3rem;
  margin-bottom: 10px;
}

.kitchen-category-card p {
  color: #e0e0e0;
  font-size: 0.9rem;
}

/* عنوان القسم */
.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 50px 0 30px;
}

.section-title h2 {
  color: #d4af37;
  font-size: 2rem;
  position: relative;
  padding-right: 15px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.section-title h2::before {
  content: '';
  position: absolute;
  right: 0;
  top: 50%;
  width: 5px;
  height: 30px;
  background: linear-gradient(135deg, #d4af37 0%, #ffd700 100%);
  transform: translateY(-50%);
}

.section-title a {
  color: #d4af37;
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.1rem;
}

.section-title a:hover i {
  transform: translateX(-5px);
}

.section-title i {
  transition: transform 0.3s;
}

/* شبكة المنتجات */
.products-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 25px;
}

@media (max-width: 1024px) {
  .products-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 768px) {
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .products-grid {
    grid-template-columns: 1fr;
  }
}

.product-card {
  background: #222222;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid #333;
  transition: all 0.3s;
}

.product-card:hover {
  transform: translateY(-5px);
  border-color: #d4af37;
  box-shadow: 0 4px 20px rgba(212, 175, 55, 0.2);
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

.product-card:hover .product-image img {
  transform: scale(1.1);
}

.product-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  background: linear-gradient(135deg, #d4af37 0%, #ffd700 100%);
  color: #0f0f0f;
  padding: 5px 15px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
}

.product-info {
  padding: 20px;
}

.product-category {
  display: inline-block;
  padding: 5px 12px;
  background: #2a2a2a;
  border-radius: 20px;
  color: #d4af37;
  font-size: 0.8rem;
  margin-bottom: 10px;
}

.product-title {
  font-size: 1.1rem;
  margin-bottom: 10px;
  color: #ffffff;
}

.product-title a {
  color: #ffffff;
  text-decoration: none;
}

.product-title a:hover {
  color: #d4af37;
}

.product-excerpt {
  color: #a0a0a0;
  font-size: 0.9rem;
  margin-bottom: 15px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-actions {
  display: flex;
  gap: 10px;
}

.btn-view {
  flex: 1;
  padding: 10px;
  background: #2a2a2a;
  color: #ffffff;
  border: 1px solid #333;
  border-radius: 8px;
  text-decoration: none;
  text-align: center;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: all 0.3s;
}

.btn-view:hover {
  background: #0f0f0f;
  border-color: #d4af37;
}

.btn-view i {
  color: #d4af37;
}

.btn-whatsapp {
  flex: 1;
  padding: 10px;
  background: #25d366;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  text-decoration: none;
  text-align: center;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: all 0.3s;
}

.btn-whatsapp:hover {
  background: #128c7e;
  transform: scale(1.05);
}

.loading-state,
.empty-state {
  grid-column: span 4;
  text-align: center;
  color: #e0e0e0;
  padding: 50px;
}

.loading-state i {
  font-size: 2rem;
  color: #d4af37;
  margin-bottom: 15px;
}

/* أفكار للمطابخ */
.ideas-section {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 25px;
  margin: 80px 0;
}

@media (max-width: 768px) {
  .ideas-section {
    grid-template-columns: 1fr;
  }
}

.idea-card {
  background: #222222;
  border-radius: 20px;
  overflow: hidden;
  border: 1px solid #333;
}

.idea-image {
  height: 200px;
  overflow: hidden;
}

.idea-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s;
}

.idea-card:hover .idea-image img {
  transform: scale(1.1);
}

.idea-content {
  padding: 20px;
  position: relative;
}

.idea-icon {
  position: absolute;
  top: -25px;
  right: 20px;
  background: #d4af37;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  color: #0f0f0f;
  border: 3px solid #222;
}

.idea-content h4 {
  color: #d4af37;
  font-size: 1.2rem;
  margin: 20px 0 10px;
}

.idea-content p {
  color: #e0e0e0;
  margin-bottom: 15px;
}

.idea-tag {
  display: inline-block;
  padding: 5px 12px;
  background: transparent;
  color: #d4af37;
  border: 1px solid #d4af37;
  border-radius: 20px;
  font-size: 0.8rem;
}

/* إحصائيات */
.stats-section {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin: 60px 0;
}

@media (max-width: 768px) {
  .stats-section {
    grid-template-columns: repeat(2, 1fr);
  }
}

.stat-box {
  background: #222222;
  padding: 30px 15px;
  border-radius: 15px;
  text-align: center;
  border: 1px solid #333;
  transition: all 0.3s;
}

.stat-box:hover {
  border-color: #d4af37;
  transform: translateY(-5px);
}

.stat-number {
  color: #d4af37;
  font-size: 2.2rem;
  font-weight: bold;
  margin-bottom: 5px;
}

.stat-label {
  color: #e0e0e0;
  font-size: 1rem;
}

/* معرض سريع */
.gallery-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
  margin: 40px 0;
}

@media (max-width: 768px) {
  .gallery-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.gallery-item {
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 10px;
  border: 2px solid #333;
  transition: all 0.3s;
  cursor: pointer;
}

.gallery-item:hover {
  border-color: #d4af37;
  transform: scale(1.05);
}

.gallery-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* نصائح للمطابخ */
.tips-section {
  background: #222222;
  border-radius: 20px;
  padding: 40px;
  margin: 60px 0;
}

.tips-section h2 {
  color: #d4af37;
  font-size: 2rem;
  text-align: center;
  margin-bottom: 30px;
}

.tips-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 25px;
  margin-top: 30px;
}

@media (max-width: 768px) {
  .tips-grid {
    grid-template-columns: 1fr;
  }
}

.tip-item {
  background: #1a1a1a;
  padding: 25px;
  border-radius: 15px;
  border: 1px solid #333;
  text-align: center;
}

.tip-icon {
  font-size: 2rem;
  color: #d4af37;
  margin-bottom: 15px;
}

.tip-item h4 {
  color: #d4af37;
  margin-bottom: 10px;
}

.tip-item p {
  color: #e0e0e0;
}

/* الأسئلة الشائعة */
.faq-section {
  background: #222222;
  border-radius: 20px;
  padding: 40px;
  margin: 60px 0;
}

.faq-section h2 {
  color: #d4af37;
  font-size: 2rem;
  text-align: center;
  margin-bottom: 30px;
}

.faq-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-top: 30px;
}

@media (max-width: 768px) {
  .faq-grid {
    grid-template-columns: 1fr;
  }
}

.faq-item {
  background: #1a1a1a;
  padding: 20px;
  border-radius: 10px;
  border: 1px solid #333;
}

.faq-item h4 {
  color: #d4af37;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.faq-item p {
  color: #e0e0e0;
  margin-right: 25px;
}

/* قسم التواصل */
.contact-section {
  background: linear-gradient(135deg, #d4af37 0%, #ffd700 50%, #d4af37 100%);
  border-radius: 20px;
  padding: 50px;
  text-align: center;
  margin: 60px 0;
}

.contact-section h3 {
  color: #0f0f0f;
  font-size: 2rem;
  margin-bottom: 20px;
}

.contact-section p {
  color: #0f0f0f;
  font-size: 1.2rem;
  margin-bottom: 30px;
}

.contact-buttons {
  display: flex;
  gap: 20px;
  justify-content: center;
  flex-wrap: wrap;
}

.btn-contact {
  padding: 15px 40px;
  border-radius: 50px;
  text-decoration: none;
  font-weight: bold;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: all 0.3s;
}

.btn-contact.whatsapp {
  background: #0f0f0f;
  color: #d4af37;
}

.btn-contact.whatsapp:hover {
  background: #25d366;
  color: #ffffff;
}

.btn-contact.gallery {
  background: transparent;
  color: #0f0f0f;
  border: 2px solid #0f0f0f;
}

.btn-contact.gallery:hover {
  background: #0f0f0f;
  color: #d4af37;
}

/* Lightbox */
.lightbox {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.95);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(10px);
}

.lightbox-content {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
}

.lightbox-content img {
  max-width: 100%;
  max-height: 80vh;
  border-radius: 10px;
  border: 2px solid var(--gold-primary);
  box-shadow: var(--shadow-gold);
}

.lightbox-close {
  position: absolute;
  top: -40px;
  right: -40px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  color: var(--gold-primary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  transition: all 0.3s;
}

.lightbox-close:hover {
  background: var(--gold-gradient);
  color: var(--bg-deep);
  transform: rotate(90deg);
}

/* RTL Support */
[dir='ltr'] .section-title h2 {
  padding-right: 0;
  padding-left: 15px;
}

[dir='ltr'] .section-title h2::before {
  right: auto;
  left: 0;
}

[dir='ltr'] .faq-item p {
  margin-right: 0;
  margin-left: 25px;
}

[dir='ltr'] .page-header h1 i {
  margin-left: 0;
  margin-right: 15px;
}

[dir='ltr'] .idea-icon {
  right: auto;
  left: 20px;
}
</style>
