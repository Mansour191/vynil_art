<!-- src/views/categories/CategoryTemplate.vue -->
<template>
  <v-container>
    <h1>Category Template - {{ category }}</h1>
    <!-- هذا مؤقت، سنضع المحتوى الكامل لاحقاً -->
  </v-container>
</template>

<script>
export default {
  name: 'CategoryTemplate',
  props: {
    category: {
      type: String,
      required: true,
    },
  },
};
</script>
