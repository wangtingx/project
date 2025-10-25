const { defineConfig } = require("@vue/cli-service");
module.exports = defineConfig({
  transpileDependencies: true,
  devServer: {
    host: "0.0.0.0",
    port: 8080,
    allowedHosts: "all",
    // 完全禁用 host 检查
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
      "Access-Control-Allow-Headers":
        "X-Requested-With, content-type, Authorization",
    },
  },
  // 如果是 Vue CLI 3+
  configureWebpack: {
    devServer: {
      allowedHosts: "all",
    },
  },
  publicPath: process.env.NODE_ENV === "production" ? "./" : "/",
});
