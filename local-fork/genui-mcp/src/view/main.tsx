import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { PluginTheme } from "@getpaseo/plugin";
import { SpecBlockView } from "paseo-plugin-genui/client/live-ui";
import { queueOf, subscribeQueues } from "paseo-plugin-genui/client/reply-queue";
import { composeReply } from "paseo-plugin-genui/shared/logic/reply";
import {
  AGENT_ID,
  cardKey,
  isRecord,
  parseCardPayload,
  parseCardPreload,
  type CardPayload,
} from "../shared/card";
import { sendMessage, startBridge, updateModelContext } from "./bridge";
import { setPreload } from "./rpc-client";

const theme: PluginTheme = {
  colors: {
    surface0: "var(--genui-surface0)",
    surface1: "var(--genui-surface1)",
    surface2: "var(--genui-surface2)",
    border: "var(--genui-border)",
    foreground: "var(--genui-foreground)",
    foregroundMuted: "var(--genui-foregroundMuted)",
    accent: "var(--genui-accent)",
    accentForeground: "var(--genui-accentForeground)",
    statusSuccess: "var(--genui-statusSuccess)",
    statusWarning: "var(--genui-statusWarning)",
    statusDanger: "var(--genui-statusDanger)",
  },
};

function queueText(): string | null {
  const text = composeReply(
    queueOf(AGENT_ID).map((item) => item.text),
    null,
  );
  return text === "" ? null : text;
}

function App() {
  const [card, setCard] = useState<CardPayload | null>(null);

  useEffect(() => {
    const stopBridge = startBridge((params) => {
      if (!isRecord(params)) return;
      const payload = parseCardPayload(params.structuredContent);
      if (payload === null) return;
      setPreload(
        parseCardPreload(isRecord(params._meta) ? params._meta["t3-genui/preload"] : undefined),
      );
      setCard(payload);
    });
    const stopQueue = subscribeQueues(() => void updateModelContext(queueText()));
    return () => {
      stopQueue();
      stopBridge();
    };
  }, []);

  if (card === null) return null;
  const key = cardKey(card.spec);
  return (
    <div key={key} className="genui-enter">
      <div className="genui-card">
        <SpecBlockView
          code={card.spec}
          complete
          stateKey={key}
          scope={{ agentId: AGENT_ID }}
          send={sendMessage}
          openFile={null}
          playAudio={null}
          theme={theme}
          compact={false}
          platform="web"
        />
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root === null) throw new Error("genui: #root is missing");
createRoot(root).render(<App />);
