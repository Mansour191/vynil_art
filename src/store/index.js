import Vue from 'vue';
import Vuex from 'vuex';
import auth from './modules/auth';
import ui from './modules/ui';
import user from './modules/user';
import integrationStore from '@/integration/store';

Vue.use(Vuex);

export default new Vuex.Store({
  modules: {
    auth,
    ui,
    user,
    integration: integrationStore, // 👈 أضف هذا السطر
  },
});
