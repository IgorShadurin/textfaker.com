import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import { domToPng } from "modern-screenshot";
import { TextMessagePreview } from "@/components/text-message-preview";

const site = document.documentElement.dataset.site || location.origin;
const app =
  window.parent === window
    ? null
    : new App({ name: "TextFaker", version: "1.0.0" }, {});
type Message = {
  text: string;
  direction: "sent" | "received";
  timestamp?: string;
};
type Draft = { recipient: string; messages: Message[] };
const initial: Draft = {
  recipient: "Alex",
  messages: [
    { text: "Same café at ten?", direction: "received", timestamp: "9:41" },
    {
      text: "Yes! I'll bring the sketchbook.",
      direction: "sent",
      timestamp: "9:42",
    },
  ],
};
async function access(exportId?: string) {
  if (app) {
    const result = await app.callServerTool({
      name: exportId ? "save_conversation_image" : "conversation_access",
      arguments: exportId ? { exportId } : {},
    });
    if (result.isError || !result.structuredContent)
      throw new Error("Reconnect to TextFaker and try again.");
    return result.structuredContent;
  }
  const response = await fetch(
    "/api/tools/access/" + (exportId ? "record" : "status"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(exportId ? { "idempotency-key": exportId } : {}),
      },
      body: JSON.stringify({ toolSlug: "fake-text-message" }),
    },
  );
  if (!response.ok)
    throw new Error("Could not check export access. Try again.");
  return await response.json();
}

function Editor() {
  const [draft, setDraft] = useState(initial);
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [manage, setManage] = useState("");
  const preview = useRef<HTMLDivElement>(null);
  const attempt = useRef<{ draft: string; id: string } | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    async function refresh() {
      try {
        const r = await access();
        setStatus(r.unlimited || r.hasLifetimeAccess ? "unlimited" : r.access);
      } catch {
        setNotice("Export access is unavailable. Try again when connected.");
      }
    }
    if (app) {
      app.ontoolresult = async (result) => {
        const next = result.structuredContent as Draft | undefined;
        if (
          !next ||
          typeof next.recipient !== "string" ||
          !Array.isArray(next.messages)
        )
          return;
        setDraft(next);
        const link = result._meta?.manageUrl;
        if (
          typeof link === "string" &&
          link.startsWith(site + "/oauth/connections?id=")
        )
          setManage(link);
      };
      void app
        .connect()
        .then(refresh)
        .catch(() => setNotice("Could not connect to the chat host."));
    } else void refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  function update(index: number, fields: Partial<Message>) {
    setDraft((old) => ({
      ...old,
      messages: old.messages.map((row, i) =>
        i === index ? { ...row, ...fields } : row,
      ),
    }));
  }
  async function save() {
    if (!preview.current || lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      const png = await domToPng(preview.current, {
        width: 384,
        height: 835,
        scale: 2,
        style: { boxShadow: "none", borderRadius: "0" },
      });
      const key = JSON.stringify(draft);
      if (attempt.current?.draft !== key)
        attempt.current = {
          draft: key,
          id: Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
            byte.toString(16).padStart(2, "0"),
          ).join(""),
        };
      const result = await access(attempt.current.id);
      if (typeof result.authorized !== "boolean")
        throw new Error("Could not authorize this export.");
      setStatus(result.access);
      if (!result.authorized) return;
      if (app?.getHostCapabilities()?.downloadFile) {
        const handoff = await app.downloadFile({
          contents: [
            {
              type: "resource",
              resource: {
                uri: "file:///conversation.png",
                mimeType: "image/png",
                blob: png.split(",")[1],
              },
            },
          ],
        });
        if (handoff.isError)
          throw new Error("Download cancelled. You can retry.");
      } else {
        const a = document.createElement("a");
        a.href = png;
        a.download = "conversation.png";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setNotice("PNG ready.");
      attempt.current = null;
    } catch (e) {
      setNotice(
        e instanceof Error ? e.message : "Could not export. Try again.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function visit(url: string) {
    if (app)
      void app
        .openLink({ url })
        .catch(() => setNotice("Open TextFaker in your browser."));
    else window.open(url, "_blank", "noopener");
  }
  return (
    <main className="editor">
      <section className="stage" aria-label="Conversation preview">
        <div className="device">
          <TextMessagePreview
            mode="light"
            deviceTime="9:41"
            connectionType="WiFi"
            carrier=""
            recipientName={draft.recipient}
            recipientAvatar={null}
            messages={draft.messages.map((row, i) => ({
              id: String(i),
              text: row.text,
              timestamp: row.timestamp || "",
              isSent: row.direction === "sent",
            }))}
            isDownloading={false}
            onDownload={() => void save()}
            previewRef={preview}
            showWrapper={false}
            showDownloadButton={false}
          />
        </div>
      </section>
      <section className="controls">
        <h1>Conversation editor</h1>
        <label>
          Contact
          <input
            maxLength={64}
            value={draft.recipient}
            onChange={(e) => setDraft({ ...draft, recipient: e.target.value })}
            dir="auto"
          />
        </label>
        <div className="rows">
          {draft.messages.map((row, i) => (
            <fieldset key={i}>
              <legend>Message {i + 1}</legend>
              <div className="options">
                <select
                  aria-label={"Direction of message " + (i + 1)}
                  value={row.direction}
                  onChange={(e) =>
                    update(i, {
                      direction: e.target.value as Message["direction"],
                    })
                  }
                >
                  <option value="received">Received</option>
                  <option value="sent">Sent</option>
                </select>
                <input
                  aria-label={"Time of message " + (i + 1)}
                  maxLength={24}
                  placeholder="Time"
                  value={row.timestamp || ""}
                  onChange={(e) => update(i, { timestamp: e.target.value })}
                />
                <button
                  aria-label={"Remove message " + (i + 1)}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      messages: draft.messages.filter(
                        (_, index) => index !== i,
                      ),
                    })
                  }
                >
                  ×
                </button>
              </div>
              <textarea
                aria-label={"Message " + (i + 1)}
                maxLength={500}
                dir="auto"
                value={row.text}
                onChange={(e) => update(i, { text: e.target.value })}
              />
            </fieldset>
          ))}
        </div>
        <div className="actions">
          <button
            disabled={draft.messages.length >= 24}
            onClick={() =>
              setDraft({
                ...draft,
                messages: [
                  ...draft.messages,
                  { text: "", direction: "received" },
                ],
              })
            }
          >
            Add message
          </button>
          <button
            className="primary"
            disabled={
              busy ||
              !draft.recipient.trim() ||
              !draft.messages.length ||
              draft.messages.some((m) => !m.text.trim())
            }
            onClick={() => void save()}
          >
            {busy ? "Preparing…" : "Save PNG"}
          </button>
        </div>
        <div role="status">
          {notice}
          {status === "needs_login" && (
            <p>Guest export used. Sign in to use your account allowance.</p>
          )}
          {status === "needs_payment" && (
            <p>Your free account export has been used.</p>
          )}
        </div>
        {(manage || status.startsWith("needs_")) && (
          <button
            className="account"
            onClick={() => visit(manage || site + "/chat#access")}
          >
            {manage ? "Manage connection" : "Manage access"}
          </button>
        )}
      </section>
    </main>
  );
}
createRoot(document.getElementById("studio")!).render(<Editor />);
