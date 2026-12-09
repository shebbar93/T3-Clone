import { plugin } from "bun";

plugin({
  name: "vite-url-stub",
  setup(build) {
    build.onLoad({ filter: /\?url$/ }, () => ({ contents: 'export default "";', loader: "js" }));
  },
});
