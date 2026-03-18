<template>
  <div class="walls-page">
    <!-- Hero Section -->
    <div class="hero-section">
      <h1 class="page-title">
        <span class="title-icon">🖼️</span>
        {{ $t('wallsTitle') }}
      </h1>
      <p class="page-description">{{ $t('wallsDescription') }}</p>
    </div>

    <!-- Categories Grid -->
    <div class="categories-grid">
      <div v-for="category in categories" :key="category.id" class="category-card">
        <div class="category-icon">
          <span>{{ category.emoji }}</span>
        </div>
        <h3>{{ $t(category.titleKey) }}</h3>
        <p>{{ $t(category.descKey) }}</p>
      </div>
    </div>

    <!-- Latest Designs -->
    <div class="latest-section">
      <h2 class="section-title">
        <span class="title-icon">🆕</span>
        {{ $t('latestWallDesigns') }}
      </h2>

      <div class="designs-grid" id="walls-container">
        <div v-if="loading" class="loading-message">
          {{ $t('loading') }}
        </div>
        <div v-else-if="designs.length === 0" class="no-designs">
          {{ $t('noWallDesigns') }}
        </div>
        <div v-else v-for="design in designs" :key="design.id" class="design-card">
          <router-link :to="design.link">
            <img :src="design.thumbnail" :alt="design.title" loading="lazy" />
          </router-link>
          <div class="design-info">
            <h3>
              <router-link :to="design.link">{{ design.title }}</router-link>
            </h3>
            <router-link :to="design.link" class="view-btn">
              {{ $t('viewDesign') }}
            </router-link>
          </div>
        </div>
      </div>

      <div class="view-all-container">
        <router-link to="/search/label/جدران" class="view-all-btn">
          {{ $t('viewAllWallDesigns') }}
        </router-link>
      </div>
    </div>

    <!-- Quick Gallery -->
    <div class="quick-gallery">
      <h2 class="section-title">
        <span class="title-icon">📸</span>
        {{ $t('quickGallery') }}
      </h2>

      <div class="gallery-grid">
        <img
          v-for="(img, index) in galleryImages"
          :key="index"
          :src="img"
          :alt="$t('galleryImage') + ' ' + (index + 1)"
          loading="lazy"
        />
      </div>
    </div>

    <!-- FAQ Section -->
    <div class="faq-section">
      <h2 class="section-title">
        <span class="title-icon">❓</span>
        {{ $t('wallFaqTitle') }}
      </h2>

      <div class="faq-grid">
        <div v-for="(faq, index) in faqs" :key="index" class="faq-item">
          <h4>{{ $t(faq.questionKey) }}</h4>
          <p>{{ $t(faq.answerKey) }}</p>
        </div>
      </div>
    </div>

    <!-- CTA Section -->
    <div class="cta-section">
      <h3>{{ $t('customDesignTitle') }}</h3>
      <p>{{ $t('customDesignDesc') }}</p>
      <a
        href="https://wa.me/213663140341"
        target="_blank"
        rel="noopener noreferrer"
        class="cta-btn"
      >
        📱 {{ $t('contactUsNow') }}
      </a>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'WallsView',
  data() {
    return {
      loading: true,
      designs: [],
      categories: [
        {
          id: 1,
          emoji: '🏛️',
          titleKey: 'classicDesigns',
          descKey: 'classicDesignsDesc',
        },
        {
          id: 2,
          emoji: '🎨',
          titleKey: 'modernDesigns',
          descKey: 'modernDesignsDesc',
        },
        {
          id: 3,
          emoji: '🌳',
          titleKey: 'natureMurals',
          descKey: 'natureMuralsDesc',
        },
        {
          id: 4,
          emoji: '🧸',
          titleKey: 'kidsRoom',
          descKey: 'kidsRoomDesc',
        },
      ],
      galleryImages: [
        'https://i.postimg.cc/7L0DfPgY/Entrance1.png',
        'https://i.postimg.cc/wjXjw0mj/slider-decore2.png',
        'https://i.postimg.cc/0QKmBBJ9/kitchen2.png',
        'https://i.postimg.cc/htCcH3cZ/table1.png',
        'https://i.postimg.cc/Qx9tkDDn/wardrobe.png',
        'https://i.postimg.cc/7L0DfPgY/Entrance1.png',
      ],
      faqs: [
        {
          questionKey: 'faq1Question',
          answerKey: 'faq1Answer',
        },
        {
          questionKey: 'faq2Question',
          answerKey: 'faq2Answer',
        },
        {
          questionKey: 'faq3Question',
          answerKey: 'faq3Answer',
        },
        {
          questionKey: 'faq4Question',
          answerKey: 'faq4Answer',
        },
      ],
    };
  },
  mounted() {
    this.loadWallDesigns();
  },
  methods: {
    async loadWallDesigns() {
      const blogUrl = 'https://storepaclos.blogspot.com';
      const label = 'جدران';
      const maxItems = 4;

      const feedUrl = `${blogUrl}/feeds/posts/default/-/${label}?alt=json&max-results=${maxItems}`;

      try {
        const response = await axios.get(feedUrl);
        const entries = response.data.feed.entry || [];

        if (entries.length === 0) {
          this.designs = [];
          this.loading = false;
          return;
        }

        this.designs = entries.map((entry) => {
          const title = entry.title.$t;
          const link = entry.link.find((l) => l.rel === 'alternate').href;

          let thumbnail = 'https://i.postimg.cc/htCcH3cZ/table1.png';
          if (entry.media$thumbnail) {
            thumbnail = entry.media$thumbnail.url.replace('/s72-c/', '/s400-c/');
          }

          return {
            id: entry.id.$t,
            title,
            link,
            thumbnail,
          };
        });
      } catch (error) {
        console.error('Error loading designs:', error);
        this.designs = [];
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped>
.walls-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

/* Hero Section */
.hero-section {
  background: linear-gradient(135deg, var(--bg-dark) 0%, var(--bg-card) 100%);
  padding: 40px;
  border-radius: 20px;
  margin-bottom: 40px;
  text-align: center;
}

.page-title {
  color: var(--gold-primary);
  font-size: 2.5rem;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.title-icon {
  font-size: 2.5rem;
}

.page-description {
  color: var(--text-secondary);
  font-size: 1.2rem;
  max-width: 800px;
  margin: 0 auto;
  line-height: 1.8;
}

/* Categories Grid */
.categories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 25px;
  margin: 40px 0;
}

.category-card {
  background: var(--bg-card);
  border-radius: 15px;
  padding: 25px;
  text-align: center;
  border: 1px solid var(--border-subtle);
  transition: all 0.3s;
}

.category-card:hover {
  transform: translateY(-5px);
  border-color: var(--gold-primary);
  box-shadow: var(--shadow-gold);
}

.category-icon {
  background: var(--gold-primary);
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
}

.category-icon span {
  font-size: 2.5rem;
}

.category-card h3 {
  color: var(--gold-primary);
  margin-bottom: 10px;
  font-size: 1.2rem;
}

.category-card p {
  color: var(--text-secondary);
  line-height: 1.6;
}

/* Section Title */
.section-title {
  color: var(--gold-primary);
  font-size: 2rem;
  margin-bottom: 30px;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

/* Designs Grid */
.designs-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin: 30px 0;
}

.design-card {
  background: var(--bg-card);
  border-radius: 15px;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  transition: all 0.3s;
}

.design-card:hover {
  transform: translateY(-5px);
  border-color: var(--gold-primary);
  box-shadow: var(--shadow-gold);
}

.design-card img {
  width: 100%;
  height: 200px;
  object-fit: cover;
  transition: transform 0.3s;
}

.design-card:hover img {
  transform: scale(1.05);
}

.design-info {
  padding: 15px;
}

.design-info h3 {
  color: var(--gold-primary);
  margin: 0 0 10px;
  font-size: 1.1rem;
}

.design-info h3 a {
  color: var(--gold-primary);
  text-decoration: none;
}

.design-info h3 a:hover {
  text-decoration: underline;
}

.view-btn {
  background: transparent;
  color: var(--gold-primary);
  border: 1px solid var(--gold-primary);
  padding: 8px 15px;
  border-radius: 5px;
  text-decoration: none;
  display: inline-block;
  font-size: 0.9rem;
  transition: all 0.3s;
}

.view-btn:hover {
  background: var(--gold-primary);
  color: var(--bg-deep);
}

.loading-message,
.no-designs {
  color: var(--text-secondary);
  text-align: center;
  grid-column: span 4;
  padding: 40px;
}

/* View All Button */
.view-all-container {
  text-align: center;
  margin-top: 40px;
}

.view-all-btn {
  background: var(--gold-primary);
  color: var(--bg-deep);
  padding: 12px 40px;
  border-radius: 50px;
  text-decoration: none;
  font-weight: bold;
  display: inline-block;
  transition: all 0.3s;
}

.view-all-btn:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-gold);
}

/* Quick Gallery */
.quick-gallery {
  margin: 60px 0;
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
}

.gallery-grid img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 10px;
  border: 2px solid var(--gold-primary);
  transition: all 0.3s;
}

