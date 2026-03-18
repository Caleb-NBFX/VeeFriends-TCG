module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      webpackConfig.resolve.fullySpecified = false;
      webpackConfig.module.rules.push({
        test: /\.m?js$/,
        resolve: {
          fullySpecified: false,
        },
      });
      return webpackConfig;
    },
  },
};
