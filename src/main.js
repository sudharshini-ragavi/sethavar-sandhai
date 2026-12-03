import './style.css';
import { createMarketScene } from './market3d.js';

const crafts = [
  {
    id: 'potter',
    icon: '🏺',
    name: "The Potter's Corner",
    subtitle: 'The art of shaping earth',
    description:
      'Discover how skilled hands transform ordinary clay into beautiful pots, vessels and everyday objects.',
    skills: ['Clay preparation', 'Potter’s wheel', 'Traditional firing'],
    story:
      'Every pot begins with a handful of earth. Through patience, skill and generations of knowledge, the potter gives clay a new purpose.',
  },
  {
    id: 'weaver',
    icon: '🧶',
    name: "The Weaver's Courtyard",
    subtitle: 'Stories woven into every thread',
    description:
      'Explore traditional weaving, natural materials, patterns and the knowledge behind handmade creations.',
    skills: ['Thread preparation', 'Traditional looms', 'Pattern weaving'],
    story:
      'A single thread may seem ordinary, but thousands of carefully woven threads can carry the identity and history of a community.',
  },
  {
    id: 'blacksmith',
    icon: '⚒️',
    name: "The Blacksmith's Forge",
    subtitle: 'Where fire meets craftsmanship',
    description:
      'Enter the world of traditional metalworking and discover the tools and techniques used by blacksmiths.',
    skills: ['Metal heating', 'Hammering techniques', 'Tool making'],
    story:
      'With fire, anvil and hammer, blacksmiths have shaped useful objects for generations. Their craft combines strength with precision.',
  },
  {
    id: 'flower',
    icon: '🌸',
    name: 'Flower & Garland Stall',
    subtitle: 'Tradition woven with flowers',
    description:
      'Discover how fresh flowers are transformed into beautiful garlands for temples, festivals and celebrations.',
    skills: [
      'Flower selection and preparation',
      'Traditional garland making',
      'Decorative floral patterns',
    ],
    story:
      'Every flower carries a story of beauty and tradition. With skilled hands and patience, fresh flowers are transformed into beautiful garlands for temples, festivals and celebrations.',
  },
  {
    id: 'snacks',
    icon: '🥨',
    name: 'Traditional Snacks Stall',
    subtitle: 'A taste of generations',
    description:
      'Explore traditional Tamil snacks, their ingredients and the preparation methods passed down through generations.',
    skills: [
      'Traditional dough preparation',
      'Hand-shaped snack making',
      'Traditional frying techniques',
    ],
    story:
      'Every recipe carries the taste of generations. Through traditional ingredients and time-honoured methods, simple mixtures become delicious snacks that preserve the food heritage of Tamil Nadu.',
  },
  {
    id: 'basketry',
    icon: '🧺',
    name: 'Basketry & Handicrafts Stall',
    subtitle: 'Crafted by hand, inspired by nature',
    description:
      'Discover how artisans transform palm leaves and other natural materials into useful and decorative handicrafts.',
    skills: [
      'Palm-leaf preparation',
      'Traditional basket weaving',
      'Handcrafted decorative patterns',
    ],
    story:
      'From natural leaves to useful creations, every woven piece reflects patience and creativity. Skilled artisans transform palm leaves and other natural materials into beautiful and practical handicrafts.',
  },
];

const app = document.querySelector('#app');

if (!app) {
  throw new Error('Could not find the #app element in index.html.');
}