.gallery-grid img:hover {
  transform: scale(1.05);
  box-shadow: var(--shadow-gold);
}

/* FAQ Section */
.faq-section {
  background: var(--bg-card);
  border-radius: 20px;
  padding: 30px;
  margin: 50px 0;
}

.faq-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.faq-item {
  background: var(--bg-surface);
  padding: 20px;
  border-radius: 10px;
  border: 1px solid var(--border-subtle);
  transition: all 0.3s;
}

.faq-item:hover {
  border-color: var(--gold-primary);
  transform: translateY(-3px);
}

.faq-item h4 {
  color: var(--gold-primary);
  margin-bottom: 10px;
  font-size: 1.1rem;
}

.faq-item p {
  color: var(--text-secondary);
  line-height: 1.6;
}

/* CTA Section */
.cta-section {
  background: linear-gradient(
    135deg,
    var(--gold-primary) 0%,
    var(--gold-light) 50%,
    var(--gold-primary) 100%
  );
  border-radius: 15px;
  padding: 40px;
  margin: 50px 0;
  text-align: center;
}

.cta-section h3 {
  color: var(--bg-deep);
  font-size: 1.8rem;
  margin-bottom: 20px;
}

.cta-section p {
  color: var(--bg-deep);
  font-size: 1.2rem;
  margin-bottom: 25px;
}

