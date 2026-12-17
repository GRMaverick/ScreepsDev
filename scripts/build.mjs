// Bundles src/main.ts into a single CommonJS file that Screeps can run.
import * as esbuild from "esbuild";

const watch = process.argv.includes("--watch");

const options = {
  entryPoints: ["src/main.ts"],
  outfile: "dist/main.js",
  bundle: true,
  format: "cjs",
  platform: "neutral",
  // The Screeps runtime is an older V8; keep syntax conservative.
  target: "es2019",
  // Readable output makes in-game stack traces usable without source maps.
  minify: false,
  sourcemap: false,
  logLevel: "info",
  banner: { js: `// Built ${new Date().toISOString()} - do not edit, see src/` },
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
} else {
  await esbuild.build(options);
}
