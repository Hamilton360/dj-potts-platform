import { ArrowRight, CalendarDays, Disc3, Headphones, Menu, Music2, ShieldCheck, Sparkles, X } from "lucide-react";
import { useState } from "react";

const eventTypes = ["Weddings", "Birthdays", "Private Parties", "School Events", "Clubs & Nightlife", "Corporate Events"];

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <main>
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="site-header">
        <a className="wordmark" href="#"><span className="mark"><Disc3 size={22} /></span><span>DJ <b>POTTS</b><small>YOUR EVENT. YOUR SOUNDTRACK.</small></span></a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X /> : <Menu />}</button>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a href="#experience" onClick={() => setMenuOpen(false)}>Experience</a><a href="#events" onClick={() => setMenuOpen(false)}>Events</a><a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          <a className="nav-cta" href="#booking" onClick={() => setMenuOpen(false)}>Check availability <ArrowRight size={16} /></a>
        </nav>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span /> NEW JERSEY DJ & EVENT ENTERTAINMENT</div>
          <h1>Make it a night<br />they <em>never forget.</em></h1>
          <p className="hero-lede">The right music changes everything. Bring the energy, the atmosphere, and the soundtrack your event deserves.</p>
          <div className="hero-actions"><a className="button button-primary" href="#booking">Plan your event <ArrowRight size={17} /></a><a className="text-link" href="#experience"><span className="play-icon">▶</span> Discover the experience</a></div>
          <div className="hero-proof"><div className="proof-icon"><Headphones size={18}/></div><span><b>Every crowd. Every moment.</b><small>One unforgettable experience.</small></span></div>
        </div>
        <div className="hero-visual" aria-label="DJ performance visual placeholder">
          <div className="visual-glow" /><div className="visual-ring ring-one" /><div className="visual-ring ring-two" />
          <div className="visual-center"><Disc3 size={112} strokeWidth={0.8}/><span>THE<br/>SOUND<br/><b>OF YOUR<br/>NIGHT.</b></span></div>
          <div className="visual-tag tag-top"><span className="live-dot" /> THE ENERGY IS HERE</div><div className="visual-tag tag-bottom"><Music2 size={15}/> SOUND. LIGHTS. MOMENTS.</div>
          <div className="equalizer"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>
        </div>
        <div className="hero-scroll">SCROLL TO EXPLORE <span /></div>
      </section>
      <section className="ticker"><div>{["GOOD MUSIC","BIG ENERGY","UNFORGETTABLE MOMENTS","YOUR NIGHT, YOUR WAY"].map((item) => <span key={item}>{item}<b>✳</b></span>)}</div></section>
      <section className="section intro" id="experience"><div className="section-kicker">01 / THE EXPERIENCE</div><div><h2>More than music.<br/><em>It's your moment.</em></h2><p>From the first song to the final encore, DJ Potts brings a tailored soundtrack and a room full of energy to every celebration. No copy-and-paste playlists. Just the right vibe for your people.</p></div></section>
      <section className="section events" id="events"><div className="section-heading"><div><div className="section-kicker">02 / MADE FOR YOUR MOMENT</div><h2>Whatever you're<br/><em>celebrating.</em></h2></div><p>Every event has its own rhythm. Let's find yours.</p></div><div className="event-grid">{eventTypes.map((event, i) => <article className="event-card" key={event}><span>0{i+1}</span><h3>{event}</h3><ArrowRight size={18}/></article>)}</div></section>
      <section className="feature" id="about"><div className="feature-art"><div className="feature-disc"><Disc3 size={150}/></div><span className="feature-stamp">DJ POTTS<br/>LIVE & LOUD</span></div><div className="feature-copy"><div className="section-kicker">03 / THE DJ POTTS DIFFERENCE</div><h2>Your crowd.<br/><em>Your sound.</em><br/>Your night.</h2><p>Every detail matters: the music, the flow, the transitions, the moments that bring everyone together. Your event gets a personalized approach from planning through the last track.</p><div className="feature-points"><span><ShieldCheck/> Thoughtful planning</span><span><Sparkles/> Crowd-focused energy</span><span><Music2/> A soundtrack made for you</span></div></div></section>
      <section className="booking" id="booking"><div className="booking-orb"><CalendarDays size={54}/></div><div className="section-kicker">04 / LET'S MAKE IT HAPPEN</div><h2>Your date.<br/><em>Our next great night.</em></h2><p>Tell us what you're planning. We'll review the details and put together a custom quote for your event.</p><a className="button button-primary" href="mailto:hello@djpotts.com?subject=DJ%20Potts%20Booking%20Inquiry">Start a booking inquiry <ArrowRight size={17}/></a><small>Booking requests require at least 30 days' notice. Submitting an inquiry does not confirm a booking.</small></section>
      <footer><a className="wordmark" href="#"><span className="mark"><Disc3 size={22}/></span><span>DJ <b>POTTS</b><small>YOUR EVENT. YOUR SOUNDTRACK.</small></span></a><span>NEW JERSEY & SURROUNDING AREAS</span><span>© {new Date().getFullYear()} DJ POTTS</span></footer>
    </main>
  );
}