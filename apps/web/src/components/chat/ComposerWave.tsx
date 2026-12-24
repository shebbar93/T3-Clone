const STRIPS = [
  "left",
  "top",
  "right-2",
  "right-1",
  "bottom-5",
  "bottom-4",
  "bottom-3",
  "bottom-2",
  "bottom-1",
];

export const composerWave = (
  <div data-slot="composer-wave" aria-hidden="true" className="hidden z-20!">
    {STRIPS.map((strip) => (
      <span key={strip} data-strip={strip}>
        <i />
      </span>
    ))}
  </div>
);
