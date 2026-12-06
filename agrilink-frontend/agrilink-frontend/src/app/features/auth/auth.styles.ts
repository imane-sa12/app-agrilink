export const AUTH_STYLES = `
  .split-auth { min-height: 100vh; display: grid; grid-template-columns: 1fr 1fr; background: var(--mint); }
  .panel { display: flex; flex-direction: column; justify-content: center; padding: 2rem clamp(1.25rem, 6vw, 5rem); max-width: 640px; width: 100%; margin: 0 auto; }
  .art {
    background-image:
    linear-gradient(rgba(20, 45, 32, 0.35), rgba(20, 45, 32, 0.35)),
    url('/assets/connexion.png');
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    color: #e6f0e8;
    display: flex;
    align-items: flex-end;
    padding: 3rem;
    position: relative;
    overflow: hidden; }  
  .art::before { content: ''; position: absolute; inset: 0; background:
      repeating-linear-gradient(115deg, rgba(255,255,255,.035) 0 2px, transparent 2px 26px); }
  .art blockquote { position: relative; margin: 0; font-family: var(--font-display); font-size: 1.7rem; line-height: 1.7; max-width: 24ch; }
  .art cite { display: block; margin-top: 1rem; font-family: var(--font-body); font-size: .85rem; opacity: .75; font-style: normal; }
  .brand { display: inline-flex; align-items: center; gap: .5rem; font-weight: 700; font-size: 1.15rem; color: var(--forest); margin-bottom: 2rem; }
  .brand:hover { text-decoration: none; }
  .logo { width: 28px; height: 28px; border-radius: 8px; background: var(--primary); color: #fff; display: inline-grid; place-items: center; }
  .sect { margin: 1.4rem 0 .6rem; font-size: 1.05rem; }
  .tabs { display: flex; gap: .5rem; background: #e9f1ea; padding: .3rem; border-radius: 12px; margin-bottom: 1.25rem; }
  .tabs button { flex: 1; border: 0; background: transparent; font: inherit; padding: .55rem; border-radius: 9px; cursor: pointer; color: var(--muted); font-weight: 700; }
  .tabs button.active { background: #fff; color: var(--forest); box-shadow: var(--shadow); }
  @media (max-width: 900px) { .split-auth { grid-template-columns: 1fr; } .art { display: none; } }
`;