.cta-btn {
  background: var(--bg-deep);
  color: var(--gold-primary);
  padding: 15px 50px;
  border-radius: 50px;
  text-decoration: none;
  font-weight: bold;
  display: inline-block;
  font-size: 1.2rem;
  transition: all 0.3s;
}

.cta-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
}

/* Responsive */
@media (max-width: 992px) {
  .gallery-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (max-width: 768px) {
  .page-title {
    font-size: 2rem;
  }

  .section-title {
    font-size: 1.6rem;
  }

  .designs-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .faq-grid {
    grid-template-columns: 1fr;
  }

  .gallery-grid {
    grid-template-columns: repeat(3, 1fr);
  }

  .loading-message,
  .no-designs {
    grid-column: span 2;
  }
}

@media (max-width: 480px) {
  .hero-section {
    padding: 25px;
  }

  .page-title {
    font-size: 1.6rem;
  }

  .page-description {
    font-size: 1rem;
  }

  .designs-grid {
    grid-template-columns: 1fr;
  }

  .gallery-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .loading-message,
  .no-designs {
    grid-column: span 1;
  }

  .cta-section h3 {
    font-size: 1.4rem;
  }

  .cta-section p {
    font-size: 1rem;
  }

  .cta-btn {
    padding: 12px 30px;
    font-size: 1rem;
  }
}
</style>