app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#home">
      <span class="brand-icon">🏮</span>
      <span>SETHAVAR <em>SANDHAI</em></span>
    </a>

    <nav>
      <a href="#home">Home</a>
      <a href="#market">Explore Market</a>
      <a href="#about">Our Mission</a>
    </nav>

    <a class="enter-link" href="#virtual-market">Enter the Market ↗</a>
  </header>

  <main>
    <section class="hero" id="home">
      <div class="hero-glow"></div>

      <div class="hero-content">
        <span class="eyebrow">✦ A MARKET OF STORIES & HERITAGE ✦</span>

        <h1>Some traditions<br>deserve to <span>live forever.</span></h1>

        <p class="hero-description">
          Beyond the lantern-lit streets lies a world of forgotten crafts,
          traditional skills and stories waiting to be discovered.
        </p>

        <a href="#virtual-market" class="primary-button">
          Explore the Night Market <span>→</span>
        </a>

        <p class="hero-note">
          A digital home for traditional knowledge and craftsmanship.
        </p>
      </div>

      <div class="hero-art">
        <div class="moon"></div>

        <div class="market-scene">
          <span class="scene-lantern lantern-one">🏮</span>
          <span class="scene-lantern lantern-two">🏮</span>
          <div class="shop shop-one"><span>CRAFTS</span></div>
          <div class="shop shop-two"><span>STORIES</span></div>
          <div class="shop shop-three"><span>HERITAGE</span></div>
          <div class="scene-ground"></div>
        </div>

        <p class="scene-caption">THE MARKET AWAKENS AFTER DARK</p>
      </div>

      <div class="hero-bottom">
        EST. IN THE SPIRIT OF PRESERVATION
        <span>✦</span>
        OPEN TO EVERY GENERATION
      </div>
    </section>

    <section class="virtual-market-section" id="virtual-market">
      <div class="section-heading">
        <span class="eyebrow">✦ STEP INTO ANOTHER WORLD ✦</span>
        <h2>Explore the <span>Virtual Night Market.</span></h2>
        <p>
          Drag to look around, scroll to zoom, and click a stall to discover its world.
        </p>
      </div>

      <div id="market-3d"></div>

      <p class="market-hint">
        ✦ DRAG TO ROTATE &nbsp; • &nbsp; SCROLL TO ZOOM &nbsp; • &nbsp; EXPLORE THE STALLS ✦
      </p>
    </section>

    <section class="market-section" id="market">
      <div class="section-heading">
        <span class="eyebrow">✦ THE NIGHT MARKET ✦</span>
        <h2>Walk through the <span>living heritage.</span></h2>
        <p>Every stall holds a story. Every craft carries generations of knowledge.</p>
      </div>

      <div class="craft-grid">
        ${crafts
          .map(
            (craft, index) => `
          <article class="craft-card">
            <div class="craft-art ${craft.id}">
              <span class="craft-emoji">${craft.icon}</span>
              <span class="craft-tag">CRAFT STALL 0${index + 1}</span>
            </div>

            <div class="craft-info">
              <h3>${craft.name}</h3>
              <p class="craft-subtitle">${craft.subtitle}</p>
              <p>${craft.description}</p>

              <button class="stall-button" data-stall="${craft.id}">
                Discover this craft <span>↗</span>
              </button>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    </section>

    <section class="mission-section" id="about">
      <span class="eyebrow">✦ WHY THIS MARKET EXISTS ✦</span>

      <h2>Knowledge should never<br>disappear in <span>silence.</span></h2>

      <p>
        We bring traditional crafts, practical skills and the voices of artisans
        into one interactive digital space, helping future generations discover
        and appreciate cultural knowledge.
      </p>

      <a href="#market" class="primary-button">Discover the stories →</a>
    </section>
  </main>

  <footer>
    <a class="brand" href="#home">🏮 SETHAVAR <em>SANDHAI</em></a>
    <p>Preserving yesterday's knowledge for tomorrow's world.</p>
    <span>MADE WITH RESPECT FOR TRADITION ✦</span>
  </footer>

  <div class="modal" id="craft-modal" aria-hidden="true">
    <div class="modal-panel">
      <button class="modal-close" aria-label="Close">✕</button>
      <div id="modal-content"></div>
    </div>
  </div>
`;

// Initialize the 3D virtual market.
const marketContainer = document.querySelector('#market-3d');
createMarketScene(marketContainer);

// Craft information popup.
const modal = document.querySelector('#craft-modal');
const modalContent = document.querySelector('#modal-content');

function openCraftModal(craft) {
  if (!craft || !modal || !modalContent) return;

  modalContent.innerHTML = `
    <div class="modal-icon">${craft.icon}</div>
    <span class="eyebrow">✦ DISCOVER THE CRAFT ✦</span>
    <h2>${craft.name}</h2>
    <p>${craft.story}</p>
    <h3>Explore the traditional skills</h3>
    <ul>
      ${craft.skills.map((skill) => `<li>✦ ${skill}</li>`).join('')}
    </ul>
    <p class="modal-note">
      This is an introductory preservation record. We will expand it with
      verified craft knowledge and artisan contributions.
    </p>
  `;

  modal.classList.add('visible');
  modal.setAttribute('aria-hidden', 'false');
}

// Open popup from website craft cards.
document.querySelectorAll('.stall-button').forEach((button) => {
  button.addEventListener('click', () => {
    const craft = crafts.find((item) => item.id === button.dataset.stall);
    openCraftModal(craft);
  });
});

// Close popup.
function closeModal() {
  if (!modal) return;
  modal.classList.remove('visible');
  modal.setAttribute('aria-hidden', 'true');
}

document.querySelector('.modal-close')?.addEventListener('click', closeModal);

modal?.addEventListener('click', (event) => {
  if (event.target === modal) closeModal();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeModal();
});

// Open the same popup when a 3D stall is clicked.
window.addEventListener('market-stall-selected', (event) => {
  const selectedName = event.detail?.name;
  const craft = crafts.find((item) => item.name === selectedName);
  openCraftModal(craft);
});
