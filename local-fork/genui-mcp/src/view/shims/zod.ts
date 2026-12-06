const schema: () => unknown = new Proxy(function stub() {}, {
  get: () => schema,
  apply: () => schema,
});

export const z = schema;
export default schema;
