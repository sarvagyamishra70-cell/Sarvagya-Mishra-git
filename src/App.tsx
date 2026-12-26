/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { type CSSProperties, type MouseEvent, useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Columns3,
  ExternalLink,
  Globe,
  ShoppingBag,
} from 'lucide-react';
import { CardCoverFlow } from './components/cards/CardCoverFlow';
import { FocusBlur } from './components/FocusBlur';
import { ArtHallway3D } from './components/hallway/ArtHallway3D';
import { Lightbox } from './components/Lightbox';
import { PhoneShowcase } from './components/PhoneShowcase';
import { RubiksCube } from './components/RubiksCube';
import { SketchBook } from './components/SketchBook';
import {
  type ArtCategory,
  ARTWORKS,
  FEATURED_WEBSITE,
  INTERESTS,
  PERSONAL_TRAITS,
  PHONE_PROJECTS,
  PORTRAIT_IMAGE,
  SKILLS,
  TECH_PROJECTS,
} from './data/portfolio';

const FIRST_NAME = 'Sarvagya'.split('');
const LAST_NAME = 'Mishra'.split('');

const FILTERS: { id: ArtCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sketch', label: 'Sketches' },
  { id: 'pyro', label: 'Pyrography' },
];

const STUDIO_OFFERINGS = [
  {
    id: 'online-shop',
    title: 'Online Shop',
    description: 'Show and sell your products online.',
    Icon: ShoppingBag,
  },
  {
    id: 'business-website',
    title: 'Business Website',
    description: 'Help customers find and contact you.',
    Icon: Building2,
  },
  {
    id: 'portfolio',
    title: 'Portfolio',
    description: 'Showcase your work professionally.',
    Icon: Briefcase,
  },
];

