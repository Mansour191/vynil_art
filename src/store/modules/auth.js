import zxcvbn from 'zxcvbn';

export default {
  namespaced: true,
  state: {
    user: JSON.parse(localStorage.getItem('currentUser')) || null,
    loading: false,
    error: null,
  },
  mutations: {
    SET_USER(state, user) {
      state.user = user;
    },
    SET_LOADING(state, loading) {
      state.loading = loading;
    },
    SET_ERROR(state, error) {
      state.error = error;
    },
    CLEAR_ERROR(state) {
      state.error = null;
    },
  },
  actions: {
    async login({ commit }, { email, password, remember }) {
      commit('SET_LOADING', true);
      commit('CLEAR_ERROR');

      try {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        if (email && password) {
          const user = {
            email,
            name: email.split('@')[0],
            passwordStrength: zxcvbn(password).score,
          };

          if (remember) {
            localStorage.setItem('currentUser', JSON.stringify(user));
          } else {
            sessionStorage.setItem('currentUser', JSON.stringify(user));
          }

          commit('SET_USER', user);
          return { success: true };
        } else {
          throw new Error('Invalid credentials');
        }
      } catch (error) {
        commit('SET_ERROR', error.message);
        return { success: false, error: error.message };
      } finally {
        commit('SET_LOADING', false);
      }
    },

    async signup({ commit }, userData) {
      commit('SET_LOADING', true);
      commit('CLEAR_ERROR');

      try {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        // استخدام userData
        console.log('Signup data:', userData);

        // محاكاة تسجيل ناجح
        const user = {
          email: userData.email,
          name: userData.name,
        };

        return { success: true, user };
      } catch (error) {
        commit('SET_ERROR', error.message);
        return { success: false, error: error.message };
      } finally {
        commit('SET_LOADING', false);
      }
    },

    logout({ commit }) {
      localStorage.removeItem('currentUser');
      sessionStorage.removeItem('currentUser');
      commit('SET_USER', null);
    },
  },
  getters: {
    isAuthenticated: (state) => !!state.user,
    currentUser: (state) => state.user,
    loading: (state) => state.loading,
    error: (state) => state.error,
  },
};
