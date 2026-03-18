// vue.config.js
module.exports = {
  transpileDependencies: ['vuetify'],
  pluginOptions: {
    i18n: {
      locale: 'ar',
      fallbackLocale: 'ar',
      localeDir: 'locales',
      enableInSFC: true,
    },
    lintOnSave: false, // هذا سيعطل ESLint
  },
  configureWebpack: {
    performance: {
      hints: false,
    },
  },
  pwa: {
    name: 'VinylArt',
    themeColor: '#D4AF37',
    msTileColor: '#0F0F0F',
    appleMobileWebAppCapable: 'yes',
    appleMobileWebAppStatusBarStyle: 'black',
  },
};
