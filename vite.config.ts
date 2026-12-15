import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import * as dotenv from "dotenv";
import * as fs from "fs";
import { execSync } from "child_process";

// Load .env.local if it exists to override default environment variables
dotenv.config({ path: ".env", quiet: true });
if (fs.existsSync(".env.local")) {
  dotenv.config({ path: ".env.local" });
}

// Provide the SCSS settings from the _settings.scss file.
// SCSS in react-components can reference variables like customized $breakpoint-large and should use our settings.
const scssSettings = fs.readFileSync("src/sass/_settings.scss", "utf-8").trim();

const getGitHash = () => {
  // set permissions for workshop, ignore this in other environments
  execSync(
    "[ -d /home/ubuntu/lxd-ui ] && git config --global --add safe.directory /home/ubuntu/lxd-ui || true",
  );
  // Get the short git hash of the current commit
  const result = execSync("git rev-parse --short HEAD").toString().trim();
  return JSON.stringify(result);
};

export default defineConfig({
  base: "",
  css: {
    preprocessorOptions: {
      scss: {
        silenceDeprecations: ["global-builtin", "import", "if-function"],
        additionalData: scssSettings,
      },
    },
  },
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  server: {
    port: process.env.VITE_PORT ? Number(process.env.VITE_PORT) : 3000,
    strictPort: true,
    hmr: process.env.CI ? false : undefined,
    proxy: {
      "^/ui/assets/icons/": {
        target: `http://localhost:${process.env.VITE_PORT || 3000}`,
        rewrite: (path) =>
          path.replace(
            /^\/ui\/assets\/icons/,
            "/node_modules/@canonical/ds-assets/icons",
          ),
        secure: false,
        changeOrigin: true,
      },
      "^/ui/(assets|manifest.json)": {
        target: `http://localhost:${process.env.VITE_PORT || 3000}`,
        rewrite: (path) => path.replace(/^\/ui/, ""),
        secure: false,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "./build/ui",
    // Lightning CSS cannot parse the anchored() queries in Vanilla's tooltips.
    cssMinify: "esbuild",
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              // Rolldown moves modules shared with lazy routes (like react-components)
              // into a common chunk, whose css is linked before the css of the entry chunk.
              // That would place the react-components css before vanilla from styles.scss,
              // breaking overrides with equal specificity (e.g. .scrollable-table th).
              // Bundling both into one chunk keeps the css in import order.
              name: "styles",
              test: /(src\/sass\/styles\.scss$|node_modules\/@canonical\/react-components\/)/,
              priority: 100,
            },
          ],
        },
      },
    },
  },
  define: {
    __UI_GIT_HASH__: getGitHash(),
  },
});