export default function App() {
  const [filter, setFilter] = useState<ArtCategory>('all');
  const [artView, setArtView] = useState<'sketchbook' | 'coverflow' | 'grid'>('sketchbook');
  const [hallwayOpen, setHallwayOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string | null; caption: string }>({
    src: null,
    caption: '',
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('on');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleCardMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - rect.top}px`);
  };

  const visibleArtworks =
    filter === 'all' ? ARTWORKS : ARTWORKS.filter((item) => item.category === filter);

  return (
    <>
      <nav className="portfolio-nav">
        <b>S. Mishra</b>
        <div className="links">
          <a href="#about">About</a>
          <a href="#art">Art</a>
          <a href="#tech">Tech</a>
          <a href="#interests">Interests</a>
          <a href="#contact">Contact</a>
        </div>
      </nav>

      <section className="portfolio-section hero" id="top">
        <div className="blob" />
        <RubiksCube />
        <span className="tag">Artist · Creative Thinker · Tech Enthusiast</span>
        <h1 aria-label="Sarvagya Mishra">
          {FIRST_NAME.map((ch, idx) => (
            <span
              key={`first-${idx}`}
              className="ltr"
              aria-hidden="true"
              style={{ '--i': idx } as CSSProperties}
            >
              {ch}
            </span>
          ))}
          <br />
          <em>
            {LAST_NAME.map((ch, idx) => (
              <span
                key={`last-${idx}`}
                className="ltr"
                aria-hidden="true"
                style={{ '--i': idx + FIRST_NAME.length } as CSSProperties}
              >
                {ch}
              </span>
            ))}
          </em>
        </h1>
        <p>
          Exploring the intersection of art, creativity and technology — one sketch, one
          burn-mark and one idea at a time.
        </p>
        <div className="btns">
          <a className="btn fill" href="#art">
            See my art
          </a>
          <a className="btn" href="#tech">
            My experiments
          </a>
        </div>
      </section>

      <section className="portfolio-section" id="about">
        <div className="about">
          <div className="reveal">
            <img
              className="me"
              src={PORTRAIT_IMAGE}
              alt="Portrait of Sarvagya Mishra"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="reveal">
            <span className="tag">01 — Who I am</span>
            <h2>Not limited to one field.</h2>
            <p>
              I'm from Chhattisgarh, India — a student, artist and technology enthusiast. I love
              traditional art and modern technology equally, and I learn best by experimenting and
              building things myself.
            </p>
            <p>
              I'm currently pursuing my B.A. at Pt. Sundarlal Sharma Open University. I'm a
              fresher, and I'm always improving my knowledge and skills. I believe creativity
              isn't tied to one skill or profession.
            </p>
            <div className="chips">
              {PERSONAL_TRAITS.map((trait) => (
                <span key={trait} className="chip">
                  {trait}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="portfolio-section" id="art">
        <div className="reveal">
          <span className="tag">02 — Artistic journey</span>
          <h2>Graphite, wood &amp; fire.</h2>
          <p className="art-intro">
            Pencil sketching, realistic portraits and pyrography (wood-burning art) are where my
            creative side lives.
          </p>
          <div className="art-toolbar">
            <div className="filters">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={filter === f.id ? 'act' : undefined}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="art-toolbar-right">
              <div className="view-toggle" role="group" aria-label="Gallery view">
                <button
                  type="button"
                  className={artView === 'sketchbook' ? 'act' : undefined}
                  onClick={() => setArtView('sketchbook')}
                >
                  SketchBook
                </button>
                <button
                  type="button"
                  className={artView === 'coverflow' ? 'act' : undefined}
                  onClick={() => setArtView('coverflow')}
                >
                  Cover Flow
                </button>
                <button
                  type="button"
                  className={artView === 'grid' ? 'act' : undefined}
                  onClick={() => setArtView('grid')}
                >
                  Grid
                </button>
              </div>
              <button
                type="button"
                className="hallway-launch-btn"
                onClick={() => setHallwayOpen(true)}
                aria-label="Enter 3D Sketch Hallway"
              >
                <Columns3 size={15} aria-hidden="true" />
                <span>3D Hallway</span>
              </button>
            </div>
          </div>
          {artView === 'sketchbook' ? (
            <SketchBook
              items={visibleArtworks}
              onSelect={(item) => setLightbox({ src: item.src, caption: item.title })}
              onOpenHallway={() => setHallwayOpen(true)}
            />
          ) : artView === 'coverflow' ? (
            <CardCoverFlow
              items={visibleArtworks}
              hovered={true}
              onSelect={(item) => setLightbox({ src: item.src, caption: item.title })}
            />
          ) : (
            <div className="gallery">
              {visibleArtworks.map((item) => (
                <div
                  key={item.id}
                  className="art"
                  role="button"
                  tabIndex={0}
                  onClick={() => setLightbox({ src: item.src, caption: item.title })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setLightbox({ src: item.src, caption: item.title });
                    }
                  }}
                >
                  <img
                    loading="lazy"
                    src={item.src}
                    alt={`${item.title} by Sarvagya`}
                    referrerPolicy="no-referrer"
                  />
                  <em>{item.title}</em>
                </div>
              ))}
            </div>
          )}
          <p className="note">
            Tap any piece to view it larger. More on Instagram:{' '}
            <a href="https://instagram.com/sarvagya.artworks" target="_blank" rel="noreferrer">
              @sarvagya.artworks
            </a>
          </p>
        </div>
      </section>

      <section className="portfolio-section" id="tech">
        <div className="reveal">
          <span className="tag">03 — Technology experiments</span>
          <h2>Ideas turned into apps &amp; sites.</h2>
          <p className="tech-intro">
            I experiment with AI-powered development tools to turn ideas into working websites,
            apps and games. These are personal learning projects.
          </p>
          <PhoneShowcase
            projects={PHONE_PROJECTS}
            onEnlarge={(src, caption) => setLightbox({ src, caption })}
          />
          <div className="cards">
            {TECH_PROJECTS.map((project) => (
              <div
                key={project.id}
                className="card"
                onMouseMove={handleCardMouseMove}
              >
                <span className="badge">{project.badge}</span>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <img
                  className="shot"
                  src={project.image}
                  alt={project.imageAlt}
                  referrerPolicy="no-referrer"
                  onClick={() =>
                    setLightbox({ src: project.image, caption: project.imageAlt })
                  }
                />
              </div>
            ))}
          </div>

          <div className="web-feature-card">
            <div className="web-feature-copy">
              <span className="badge">{FEATURED_WEBSITE.badge}</span>
              <h3>{FEATURED_WEBSITE.title}</h3>
              <p>{FEATURED_WEBSITE.description}</p>
              <div className="web-feature-actions">
                <a
                  className="web-action-btn web-action-primary"
                  href={FEATURED_WEBSITE.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>Visit Nagari Mart</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              </div>
            </div>

            <a
              className="web-link-tile"
              href={FEATURED_WEBSITE.url}
              target="_blank"
              rel="noreferrer"
              aria-label="Open Nagari Mart website in a new tab"
            >
              <div className="web-link-tile-top">
                <span className="web-url-pill">
                  <Globe size={13} aria-hidden="true" />
                  <span>{FEATURED_WEBSITE.hostname}</span>
                </span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </div>
              <div className="web-link-tile-center">
                <strong>{FEATURED_WEBSITE.title}</strong>
                <span>Local food &amp; grocery delivery</span>
              </div>
              <div className="web-link-tile-foot">
                <span>Open live website</span>
                <span>↗</span>
              </div>
            </a>
          </div>
        </div>
      </section>

      <section className="portfolio-section" id="studio">
        <div className="reveal">
          <span className="tag">Go Online Studio</span>
          <h2 className="studio-heading">Take your business online</h2>
          <p className="studio-intro">
            I build online shops, business websites and portfolios for clients.
          </p>
          <div className="studio-grid">
            {STUDIO_OFFERINGS.map(({ id, title, description, Icon }) => (
              <div key={id} className="studio-card" onMouseMove={handleCardMouseMove}>
                <div className="studio-icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={1.7} />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
          <div className="studio-cta">
            <a className="btn fill studio-btn" href="/get-website.html">
              <span>Create your website</span>
              <ArrowRight size={16} aria-hidden="true" />
            </a>
            <p className="studio-note">Try a free demo or send full project details.</p>
          </div>
        </div>
      </section>

      <section className="portfolio-section" id="interests">
        <div className="reveal">
          <span className="tag">04 — Beyond the work</span>
          <h2>What I love.</h2>
          <div className="interests">
            {INTERESTS.map((interest) => (
              <span key={interest}>{interest}</span>
            ))}
          </div>
          <h3 className="skills-heading">Honest skill list</h3>
          <div className="chips">
            {SKILLS.map((skill) => (
              <span key={skill} className="chip">
                {skill}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="portfolio-section contact" id="contact">
        <div className="reveal">
          <span className="tag">05 — Say hello</span>
          <h2>Let's connect.</h2>
          <p>
            Collaboration, feedback or just a chat about art and tech — I'd love to hear from
            you.
          </p>
          <FocusBlur />
          <div className="btns">
            <a className="btn" href="#contact">
              Email — add address
            </a>
          </div>
        </div>
      </section>

      {hallwayOpen && (
        <ArtHallway3D
          items={ARTWORKS}
          suspended={Boolean(lightbox.src)}
          onClose={() => setHallwayOpen(false)}
          onSelectArtwork={(item) => setLightbox({ src: item.src, caption: item.title })}
        />
      )}

      <Lightbox
        src={lightbox.src}
        caption={lightbox.caption}
        onClose={() => setLightbox({ src: null, caption: '' })}
      />

      <footer className="portfolio-footer">
        © Sarvagya Mishra · An artist, creative thinker and technology enthusiast.
      </footer>
    </>
  );
}
