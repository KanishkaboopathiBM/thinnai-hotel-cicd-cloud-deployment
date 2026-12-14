import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Booking from './Booking';
import { HERO, ROOMS } from './data';
import Admin from './Admin';
import './styles.css';

const LINKS = [['about', 'Our house'], ['rooms', 'Rooms'], ['book', 'Book'], ['contact', 'Contact']];

function App() {
  const [open, setOpen] = useState(false);
  const [room, setRoom] = useState('courtyard');
  return (
    <>
      <header>
        <a className="brand" href="#top">Thinnai</a>
        <button className="menu" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
        <nav className={open ? 'open' : ''}>{LINKS.map(([id, t]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{t}</a>)}</nav>
      </header>
      <main id="top">
        <div className="hero" style={{ backgroundImage: `linear-gradient(#0b2a2566,#0b2a25cc),url(${HERO})` }}>
          <h1>Come sit on the thinnai</h1>
          <p>Heritage stays in Chennai, where every arrival begins on a shaded veranda.</p>
          <a className="button" href="#book">Check your dates</a>
        </div>
        <div className="tiles" aria-hidden="true" />
        <section id="about">
          <h2>Our house</h2>
          <p>A thinnai is the raised veranda of a traditional Tamil home, kept open for neighbours and travellers. Our hotels follow that custom: courtyards that catch the sea breeze, teak pillars, hand-made floor tiles and meals served on banana leaf.</p>
        </section>
        <section id="rooms">
          <h2>Rooms and suites</h2>
          <div className="rooms">{ROOMS.map((r) => (
            <article key={r.id}>
              <img src={r.image} alt={r.name} loading="lazy" />
              <h3>{r.name}</h3>
              <p>{r.text}</p>
              <p className="price">₹{r.price.toLocaleString('en-IN')} per night, up to {r.guests} guests</p>
              <details><summary>Room details</summary><ul>{r.details.map((d) => <li key={d}>{d}</li>)}</ul></details>
              <a className="button" href="#book" onClick={() => setRoom(r.id)}>Enquire</a>
            </article>
          ))}</div>
        </section>
        <section id="book">
          <h2>Booking enquiry</h2>
          <p>Send your dates and guest details. An enquiry does not charge you or confirm a room.</p>
          <Booking room={room} setRoom={setRoom} />
        </section>
        <section id="contact">
          <h2>Contact and location</h2>
          <p>Mylapore, Chennai 600004, Tamil Nadu. Check-in from 2 pm, check-out by 11 am.</p>
          <p><a href="mailto:stay@thinnai.example">kanishkasiet21@gmail.com</a><br /><a href="https://www.google.com/maps/search/?api=1&query=Mylapore+Chennai" target="_blank" rel="noreferrer">Open Mylapore in Google Maps</a></p>
        </section>
      </main>
      <div className="tiles" aria-hidden="true" />
      <footer>Thinnai Heritage Hotels is a fictional business created for a student project.</footer>
    </>
  );
}
createRoot(document.getElementById('root')).render(<StrictMode>{location.pathname.startsWith('/admin') ? <Admin /> : <App />}</StrictMode>);
