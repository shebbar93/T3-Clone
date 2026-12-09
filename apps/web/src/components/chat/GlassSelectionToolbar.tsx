import { useGT } from "gt-react";
import { MessagesSquareIcon, QuoteIcon, Volume2Icon } from "lucide-react";

import { GlassToolbar } from "./GlassControls";

const citeIcon = <QuoteIcon aria-hidden="true" />;
const askIcon = <MessagesSquareIcon aria-hidden="true" />;
const readIcon = <Volume2Icon aria-hidden="true" />;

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
          ...(onCite ? [{ label: cite, icon: citeIcon, disabled: tooLong, onSelect: onCite }] : []),
          ...(onAskInSideChat
            ? [
                {
                  label: gt`Ask in side chat`,
                  icon: askIcon,
                  disabled: tooLong,
                  onSelect: onAskInSideChat,
                },
              ]
            : []),
          ...(onRead ? [{ label: gt`Read from here`, icon: readIcon, onSelect: onRead }] : []),
        ],
      ]}
    />
  );
}
