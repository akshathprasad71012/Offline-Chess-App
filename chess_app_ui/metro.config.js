const { getDefaultConfig } = require('expo/metro-config');

module.exports = (() => {
  const config = getDefaultConfig(__dirname);

  const { transformer, resolver } = config;

  config.transformer = {
    ...transformer,
    babelTransformerPath: require.resolve('react-native-svg-transformer'),
  };
  config.resolver = {
    ...resolver,
    assetExts: [...resolver.assetExts.filter((ext) => ext !== 'svg'), 'txt', 'db'],
    sourceExts: [...resolver.sourceExts, 'svg'],
    extraNodeModules: {
      fs: require.resolve('./empty-module.js'),
      path: require.resolve('./empty-module.js'),
    },
  };

  return config;
})();
