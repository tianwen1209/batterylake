// Illustrative curves only. These controls are independent of the simulation workspace.
(() => {
  const figure = document.querySelector('.twin-abstract');
  if (!figure) return;
  const get = id => figure.querySelector('#ta-' + id);
  const slider = get('cycle');
  const play = get('play');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let running = !motion.matches;
  let visible = false;
  let rate = 1;
  let timer;

  // Normalized discharge profile with an initial drop and a late knee.
  const response = x => .04 + .2 * (1 - Math.exp(-15*x)) + .32*x + .4*x**10;
  const offset = x => .26 * (1 - Math.exp(-6*x)) * (1 - x**8);
  const path = (left, width, y) => Array.from({length: 81}, (_, i) => {
    const x = i / 80;
    return (i ? 'L' : 'M') + (left + width*x).toFixed(2) + ' ' + y(x).toFixed(2);
  }).join('');
  const fit = error => path(35, 335, x => 16 + 108*(response(x) + error*offset(x)));
  get('initial').setAttribute('d', fit(1));

  // Replay a one-parameter fit from the same prior at every slider position.
  // Only illustrative observations feed back into the fit, never simulated output.
  const history = [];
  let coefficient = 1;
  for (let cycle = 1; cycle <= Number(slider.max); cycle++) {
    let correction = 0;
    let weight = 0;
    const points = [];
    for (let i = 0; i < 5; i++) {
      const x = (i + .12 + .76 * ((cycle * .618034 + i * .37) % 1)) / 5;
      const observed = response(x) + .016 * Math.sin(cycle * 4 + i * 3);
      const residual = observed - (response(x) + coefficient * offset(x));
      correction += offset(x) * residual;
      weight += offset(x) ** 2;
      points.push({x, observed});
    }
    coefficient += .04 * correction / weight;
    history.push({coefficient, points});
  }
  // Compare every fit on the same illustrative reference points (1.2 V span).
  const rmse = coefficient => 1200 * Math.sqrt(history[0].points.reduce((sum, {x, observed}) =>
    sum + (response(x) + coefficient * offset(x) - observed) ** 2, 0) / 5);
  const errors = [rmse(1), ...history.map(step => rmse(step.coefficient))];
  const loop = get('return');
  const length = loop.getTotalLength();

  function render() {
    const cycles = Number(slider.value);
    get('count').textContent = cycles;
    get('record').textContent = cycles;
    get('rmse').textContent = Math.round(errors[0]) + ' → ' + Math.round(errors[cycles]) + ' mV';
    get('trend').setAttribute('d', errors.slice(0, cycles + 1).map((value, i) =>
      (i ? 'L' : 'M') + (3 + i * 1.06) + ' ' + (34 - 31 * value / errors[0])).join(''));
    const error = history[cycles - 1].coefficient;
    get('fit').setAttribute('d', fit(error));
    // Keep the first observations and a sample of later cycles legible.
    const points = history.slice(0, cycles).flatMap(({points}, i) =>
      i === 0 || i === cycles - 1 ? points : i % 4 === 0 ? [points[i % 5]] : []);
    get('samples').innerHTML = points.map(({x, observed}, i) => {
      const newest = i >= points.length - 5;
      return '<circle cx="' + (35 + 335*x) + '" cy="' + (16 + 108*observed) +
        '" r="' + (newest ? 3.2 : 2.5) + '" fill="' + (newest ? '#0aa38b' : 'var(--surface)') + '"/>';
    }).join('');
    const point = loop.getPointAtLength(length * ((cycles - 1) % 12) / 11);
    get('pulse').setAttribute('cx', point.x);
    get('pulse').setAttribute('cy', point.y);
    get('series').innerHTML = Array.from({length: 8}, (_, i) => {
      const width = 121/rate * (1 - i*.032);
      const trace = path(12, width, x => 12 + 100*(response(x) + .04*(rate-.5) +
        error*offset(x) + i*.012*(1-x)));
      return '<path d="' + trace + '" stroke-width="1.8" opacity="' + (1 - i*.085) + '"/>';
    }).join('');
  }

  function syncPlayback() {
    clearInterval(timer);
    get('pulse').style.visibility = running && visible && !motion.matches ? 'visible' : 'hidden';
    play.textContent = running ? 'Ⅱ' : '▶';
    play.setAttribute('aria-label', running ? 'Pause updates' : 'Play updates');
    if (running && visible) {
      timer = setInterval(() => {
        if (slider.value === slider.max) slider.value = slider.min;
        else slider.stepUp();
        render();
      }, 160);
    }
  }
  play.addEventListener('click', () => {
    running = !running;
    if (running && slider.value === slider.max) {
      slider.value = slider.min;
      render();
    }
    syncPlayback();
  });
  slider.addEventListener('input', () => {
    running = false;
    syncPlayback();
    render();
  });
  figure.querySelectorAll('[data-rate]').forEach(button => {
    button.addEventListener('click', () => {
      figure.querySelector('[data-rate][aria-pressed=true]').setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      rate = Number(button.dataset.rate);
      render();
    });
  });
  motion.addEventListener('change', () => {
    running = !motion.matches;
    syncPlayback();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(figure);
  render();
  syncPlayback();
})();
