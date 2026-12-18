// input-controls.js — mouse (click card, click lane) and keyboard controls.
// Keys: 1-7 select card, Enter play to best/first lane, Space end turn, H hint, Esc pause.
export function bindInput(app, actions) {
  document.getElementById('app').addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const { action, i, lane } = el.dataset;
    if (action === 'select') actions.select(Number(i));
    else if (action === 'lane') actions.playToLane(Number(lane));
    else if (action === 'boon') actions.takeBoon(Number(i));
    else if (actions[action]) actions[action]();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { actions.pause(); return; }
    if (app.screen !== 'battle' || app.paused || app.help) return;
    if (/^[1-7]$/.test(e.key)) actions.select(Number(e.key) - 1);
    else if (e.key === 'Enter') actions.playSelected();
    else if (e.key === ' ') { e.preventDefault(); actions.end(); }
    else if (e.key.toLowerCase() === 'h') actions.hint();
  });
}
