<template>
  <v-app>
    <Header />

    <v-main>
      <router-view></router-view>

      <!-- Map Section (عرضها في جميع الصفحات) -->
      <v-container v-if="$route.path !== '/contact'">
        <v-row>
          <v-col cols="12">
            <h4 class="map-title">
              <v-icon color="primary" left>mdi-map-marker</v-icon>
              {{ $t('mapTitle') }}
            </h4>
            <v-card class="map-container" elevation="0">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d13374.981897722519!2d5.172593343991056!3d36.33623060243317!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12f32e2e76af0f63%3A0x123a8ef4c7f02763!2zQcOvbiBSb3Vh!5e1!3m2!1sen!2sdz!4v1773563421474!5m2!1sen!2sdz"
                allowfullscreen
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade"
              ></iframe>
            </v-card>
          </v-col>
        </v-row>
      </v-container>
    </v-main>

    <Footer />
  </v-app>
</template>

<script>
import Header from '@/components/Header.vue';
import Footer from '@/components/Footer.vue';

export default {
  name: 'DefaultLayout',
  components: { Header, Footer },
};
</script>

<style>
.map-title {
  color: #d4af37;
  font-size: 1.3rem;
  margin: 20px 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.map-container {
  position: relative;
  width: 100%;
  padding-bottom: 56.25%;
  border-radius: 20px;
  overflow: hidden;
  border: 2px solid #333333;
  transition: all 0.3s ease;
  margin-bottom: 40px;
}

.map-container:hover {
  border-color: #d4af37;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), 0 4px 20px rgba(212, 175, 55, 0.2);
  transform: translateY(-5px);
}

.map-container iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: 0;
  filter: grayscale(50%) invert(90%) hue-rotate(180deg);
  transition: filter 0.3s ease;
}

.map-container:hover iframe {
  filter: grayscale(30%) invert(90%) hue-rotate(180deg);
}
</style>
