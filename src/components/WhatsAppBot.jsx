import { useEffect, useRef, useState } from 'react';
import { FaWhatsapp, FaTimes, FaPaperPlane } from 'react-icons/fa';
import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';
import { whatsappLink } from '../data/siteData.js';
import { LogoMark } from './Navbar.jsx';

/*
 * WhatsApp chat bot, following the original site's three steps:
 *   1. "We're here to answer your questions" -> visitor writes or picks a topic
 *   2. Continue on WhatsApp (message pre-filled), or leave a phone number
 *   3. "Thank you! We will contact you as soon as we're available"
 * The bot itself is scripted in the browser; real replies happen on WhatsApp.
 * A number left in step 2 goes to POST /leads/whatsapp (original: lead/saveWpLead).
 */

const TOPICS = [
  {
    label: 'Get a free quote',
    info: 'Sure! Share your subject, word count and deadline, and we will send you a free quote within minutes.',
    message: 'Hi, I would like a free quote for my assignment.',
  },
  {
    label: 'I have an urgent deadline',
    info: 'No problem. We can deliver in as little as 24 hours.',
    message: 'Hi, I have an urgent assignment deadline. Can you help?',
  },
  {
    label: 'Talk to an expert',
    info: 'Our Ph.D. experts are available 24/7.',
    message: 'Hi, I would like to talk to an expert about my assignment.',
  },
  {
    label: 'Current offers',
    info: 'Right now you get 25% off with code INSTANT25, plus an extra 10% with EXTRA10.',
    message: 'Hi, I would like to know about your current offers.',
  },
];

const GREETING = [
  { text: "Hi! We're here to answer your questions." },
  { text: "Send us a message, and we'll reply via WhatsApp. Or pick a topic:", actions: 'topics' },
];
const HANDOFF = 'Tap below to continue on WhatsApp, or leave your number and we will message you.';

const timeNow = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
let nextId = 0;
const makeMessage = (from, text, extra = {}) => ({ id: ++nextId, from, text, time: timeNow(), ...extra });

function PhoneForm({ onSubmit }) {
  return (
    <form className="wa-phone" onSubmit={onSubmit}>
      <select name="code" aria-label="Country code" defaultValue="+44">
        <option>+44</option>
        <option>+1</option>
        <option>+61</option>
        <option>+91</option>
        <option>+971</option>
      </select>
      <input
        name="phone"
        type="tel"
        required
        inputMode="tel"
        pattern="[0-9 ]{7,15}"
        title="7 to 15 digits"
        placeholder="Mobile number"
        aria-label="Mobile number"
        autoComplete="tel-national"
      />
      <button type="submit">Send</button>
    </form>
  );
}

