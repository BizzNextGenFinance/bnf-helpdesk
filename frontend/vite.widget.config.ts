import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync } from 'fs';

// Read version from package.json
const pkg = JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8'));
const VERSION = pkg.version || '1.0.0';

/**
 * Vite config for building the standalone chat widget bundle.
 *
 * Output:
 *   - dist-widget/bnf-chat-widget.{version}.js (versioned, for CDN caching)
 *   - dist-widget/bnf-chat-widget.js (latest, for easy reference)
 *
 * Usage on external website:
 * <script>
 *   window.BNF_CHAT_CONFIG = { apiUrl: "https://api.bnf.com" };
 * </script>
 * <script src="https://cdn.example.com/widget/bnf-chat-widget.1.0.0.js"></script>
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@pages': path.resolve(__dirname, './src/pages'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@services': path.resolve(__dirname, './src/services'),
      '@store': path.resolve(__dirname, './src/store'),
      '@types': path.resolve(__dirname, './src/types'),
    },
  },
  define: {
    // Replace environment variables for browser compatibility
    'process.env.NODE_ENV': JSON.stringify('production'),
    'process.env': JSON.stringify({}),
    'import.meta.env': JSON.stringify({}),
    // Inject version into the bundle
    '__WIDGET_VERSION__': JSON.stringify(VERSION),
  },
  build: {
    outDir: 'dist-widget',
    emptyOutDir: true,
    lib: {
      entry: path.resolve(__dirname, 'src/widget.entry.jsx'),
      name: 'BNFChatWidget',
      formats: ['iife'],
      // Output versioned filename
      fileName: () => `bnf-chat-widget.${VERSION}.js`,
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        banner: `
/**
 * BNF Chat Widget v${VERSION}
 * Build: ${new Date().toISOString()}
 *
 * Usage:
 * <script>
 *   window.BNF_CHAT_CONFIG = {
 *     apiUrl: "https://api.bnf.com",  // Required
 *     wsUrl: "https://api.bnf.com",   // Optional (defaults to apiUrl)
 *     position: "bottom-right",        // Optional: "bottom-right" | "bottom-left"
 *     zIndex: 9999,                    // Optional
 *   };
 * </script>
 * <script src="https://cdn.example.com/widget/bnf-chat-widget.${VERSION}.js"></script>
 */
`.trim(),
      },
    },
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: false,
      },
      format: {
        comments: false,
        preamble: `/**
 * BNF Chat Widget v${VERSION}
 * (c) ${new Date().getFullYear()} Business NextGen Finance Ltd
 * https://bnf.com
 */`,
      },
    },
    sourcemap: true,
  },
});
