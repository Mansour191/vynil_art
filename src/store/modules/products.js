export default {
  namespaced: true,

  state: {
    products: [],
    loading: false,
    error: null,
  },

  mutations: {
    SET_PRODUCTS(state, products) {
      state.products = products;
    },
    UPDATE_PRODUCT(state, product) {
      const index = state.products.findIndex((p) => p.id === product.id);
      if (index !== -1) {
        state.products.splice(index, 1, product);
      }
    },
    SET_SYNCED(state, { id, erpnextCode }) {
      const product = state.products.find((p) => p.id === id);
      if (product) {
        product.erpnextSynced = true;
        product.erpnextItemCode = erpnextCode;
      }
    },
  },

  actions: {
    async fetchProducts({ commit }) {
      // جلب المنتجات من API الموقع
    },

    async syncWithERPNext({ commit }, productId) {
      // مزامنة منتج معين
    },
  },

  getters: {
    allProducts: (state) => state.products,
    syncedProducts: (state) => state.products.filter((p) => p.erpnextSynced),
    pendingProducts: (state) => state.products.filter((p) => !p.erpnextSynced),
    getProductById: (state) => (id) => state.products.find((p) => p.id === id),
  },
};
