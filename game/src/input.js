// input.js — keyboard turns only: move, choose 1-4, answer the echo.
const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  h: [-1, 0], j: [0, 1], k: [0, -1], l: [1, 0],
};
export function bindKeys(state, actions, render) {
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key.startsWith('Arrow')) event.preventDefault();
    if ((key === 'r' || key === 'R') && state.phase === 'end') {
      actions.restart(state); render(); return;
    }
    if (state.echoPending && ['a', 'i', 'e', 'A', 'I', 'E'].includes(key)) {
      actions.choose(state, key); render(); return;
    }
    if (['1', '2', '3', '4'].includes(key)) {
      actions.choose(state, key); render(); return;
    }
    if (key === 'p' || key === 'P') {
      actions.choose(state, 'p'); render(); return;
    }
    const step = MOVES[key];
    if (step) { actions.move(state, step[0], step[1]); render(); }
  });
}