export default function WhatsAppBot({ open, onOpen, onClose }) {
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [unread, setUnread] = useState(true);
  const timers = useRef([]);
  const topicRef = useRef(''); // what the visitor asked about, sent with their number
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // The bot shows "typing...", then posts its lines one after another.
  const botSay = (lines) => {
    setTyping(true);
    lines.forEach((line, i) => {
      const id = setTimeout(() => {
        setMessages((m) => [...m, makeMessage('bot', line.text, line)]);
        if (i === lines.length - 1) setTyping(false);
      }, 700 + i * 650);
      timers.current.push(id);
    });
  };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // On open: greet once, focus the message box, close on Esc.
  useEffect(() => {
    if (!open) return undefined;
    setUnread(false);
    if (messages.length === 0 && !typing) botSay(GREETING);
    inputRef.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        launcherRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Keep the newest message in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, typing, open]);

  const userSays = (text) => setMessages((m) => [...m, makeMessage('user', text)]);

  const pickTopic = (topic) => {
    topicRef.current = topic.message;
    userSays(topic.label);
    botSay([{ text: topic.info }, { text: HANDOFF, actions: 'handoff', waText: topic.message }]);
  };

  const sendDraft = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || typing) return;
    setDraft('');
    topicRef.current = text;
    userSays(text);
    botSay([{ text: 'Thanks for your message!' }, { text: HANDOFF, actions: 'handoff', waText: text }]);
  };

  const askForPhone = () => {
    userSays('Please message me on WhatsApp');
    botSay([{ text: "Please enter your phone number and we'll contact you shortly via WhatsApp!", actions: 'phone' }]);
  };

  const submitPhone = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const countryCode = form.elements.code.value;
    const phone = form.elements.phone.value.trim();
    userSays(`${countryCode} ${phone}`);
    setTyping(true);
    try {
      const res = await api.leads.whatsapp({ countryCode, phone, message: topicRef.current });
      botSay([{ text: res.message, actions: 'restart' }]);
    } catch (err) {
      botSay([{ text: errorMessage(err, 'Sorry, that did not go through. Please check the number and try again.'), actions: 'phone' }]);
    }
  };

  const restart = () => {
    setMessages([]);
    botSay(GREETING);
  };

  const lastId = messages.length ? messages[messages.length - 1].id : null;

  const renderActions = (m) => {
    if (m.id !== lastId || typing) return null; // only the latest message is interactive
    switch (m.actions) {
      case 'topics':
        return (
          <div className="wa-actions">
            {TOPICS.map((t) => (
              <button key={t.label} type="button" className="wa-chip" onClick={() => pickTopic(t)}>
                {t.label}
              </button>
            ))}
          </div>
        );
      case 'handoff':
        return (
          <div className="wa-actions">
            <a className="wa-cta" href={whatsappLink(m.waText)} target="_blank" rel="noreferrer">
              <FaWhatsapp /> Continue on WhatsApp
            </a>
            <button type="button" className="wa-chip" onClick={askForPhone}>
              Leave my number
            </button>
          </div>
        );
      case 'phone':
        return <PhoneForm onSubmit={submitPhone} />;
      case 'restart':
        return (
          <div className="wa-actions">
            <button type="button" className="wa-chip" onClick={restart}>
              Start a new chat
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        className="wa-launcher"
        onClick={open ? onClose : onOpen}
        aria-label={open ? 'Close WhatsApp chat' : 'Chat with us on WhatsApp'}
        aria-expanded={open}
        aria-controls="wa-bot"
      >
        <FaWhatsapp />
        {open && (
          <span className="wa-launcher-x" aria-hidden="true">
            <FaTimes />
          </span>
        )}
        {unread && !open && (
          <span className="wa-badge" aria-hidden="true">
            1
          </span>
        )}
      </button>

      {open && (
        <section id="wa-bot" className="wa-window" role="dialog" aria-label="WhatsApp chat">
          <header className="wa-head">
            <span className="wa-avatar" aria-hidden="true"><LogoMark /></span>
            <div className="wa-id">
              <strong>Assignment Help</strong>
              <small>
                <i className="wa-dot" aria-hidden="true" /> Online · replies in minutes
              </small>
            </div>
            <button type="button" className="wa-close" onClick={onClose} aria-label="Close chat">
              <FaTimes />
            </button>
          </header>

          <div className="wa-log" ref={logRef} role="log" aria-live="polite">
            <p className="wa-note">Automated assistant. A real expert replies on WhatsApp.</p>
            {messages.map((m) => (
              <div key={m.id} className={`wa-msg ${m.from}`}>
                <div className="wa-bubble">
                  {m.text}
                  <time>{m.time}</time>
                </div>
                {renderActions(m)}
              </div>
            ))}
            {typing && (
              <div className="wa-msg bot">
                <div className="wa-bubble wa-typing" aria-label="Typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
          </div>

          <form className="wa-input" onSubmit={sendDraft}>
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type a message"
              aria-label="Type a message"
              maxLength={500}
            />
            <button type="submit" disabled={!draft.trim() || typing} aria-label="Send message">
              <FaPaperPlane />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
