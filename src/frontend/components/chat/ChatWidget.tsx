"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import FishBusy from "@/frontend/components/ui/FishBusy";
import { JINN_NAME, MESSAGE_MAX } from "@/shared/rules/jinn";

interface Source { id: string; title: string; url: string }
interface Msg { from: "me" | "jinn"; text: string; sources?: Source[] }

const SUGGESTIONS = ["Is mutton in stock?", "What delivery slots are available?", "Where is my order?", "Suggest a chicken recipe", "I need help with an order"];

const REF = /(\[(?:(?:FAQ|PRD|ORD|TKT|POL|SLT|RCP)-\d+|CAT-[A-Z]+)\])/g;
const KIND: Record<string, string> = { ORD: "Your order", TKT: "Your ticket", FAQ: "FAQ", PRD: "Product", CAT: "Product list", RCP: "Recipes", SLT: "Delivery slots", POL: "Policy page" };

/** The reply without the [FAQ-12]-style markers, and the sources it relied on in order of first mention. Markers not backed by a source are dropped. */
function withRefs(text: string, sources: Source[] = []) {
  const order: Source[] = [];
  const body = text.split(REF).map((part) => {
    const m = /^\[((?:FAQ|PRD|ORD|TKT|POL|SLT|RCP)-\d+|CAT-[A-Z]+)\]$/.exec(part);
    if (!m) return part;
    const s = sources.find((x) => x.id === m[1]);
    if (s && !order.includes(s)) order.push(s);
    return m[1].startsWith("TKT-") ? m[1] : ""; // a ticket number is part of the sentence, so it stays in the text
  }).join("").replace(/[ \t]+([.,;!?।])/g, "$1").replace(/[ \t]{2,}/g, " ").replace(/[ \t]+\n/g, "\n");
  return { body, order };
}

function JinnText({ text, sources }: { text: string; sources?: Source[] }) {
  const { body, order } = withRefs(text, sources);
  return (
    <>
      <span style={{ whiteSpace: "pre-wrap" }}>{body}</span>
      {order.length > 0 && (
        <span className="srclist"><span className="srchead">For more info</span>
          <span className="srcrow">{order.map((s) => (
            <Link key={s.id} href={s.url} className="srccard">
              <span className="srckind">{KIND[s.id.split("-")[0]] ?? "Source"}</span>
              <span className="srctitle">{s.title}<span aria-hidden="true"> ↗</span></span>
            </Link>
          ))}</span>
        </span>
      )}
    </>
  );
}

/** The chat button and window for Jinn, the support assistant (D-104). Logged-in customers only unless guest chat is on. */
export default function ChatWidget({ needsLogin, firstName }: { needsLogin: boolean; firstName: string | null }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [session, setSession] = useState<number | undefined>();
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [msgs, busy]);

  function close() { setOpen(false); button.current?.focus(); }

  async function send(message: string) {
    const m = message.trim();
    if (!m || busy) return;
    setErr(null);
    setText("");
    setMsgs((x) => [...x, { from: "me", text: m }]);
    setBusy(true);
    const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: m, sessionId: session }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res || !res.ok) { setErr(data?.error ?? "I couldn't reach the server. Please check your connection and try again."); return; }
    if (data.sessionId) setSession(data.sessionId);
    setMsgs((x) => [...x, { from: "jinn", text: data.reply, sources: data.sources }]);
  }

  return (
    <>
      <button ref={button} type="button" className="chatbtn" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span aria-hidden="true">💬</span> Ask {JINN_NAME}
      </button>
      {open && (
        <section className="chatwin" role="dialog" aria-label={`Chat with ${JINN_NAME}`} onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <header className="chathead">
            <b>{JINN_NAME}</b> <span className="muted">FreshCatch support</span>
            <button type="button" className="linkbtn" onClick={close} aria-label="Close chat">Close</button>
          </header>
          {needsLogin ? (
            <div className="chatbody"><p><Link href="/login?next=/" className="lk">Log in</Link> to chat with {JINN_NAME}. You can ask about products, stock, delivery, payments and your orders.</p></div>
          ) : (
            <>
              <div className="chatbody" ref={log} role="log" aria-live="polite" aria-label="Conversation">
                {msgs.length === 0 && (
                  <>
                    <p className="jmsg">Namaste{firstName ? `, ${firstName}` : ""}! 🙏 Welcome to FreshCatch. I&apos;m {JINN_NAME}, and it&apos;s lovely to have you here. I can check today&apos;s stock, explain delivery slots and payments, suggest recipes, look up your orders, and pass any problem to our support team. You can write to me in English, हिन्दी or Hinglish. How can I help you today?</p>
                    <ul className="chatsug" aria-label="Suggested questions">{SUGGESTIONS.map((s) => <li key={s}><button type="button" className="chip" onClick={() => void send(s)}>{s}</button></li>)}</ul>
                  </>
                )}
                {msgs.map((m, i) => <p key={i} className={m.from === "me" ? "mmsg" : "jmsg"}>{m.from === "jinn" ? <JinnText text={m.text} sources={m.sources} /> : m.text}</p>)}
                {busy && <p className="jmsg"><FishBusy label={`${JINN_NAME} is thinking...`} /></p>}
              </div>
              <div role="alert">{err && <p className="status error" style={{ margin: "0 12px 8px" }}>{err}</p>}</div>
              <form className="chatform" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
                <label htmlFor="chat-in" className="visually-hidden">Your message</label>
                <input id="chat-in" ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={MESSAGE_MAX} placeholder="Type your question" autoComplete="off" />
                <button type="submit" className="btn" disabled={busy || !text.trim()}>Send</button>
              </form>
            </>
          )}
        </section>
      )}
    </>
  );
}
