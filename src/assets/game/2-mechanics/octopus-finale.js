/* Level 3.4 opens as an empty chamber, then reveals the world results. */
Portfolio.game.mechanic('octopus-finale', game => {
  const panel = document.getElementById('game-octopus-results');
  const show = document.getElementById('game-octopus-show');
  const hide = panel.querySelector('button');
  const cells = panel.querySelectorAll('td');
  let displayedRoom;
  hide.addEventListener('click', () => {
    if (displayedRoom) displayedRoom.resultsCollapsed = true;
    panel.hidden = true;
    show.hidden = false;
    show.focus();
  });
  show.addEventListener('click', () => {
    if (displayedRoom) displayedRoom.resultsCollapsed = false;
    show.hidden = true;
    panel.hidden = false;
    hide.focus();
  });

  return {
    setup() {},
    solids: () => [],
    arrived(room) { room.resultsAt = game.clock + 0.65; },
    draw(room, _dt, transit) {
      if (transit || room.won || game.clock < room.resultsAt) return;
      game.beatRoom();
      room.titled = true;
      game.sound()?.ding?.();
    },
    plates(room) {
      displayedRoom = room;
      panel.hidden = !room.won || !!room.resultsCollapsed;
      show.hidden = !room.won || !room.resultsCollapsed;
      if (panel.hidden) return;
      const stats = room.octopusStats ?? (room.review ? null : game.kept.octopusStats);
      const values = game.world3StatValues(stats);
      values.forEach((value, i) => {
        if (cells[i].textContent !== String(value)) cells[i].textContent = value;
      });
      game.stoneBehind(panel, 17);
    }
  };
});
