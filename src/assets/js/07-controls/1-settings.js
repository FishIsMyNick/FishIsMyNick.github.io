/* The gear in the top right corner, and the small panel it opens (in Game Mode
   a stone in the middle of the screen, 11-game.css, with only what's to do with
   the game, and the game waits for it). What the
   settings in it do is wired up where they are used (Scroll lock and Dive
   speed in 06-bowl.scope); this only opens and closes it. It closes on a
   second click, a click anywhere else, or Escape. */

(() => {
  'use strict';

  const btn = document.getElementById('settings-toggle');
  const panel = document.getElementById('settings');
  if (!btn || !panel) return;

  const open = () => !panel.hidden;
  const show = on => {
    panel.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    if (Portfolio.game && document.body.classList.contains('game-open')) Portfolio.game.settings(on);
  };

  btn.addEventListener('click', () => show(!open()));

  let activeDialog;
  for (const trigger of panel.querySelectorAll('[data-settings-dialog]')) {
    const dialog = document.getElementById(trigger.dataset.settingsDialog);
    trigger.addEventListener('click', () => {
      trigger.focus();
      dialog.showModal();
      activeDialog = dialog;
    });
    dialog.addEventListener('close', () => {
      if (activeDialog === dialog) activeDialog = null;
    });
  }

  const feedback = document.getElementById('feedback-form');
  feedback.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(feedback);
    const subject = fields.get('subject').trim().replace(/[\r\n]/g, ' ');
    if (!subject) {
      feedback.elements.subject.setCustomValidity('Enter a subject.');
      feedback.reportValidity();
      return;
    }
    const name = fields.get('name').trim();
    const details = fields.get('details').trim();
    const rating = fields.get('rating');
    const body = [details, rating && 'Rating: ' + rating + '/5', name && 'Name: ' + name].filter(Boolean).join('\r\n\r\n').replace(/\r?\n/g, '\r\n');
    window.location.href = feedback.action + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });
  feedback.elements.subject.addEventListener('input', event => event.target.setCustomValidity(''));

  document.addEventListener('click', event => {
    if (activeDialog?.open) return;
    // Sound beside the gear is one of the panel's settings too: it stays open
    if (event.target.closest && event.target.closest('.sound-toggle')) return;
    if (open() && !panel.contains(event.target) && !btn.contains(event.target)) show(false);
  });

  // Escape closes the panel first; the detail page's own Escape waits for
  // the next press.
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeDialog?.open) {
      event.stopImmediatePropagation();
      return;
    }
    const playing = document.body.classList.contains('game-open');
    if (event.key !== 'Escape' || (!playing && !open())) return;
    event.stopImmediatePropagation();
    if (event.repeat) return;
    show(playing && !open());
    if (playing) document.activeElement?.blur();
    else btn.focus();
  }, true);
})();
