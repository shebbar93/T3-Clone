import { useGT } from "gt-react";

import { GlassToolbar } from "./GlassControls";

export function GlassSelectionToolbar({
  tooLong,
  onCite,
  onAskInSideChat,
  onRead,
}: {
  tooLong: boolean;
  onCite: (() => void) | undefined;
  onAskInSideChat: (() => void) | undefined;
  onRead: (() => void) | undefined;
}) {
  const gt = useGT();
  const cite = tooLong
    ? gt`Shorten selection`
    : gt({ context: "verb, button that quotes the selected text" })`Cite`;
  return (
    <GlassToolbar
      label={gt`Selection actions`}
      items={[
        [
          ...(onCite ? [{ label: cite, disabled: tooLong, onSelect: onCite }] : []),
          ...(onAskInSideChat
            ? [{ label: gt`Ask in side chat`, disabled: tooLong, onSelect: onAskInSideChat }]
            : []),
          ...(onRead ? [{ label: gt`Read from here`, onSelect: onRead }] : []),
        ],
      ]}
    />
  );
}
