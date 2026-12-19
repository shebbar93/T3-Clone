type OnLoad = (
  options: { filter: RegExp },
  load: (args: { path: string }) => { contents: string; loader: "js" },
) => void;
declare const Bun: {
  plugin(plugin: { name: string; setup(build: { onLoad: OnLoad }): void }): void;
};

Bun.plugin({
  name: "vite-url-stub",
  setup(build) {
    build.onLoad({ filter: /\?url$/ }, () => ({ contents: 'export default "";', loader: "js" }));
    // Bun picks the server build of gt-react, which lacks client exports such as getLocale.
    build.onLoad({ filter: /\/gt-react\/dist\/index\.server\.mjs$/ }, (args) => ({
      contents: `export * from ${JSON.stringify(args.path.replace(/index\.server\.mjs$/, "index.client.mjs"))};`,
      loader: "js",
    }));
  },
});
