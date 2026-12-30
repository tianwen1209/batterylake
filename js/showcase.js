/* ═══════════════════════════════════════════════════════════════
   SHOWCASE ENGINE — scroll reveals + interactive console
   Pages: Home, Quality Assessment, Platform APIs
   Additive only; safe if elements are absent.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 1. Scroll-reveal engine ─────────────────────────────────
     Elements with .reveal get .in-view when they enter the
     viewport. Works across SPA page switches because hidden
     (display:none) elements simply never intersect until shown. */
  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in-view'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
        } else {
          // re-arm so the animation plays again on the next scroll-in
          entry.target.classList.remove('in-view');
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ── 2. Count-up numbers (data-count / data-count-decimals) ── */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    var decimals = parseInt(el.getAttribute('data-count-decimals') || '0', 10);
    var suffix = el.getAttribute('data-count-suffix') || '';
    if (reducedMotion) { el.textContent = target.toFixed(decimals) + suffix; return; }
    var dur = 1300, t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function initCountUps() {
    var els = document.querySelectorAll('[data-count]');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(countUp); return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        // replay the count-up each time the element scrolls back into view
        if (entry.isIntersecting) countUp(entry.target);
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ── 3. Home metric band: replay main.js count-up on view ─── */
  function initHomeMetricsReplay() {
    var panel = document.getElementById('metrics-panel');
    if (!panel || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        // replay the metric count-up on every scroll-in
        if (entry.isIntersecting &&
            typeof window.animateHomeMetrics === 'function' && !reducedMotion) {
          window.animateHomeMetrics();
        }
      });
    }, { threshold: 0.3 });
    io.observe(panel);
  }

  /* ── 4. Quality page score cards are fully static ──────────── */
  function initQualityCards() {
    document.querySelectorAll('#page-quality .quality-card').forEach(function (card) {
      card.removeAttribute('tabindex');
      card.removeAttribute('role');
      card.classList.remove('qa-selected');
      card.style.pointerEvents = 'none';
      card.style.cursor = 'default';
    });
  }

  /* ── 5. API console: route library drives the whole board ─── */
  var API_ROUTES = {
    catalog: {
      path: '/v1/datasets?chemistry=LCO&quality=ready',
      status: 'Available',
      params: [
        ['chemistry', 'LCO | LFP | NMC'],
        ['format', 'CSV | Parquet'],
        ['split_ready', 'true']
      ],
      fields: ['dataset_id', 'cell_count', 'cycle_count', 'quality_score'],
      code: 'import requests\n\nresp = requests.get(\n  <span class="accent">"https://api.batterylake.org/v1/datasets"</span>,\n  headers={"Authorization": "Bearer BT_TOKEN"},\n  params={"chemistry": "LCO", "quality": "ready"}\n)\n\nfor dataset in resp.json()["items"]:\n  print(dataset["ref_name"], dataset["quality_score"])',
      response: '{\n  <span class="k">"count"</span>: <span class="n">2</span>,\n  <span class="k">"items"</span>: [\n    {\n      <span class="k">"dataset_id"</span>: <span class="s">"dataset_03"</span>,\n      <span class="k">"ref_name"</span>: <span class="s">"2007_NASA_PCoE_LCO_18650_1C_1C_25T"</span>,\n      <span class="k">"cell_count"</span>: <span class="n">34</span>,\n      <span class="k">"cycle_count"</span>: <span class="n">27400</span>,\n      <span class="k">"quality_score"</span>: <span class="n">0.96</span>\n    },\n    {\n      <span class="k">"dataset_id"</span>: <span class="s">"dataset_07"</span>,\n      <span class="k">"ref_name"</span>: <span class="s">"2017_CALCE_UMD_LCO_Prismatic_MultiC_MultiT"</span>,\n      <span class="k">"cell_count"</span>: <span class="n">18</span>,\n      <span class="k">"cycle_count"</span>: <span class="n">12730</span>,\n      <span class="k">"quality_score"</span>: <span class="n">0.94</span>\n    }\n  ]\n}'
    },
    timeseries: {
      path: '/v1/cells/B0005/timeseries?cycles=180-190',
      status: 'Available',
      params: [
        ['cell_id', 'e.g. B0005'],
        ['cycles', 'range 180-190'],
        ['channels', 'V | I | T']
      ],
      fields: ['t', 'voltage_V', 'current_A', 'temperature_C'],
      code: 'import pandas as pd\nimport requests\n\nresp = requests.get(\n  <span class="accent">"https://api.batterylake.org/v1/cells/B0005/timeseries"</span>,\n  headers={"Authorization": "Bearer BT_TOKEN"},\n  params={"cycles": "180-190", "channels": "V,I,T"}\n)\n\ndf = pd.DataFrame(resp.json()["points"])\ndf.plot(x="t", y="voltage_V")',
      response: '{\n  <span class="k">"cell_id"</span>: <span class="s">"B0005"</span>,\n  <span class="k">"cycle"</span>: <span class="n">187</span>,\n  <span class="k">"points"</span>: [\n    { <span class="k">"t"</span>: <span class="n">0.0</span>, <span class="k">"voltage_V"</span>: <span class="n">4.19</span>, <span class="k">"current_A"</span>: <span class="n">-2.0</span>, <span class="k">"temperature_C"</span>: <span class="n">24.3</span> },\n    { <span class="k">"t"</span>: <span class="n">1.0</span>, <span class="k">"voltage_V"</span>: <span class="n">4.11</span>, <span class="k">"current_A"</span>: <span class="n">-2.0</span>, <span class="k">"temperature_C"</span>: <span class="n">24.9</span> },\n    { <span class="k">"t"</span>: <span class="n">2.0</span>, <span class="k">"voltage_V"</span>: <span class="n">4.05</span>, <span class="k">"current_A"</span>: <span class="n">-2.0</span>, <span class="k">"temperature_C"</span>: <span class="n">25.6</span> }\n  ]\n}'
    },
    benchmark: {
      path: '/v1/benchmarks',
      status: 'In progress',
      params: [
        ['task', 'SOH | RUL'],
        ['split', 'random | temporal | cross-cell'],
        ['model', 'lstm | xgboost | transformer']
      ],
      fields: ['run_id', 'rmse', 'mae', 'mape'],
      code: 'import requests\n\nresp = requests.post(\n  <span class="accent">"https://api.batterylake.org/v1/benchmarks"</span>,\n  headers={"Authorization": "Bearer BT_TOKEN"},\n  json={\n    "task": "SOH",\n    "datasets": ["dataset_03"],\n    "split": {"protocol": "cross-cell", "seed": 42},\n    "model": "lstm"\n  }\n)\nprint(resp.json()["run_id"])',
      response: '{\n  <span class="k">"run_id"</span>: <span class="s">"bench_20260707_0042"</span>,\n  <span class="k">"task"</span>: <span class="s">"SOH"</span>,\n  <span class="k">"model"</span>: <span class="s">"lstm"</span>,\n  <span class="k">"split"</span>: <span class="s">"cross-cell"</span>,\n  <span class="k">"metrics"</span>: {\n    <span class="k">"rmse"</span>: <span class="n">0.0121</span>,\n    <span class="k">"mae"</span>: <span class="n">0.0094</span>,\n    <span class="k">"mape"</span>: <span class="n">1.08</span>\n  },\n  <span class="k">"artifacts"</span>: <span class="s">"s3://batterylake-runs/bench_20260707_0042/"</span>\n}'
    },
    recipe: {
      path: '/v1/features/recipes',
      status: 'Planned',
      params: [
        ['recipe', 'formula TXT'],
        ['scope', 'dataset | cell'],
        ['validate_only', 'true | false']
      ],
      fields: ['recipe_id', 'features', 'status', 'warnings'],
      code: 'import requests\n\nrecipe = open("feature_schema.txt").read()\n\nresp = requests.post(\n  <span class="accent">"https://api.batterylake.org/v1/features/recipes"</span>,\n  headers={"Authorization": "Bearer BT_TOKEN"},\n  json={"recipe": recipe, "scope": "dataset"}\n)\nprint(resp.json()["status"])',
      response: '{\n  <span class="k">"recipe_id"</span>: <span class="s">"rcp_8f31"</span>,\n  <span class="k">"status"</span>: <span class="s">"validated"</span>,\n  <span class="k">"features"</span>: [\n    <span class="s">"dqdv_peak_1"</span>,\n    <span class="s">"cv_time_ratio"</span>,\n    <span class="s">"ir_drop_mean"</span>\n  ],\n  <span class="k">"warnings"</span>: []\n}'
    }
  };

  function initApiConsole() {
    var rail = document.getElementById('api-route-rail');
    if (!rail) return;
    var routes = rail.querySelectorAll('[data-route]');
    var views = document.querySelectorAll('#page-apis [data-view]');
    var code = document.getElementById('api-ep-code');
    var copy = document.getElementById('api-copy-btn');
    var current;
    var resetCopy;

    function showExample(view) {
      views.forEach(function (button) {
        button.setAttribute('aria-pressed', button.dataset.view === view);
      });
      code.innerHTML = API_ROUTES[current][view];
      code.scrollTop = code.scrollLeft = 0;
      copy.textContent = 'Copy';
    }

    function render(key) {
      current = key;
      var route = API_ROUTES[key];
      routes.forEach(function (button) {
        button.setAttribute('aria-pressed', button.dataset.route === key);
      });
      document.getElementById('api-ep-path').textContent = route.path;
      document.getElementById('api-ep-status').textContent = route.status;
      document.getElementById('api-ep-params').innerHTML = route.params
        .concat([['Response', route.fields.join(', ')]])
        .map(function (pair) {
          return '<dt>' + pair[0] + '</dt><dd>' + pair[1] + '</dd>';
        }).join('');
      showExample('code');
    }

    routes.forEach(function (button) {
      button.addEventListener('click', function () { render(button.dataset.route); });
    });
    views.forEach(function (button) {
      button.addEventListener('click', function () { showExample(button.dataset.view); });
    });
    copy.addEventListener('click', async function () {
      var snippet = code.textContent;
      try {
        await navigator.clipboard.writeText(snippet);
        if (snippet !== code.textContent) return;
        copy.textContent = 'Copied';
      } catch (error) {
        copy.textContent = 'Copy failed';
      }
      clearTimeout(resetCopy);
      resetCopy = setTimeout(function () { copy.textContent = 'Copy'; }, 1600);
    });

    render('catalog');
  }

  // Show each tool as its chapter scrolls into focus.
  function initTwinTour() {
    const tour = document.querySelector('.bt-tour');
    if (!tour) return;
    // The site's hash router swaps panels in place, retaining the old scroll offset.
    tour.closest('#page-home').addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (event.target.closest('.bt-tour a, .sc-hero a')) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    });

    const layers = [...document.querySelectorAll('.bt-product img')];
    const clamp = n => Math.max(0, Math.min(1, n));
    const ease = n => clamp(n) ** 2 * (3 - 2 * clamp(n));
    let cyan, blue, copper, colors;
    function palette() {
      colors = document.documentElement.dataset.theme === 'dark'
        ? ['#68efe4', '#81afff', '#ffb57d'] : ['#007e83', '#215be3', '#bd5828'];
      [cyan, blue, copper] = colors;
    }
    palette();

    // Render a point texture on each original part. The WebP alpha masks
    // determine the exact silhouette, holes and occlusion order of the twin.
    function makeTwin() {
      const surface = document.createElement('canvas');
      surface.width = 1500;
      surface.height = 1125;
      const dots = surface.getContext('2d');
      dots.scale(3, 3);
      const composite = document.createElement('canvas');
      composite.width = surface.width;
      composite.height = surface.height;
      const output = composite.getContext('2d');
      output.scale(3, 3);
      const dark = document.documentElement.dataset.theme === 'dark';
      const shades = dark ? ['#68eee9', '#75bfff', '#b2dcff'] : ['#028c9b', '#1756cd', '#153f91'];
      for (const [part, image] of layers.entries()) {
        dots.clearRect(0, 0, 500, 375);
        dots.save();
        dots.translate(250, 187.5);
        dots.rotate(-.43);
        // Side wall rings and concentric terminal faces in camera coordinates.
        if (part <= 1) {
          for (let j = -65; j < 66; j++) {
            for (let i = 0; i < 46; i++) {
              const a = (i / 45 - .5) * Math.PI;
              const r = (part === 1 ? 1 : .89) * 500 / 8.65;
              dots.fillStyle = part ? shades[(j + 66) % 3] : copper;
              dots.globalAlpha = .62 + .37 * Math.cos(a);
              dots.beginPath();
              dots.arc(j * 3.8 - .51 * r * Math.cos(a), r * Math.sin(a), 1.31, 0, Math.PI * 2);
              dots.fill();
            }
          }
        }
        if (part !== 1) {
          const center = [149, 0, 167, 190, 220][part];
          for (let r = 1; r < 85; r += 4) {
            const count = Math.ceil(2 * Math.PI * r / 3.8);
            for (let i = 0; i < count; i++) {
              const a = i * 2 * Math.PI / count;
              dots.fillStyle = part === 0 ? copper : shades[Math.floor(r / 4) % 3];
              dots.beginPath();
              dots.arc(center + .51 * r * Math.cos(a), r * Math.sin(a), 1.13, 0, Math.PI * 2);
              dots.fill();
            }
          }
        }
        dots.restore();
        dots.globalCompositeOperation = 'destination-in';
        dots.drawImage(image, 0, 0, 500, 375);
        dots.globalCompositeOperation = 'source-over';
        output.globalCompositeOperation = 'destination-out';
        output.drawImage(image, 0, 0, 500, 375);
        output.globalCompositeOperation = 'source-over';
        output.globalAlpha = .17;
        output.drawImage(image, 0, 0, 500, 375);
        output.globalAlpha = 1;
        output.drawImage(surface, 0, 0, 500, 375);
      }
      return composite;
    }

    function initHero() {
      const product = document.querySelector('.bt-product');
      const hardware = product.querySelector('.bt-hardware');
      const twin = product.querySelector('canvas');
      const dust = product.querySelector('.bt-dust').getContext('2d');
      dust.scale(2, 2);
      // Only the moving boundary sheds particles. Both complete states keep
      // the same component silhouettes, including the gaps between them.
      function scatter(scan, edge) {
        dust.clearRect(0, 0, 500, 375);
        if (scan <= 0 || scan >= 1) return;
        dust.save();
        dust.translate(250, 187.5);
        dust.rotate(-.43);
        const front = (edge / 100 - .5) * 611;
        for (let i = 0; i < 165; i++) {
          const phase = (i * .61803 + scan * 3) % 1;
          const dx = 66 * (phase - .5);
          const x = front + dx;
          if (Math.abs(x) > 239) continue;
          const y = 56 * Math.sin(i * 1.13) + 23 * Math.cos(i * 13 + scan * 12);
          dust.globalAlpha = Math.sin(Math.PI * phase) * .86;
          dust.fillStyle = colors[i % 3];
          dust.fillRect(x, y, 2.1, 2.1);
        }
        dust.restore();
      }
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const travel = layers.map(img => Number(img.style.getPropertyValue('--travel')));
      let visible = false, frame, previous, elapsed = 0, ready = false;

      function animate(now) {
        if (previous !== undefined) elapsed += Math.min(now - previous, 80);
        previous = now;
        const t = (elapsed % 15000) / 1000;
        const closed = motion.matches ? 0 : 1 - ease(t / 2.8) + ease((t - 11.6) / 3);
        const scan = motion.matches ? .52 : ease((t - 3) / 3) - ease((t - 8) / 3.6);
        // 8.65-unit orthographic frame, axis inclined 0.43 rad, depth component 0.51.
        layers.forEach((img, i) => {
          const d = closed * travel[i];
          img.style.transform = 'translate(' + 9.04 * d + '%, ' + -5.53 * d + '%)';
        });
        const edge = 110 - 120 * scan;
        scatter(scan, edge);
        hardware.style.maskImage = 'linear-gradient(65.36deg, black ' + (edge - 10) + '%, transparent ' + (edge + 10) + '%)';
        twin.style.maskImage = 'linear-gradient(65.36deg, transparent ' + (edge - 10) + '%, black ' + (edge + 10) + '%)';
        if (!motion.matches) frame = requestAnimationFrame(animate);
      }

      function resume() {
        cancelAnimationFrame(frame);
        previous = undefined;
        if (visible && ready) frame = requestAnimationFrame(animate);
      }
      function rebuild() {
        if (layers.some(img => !img.naturalWidth)) return;
        const texture = makeTwin();
        const paint = twin.getContext('2d');
        paint.clearRect(0, 0, twin.width, twin.height);
        paint.drawImage(texture, 0, 0);
        ready = true;
        resume();
      }
      const unloaded = layers.filter(image => !image.naturalWidth);
      if (!unloaded.length) rebuild();
      else for (const image of unloaded) image.addEventListener('load', rebuild, { once: true });
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        resume();
      }).observe(product);
      motion.addEventListener('change', resume);
      return rebuild;
    }

    const refreshHero = initHero();
    new MutationObserver(() => {
      palette();
      refreshHero();
      schedule();
    }).observe(document.documentElement, { attributeFilter: ['data-theme'] });

    // Each orthographic render keeps the camera origin in the center of
    // its transparent frame, so the parts register as they come together.
    function part(ctx, image, x = 250, y = 187.5, width = 500, angle = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.drawImage(image, -width / 2, -width * .375, width, width * .75);
      ctx.restore();
    }

    function library(ctx, trays, p) {
      trays.forEach((tray, i) => {
        const lift = 1 - ease((p - i * .16) / .66);
        const side = i - 1;
        part(ctx, tray, 250 + side * (25 + lift * 43), 181 + lift * 39, 585, lift * side * .20);
      });
    }

    function inspect(ctx, [lens], p, pointer, signalAlpha = 1, lensScale = 1) {
      const opacity = ctx.globalAlpha;
      const x = pointer != null ? 95 + pointer * 185 : 104 + ease(p) * 151;
      const y = 160 + Math.sin(p * Math.PI * 2) * 19;
      function signals() {
        for (let i = 0; i < 8; i++) {
          ctx.strokeStyle = i === 3 ? blue : cyan;
          ctx.globalAlpha = opacity * signalAlpha * (i === 3 ? 1 : .24 + .05 * i);
          ctx.lineWidth = i === 3 ? 3 : 1.4;
          ctx.beginPath();
          for (let t = 26; t <= 474; t++) {
            const wave = 22 * Math.sin(t / 35 + i * .22) + 10 * Math.cos(t / 20);
            const peak = i === 3 ? 49 * Math.exp(-(((t - 255) / 6) ** 2)) : 0;
            ctx.lineTo(t, 116 + i * 14 + wave - peak);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = opacity;
      }
      if (signalAlpha > 0) signals();
      if (lensScale <= 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 83 * lensScale, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = document.documentElement.dataset.theme === 'dark' ? '#122540' : '#edf8ff';
      ctx.fillRect(0, 0, 500, 375);
      ctx.translate(x, y);
      ctx.scale(1.52, 1.52);
      ctx.translate(-x, -y);
      signals();
      ctx.strokeStyle = copper;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(255, 141, 17, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      part(ctx, lens, x, y, 540 * lensScale);
    }

    function align(ctx, blocks, p) {
      // Back to front, in the same projection as the individual modules.
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 7; col++) {
          const i = row * 7 + col;
          const t = 1 - ease((p - (row + col) * .031) / .65);
          const x = 250 + (col - 3) * 36 - (row - 2.5) * 25;
          const y = 182 + (col - 3) * 17 + (row - 2.5) * 24;
          const color = col < 2 ? 0 : col < 4 ? 1 : col < 6 ? 2 : 3;
          const u = 53 + col * 65;
          const v = 116 + row * 14 + 22 * Math.sin(u / 35 + row * .22) + 10 * Math.cos(u / 20);
          const arc = 4 * t * (1 - t);
          part(ctx, blocks[color], x + t * (u - x) + arc * 30 * Math.sin(i * 41),
            y + t * (v - y) + arc * 60 * Math.cos(i * 13), 76 * (1 - t), t * .9);
        }
      }
    }

    function identify(ctx, [tag], p) {
      const swing = 1 - p;
      ctx.translate(125, 24);
      ctx.rotate(.24 * Math.sin(swing * 7) * swing);
      ctx.translate(-125, -24);
      part(ctx, tag, 250, 188, 510);
      // A reading light tracks the angle of the engraved barcode.
      ctx.translate(250, 188);
      ctx.rotate(.49);
      const x = -118 + 236 * ease(p);
      ctx.shadowColor = '#22edff';
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#52faff';
      ctx.fillRect(x, 19, 3, 51);
    }

    function file(ctx, [back, sheet, report, front], p) {
      part(ctx, back, 250, 186, 530);
      const a = 1 - ease(p / .78), b = 1 - ease((p - .18) / .82);
      part(ctx, sheet, 250 - 87 * a, 186 - 21 * a, 530, -.23 * a);
      part(ctx, report, 250 + 88 * b, 186 - 47 * b, 530, .28 * b);
      part(ctx, front, 250, 186, 530);
    }

    function simulate(ctx, fins, p) {
      fins.forEach((fin, i) => {
        const spread = ease((p - i * .12) / .76);
        const d = i - 1;
        ctx.save();
        ctx.translate(250 - 26 * d * spread, 184 + 18 * d * spread);
        ctx.scale(.92 + .08 * spread, .24 + .76 * spread);
        part(ctx, fin, 0, 0, 495);
        ctx.restore();
      });
    }

    function compare(ctx, dials, p) {
      dials.forEach((dial, i) => {
        const side = i ? 1 : -1;
        const x = 250 + side * (54 + 59 * ease(p));
        const y = 198 + side * (82 - 47 * ease(p));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(side * (.36 - .26 * ease(p)));
        part(ctx, dial, 0, 0, 377);
        ctx.rotate((i ? 5.35 : 7.43) * ease(p));
        ctx.strokeStyle = i ? '#72ffdf' : '#ffb563';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(0, -72);
        ctx.stroke();
        ctx.fillStyle = '#f5fbff';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
      });
    }

    function compute(ctx, layers, p) {
      layers.forEach((layer, i) => {
        const t = ease((p - i * .12) / .76);
        const dy = (i - 1) * (47 - 64 * t);
        part(ctx, layer, 250, 189 + dy, 530, (i - 1) * (1 - t) * .8);
      });
    }

    // Transitions share the same 500 × 375 camera. End poses match the
    // adjacent scenes exactly, including when scrolling in reverse.
    function pose(ctx, dx, dy, scale, angle, alpha, paint) {
      if (scale <= 0 || alpha <= 0) return;
      ctx.save();
      ctx.translate(250 + dx, 187.5 + dy);
      ctx.rotate(angle);
      ctx.scale(scale, scale);
      ctx.translate(-250, -187.5);
      ctx.globalAlpha *= alpha;
      paint();
      ctx.restore();
    }

    function scanTrays(ctx, trays, lens, t) {
      const slide = ease(t / .8);
      trays.forEach((tray, i) => {
        const side = i - 1;
        const lift = ease((t - .12 * i) / .67);
        pose(ctx, 24 * side * lift, 50 * lift, 1 - .46 * lift, side * lift * .24,
          1 - lift, () => part(ctx, tray, 250 + side * 25, 181, 585));
      });
      inspect(ctx, lens, ease((t - .24) / .76), null, slide, ease(t / .45));
    }

    function sampleWave(ctx, lens, blocks, t) {
      const exit = ease(t / .8);
      inspect(ctx, lens, 1, null, 1 - exit, 1 - exit);
      align(ctx, blocks, t);
    }

    function stampTag(ctx, blocks, tag, t) {
      const sweep = ease(t);
      const edge = -255 + 510 * sweep;
      // A scanner passes along the long axis of the label. Its two
      // clipping planes keep the tiles and the metal from ghosting.
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(250, 188);
        ctx.rotate(.49);
        ctx.beginPath();
        ctx.rect(edge, -350, side * 600, 700);
        ctx.clip();
        ctx.rotate(-.49);
        ctx.translate(-250, -188);
        if (side > 0) align(ctx, blocks, 1);
        else part(ctx, tag[0], 250, 188, 510);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(250, 188);
      ctx.rotate(.49);
      const end = ease((t - .74) / .26);
      // Shorten the light near the ends of the tilted label.
      const reach = ease((242 - Math.abs(edge)) / 140);
      const height = (48 + 216 * reach) * (1 - end) + 51 * end;
      ctx.globalAlpha = ease((t - .16) / .12);
      ctx.shadowColor = '#22edff';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#30eafa';
      ctx.fillRect(edge * (1 - end) + 118 * end, 44.5 * end - height / 2, 3, height);
      ctx.restore();
    }

    function archive(ctx, tag, folder, t) {
      const [back, sheet, report, front] = folder;
      const lift = ease((t - .08) / .8);
      const insert = ease(t);
      const rise = 58 * (1 - lift);
      pose(ctx, 0, rise, .66 + .34 * lift, 0, lift, () => {
        part(ctx, back, 250, 186, 530);
        part(ctx, sheet, 250 - 45 * (1 - lift), 186, 530, -.18 * (1 - lift));
      });
      pose(ctx, 0, 99 * insert - 59 * Math.sin(Math.PI * insert),
        1 - .63 * insert, -.68 * insert, 1 - ease((t - .57) / .32),
        () => identify(ctx, tag, 1));
      pose(ctx, 0, rise, .66 + .34 * lift, 0, lift, () => {
        const reveal = ease((t - .28) / .72);
        part(ctx, report, 250 + 42 * (1 - reveal), 186 + 65 * (1 - reveal), 530, .19 * (1 - reveal));
        part(ctx, front, 250, 186, 530);
      });
    }

    function unfold(ctx, folder, fins, t) {
      const drop = ease(t / .83);
      const offset = drop * 74;
      const close = 1 - drop * .51;
      pose(ctx, 0, offset, close, 0, 1 - drop, () => {
        part(ctx, folder[0], 250, 186, 530);
        part(ctx, folder[1], 250, 186, 530);
        part(ctx, folder[2], 250, 186 - drop * 165, 530);
      });
      const lift = ease((t - .06) / .7);
      pose(ctx, 0, -57 * Math.sin(lift * Math.PI), .61 + .39 * lift,
        -.24 * (1 - lift), lift, () => simulate(ctx, fins, ease((t - .18) / .82)));
      pose(ctx, 0, offset, close, 0, 1 - drop, () => part(ctx, folder[3], 250, 186, 530));
    }

    function split(ctx, fins, dials, t) {
      // Pull two families of aging curves apart around the comparison axis.
      fins.forEach((fin, i) => {
        const side = 1 - i;
        const fold = ease((t - i * .055) / .72);
        pose(ctx, side * 98 * fold, side * 46 * fold, 1 - .74 * fold,
          side * fold * .93, 1 - ease((fold - .42) / .58), () => {
            part(ctx, fin, 250 + 26 * side, 184 - 18 * side, 495);
          });
      });
      const open = ease((t - .24) / .76);
      pose(ctx, 0, 0, .58 + .42 * open, -.41 * (1 - open), ease(open * 2.4),
        () => compare(ctx, dials, open));
    }

    function assemble(ctx, dials, chip, t) {
      const collapse = ease(t / .77);
      const emerge = ease((t - .18) / .82);
      pose(ctx, 0, 0, 1 - collapse * .68, collapse * 1.3, 1 - collapse,
        () => compare(ctx, dials, 1 - collapse));
      pose(ctx, 0, 0, .51 + .49 * emerge, -.48 * (1 - emerge), ease(emerge * 2.5),
        () => compute(ctx, chip, emerge));
    }

    const transitions = [scanTrays, sampleWave, stampTag, archive, unfold, split, assemble];

    const scenes = {
      datasets: [library, 'catalog0 catalog1 catalog2'],
      quality: [inspect, 'lens'],
      preprocessing: [align, 'voxel0 voxel1 voxel2 voxel3'],
      naming: [identify, 'tag'],
      contribute: [file, 'caseback file0 file1 casefront'],
      studio: [simulate, 'cycle0 cycle1 cycle2'],
      benchmarks: [compare, 'dial0 dial1'],
      models: [compute, 'chip0 chip1 chip2']
    };
    const steps = tour.querySelector('.bt-steps');
    const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 510px)');
    const index = document.createElement('nav');
    index.className = 'bt-index';
    index.setAttribute('aria-label', 'Jump to a feature');
    steps.append(index);
    let pending = false, visible = false, current = -1;
    const chapters = [...steps.querySelectorAll('article')].map((article, i) => {
      const link = article.querySelector('a');
      const page = link.hash.slice(1);
      const [render, assets] = scenes[page];
      const canvas = article.querySelector('canvas');
      const ctx = canvas.getContext('2d');
      ctx.scale(canvas.width / 500, canvas.height / 375);
      ctx.imageSmoothingQuality = 'high';
      const caption = article.querySelector('.bt-caption');
      const button = document.createElement('button');
      button.type = 'button';
      button.title = caption.querySelector('span').textContent;
      button.setAttribute('aria-label', button.title);
      button.addEventListener('click', () => {
        const distance = tour.offsetHeight - steps.offsetHeight;
        const start = scrollY + tour.getBoundingClientRect().top;
        const top = start - parseFloat(getComputedStyle(steps).top) + distance * i / (chapters.length - 1);
        window.scrollTo({ top, behavior: 'smooth' });
      });
      index.append(button);
      const chapter = { article, link, caption, button, ctx, render, assets };
      if (page === 'quality') {
        canvas.addEventListener('pointermove', event => {
          if (event.pointerType !== 'mouse' || still.matches) return;
          chapter.pointer = clamp(event.offsetX / canvas.clientWidth);
          schedule();
        });
        canvas.addEventListener('pointerleave', () => {
          chapter.pointer = null;
          schedule();
        });
      }
      return chapter;
    });

    function layout() {
      tour.style.setProperty('--journey', (chapters.length - 1) * 78 + 'svh');
      tour.classList.toggle('is-sequence', !still.matches);
      index.hidden = still.matches;
      if (still.matches) window.removeEventListener('scroll', schedule);
      else if (visible) window.addEventListener('scroll', schedule, { passive: true });
      current = -1;
      for (const [i, chapter] of chapters.entries()) {
        chapter.article.hidden = !still.matches && i !== 0;
        chapter.caption.getAnimations().forEach(animation => animation.cancel());
        chapter.pointer = null;
      }
      schedule();
    }

    function schedule() {
      if (!pending) requestAnimationFrame(draw);
      pending = true;
    }

    function ready(chapter) {
      return chapter.images.every(img => img.complete && img.naturalWidth);
    }

    function draw() {
      pending = false;
      if (!visible || !tour.offsetWidth) return;
      if (still.matches) {
        for (const chapter of chapters) {
          if (!ready(chapter)) continue;
          chapter.ctx.clearRect(0, 0, 500, 375);
          chapter.ctx.save();
          chapter.render(chapter.ctx, chapter.images, 1);
          chapter.ctx.restore();
        }
        return;
      }

      const top = parseFloat(getComputedStyle(steps).top);
      const distance = tour.offsetHeight - steps.offsetHeight;
      const offset = top - tour.getBoundingClientRect().top;
      const position = (chapters.length - 1) * clamp(offset / distance);
      const from = Math.min(chapters.length - 2, Math.floor(position));
      // Pause at the end of each movement without intercepting wheel or touch.
      const t = clamp((position - from - .14) / .72);
      const selected = from + (t >= .5 ? 1 : 0);
      const scene = chapters[selected];
      if (current !== selected) {
        const carryFocus = chapters[current]?.link === document.activeElement;
        chapters.forEach((chapter, i) => {
          chapter.article.hidden = i !== selected;
          if (i === selected) chapter.button.setAttribute('aria-current', 'step');
          else chapter.button.removeAttribute('aria-current');
        });
        if (current >= 0) {
          scene.caption.animate([
            { opacity: .12, transform: 'translateY(' + (selected > current ? 32 : -32) + 'px)' },
            { opacity: 1, transform: 'none' }
          ], { duration: 380, easing: 'cubic-bezier(.22,.72,.28,1)' });
        }
        if (carryFocus) scene.link.focus({ preventScroll: true });
        current = selected;
      }
      chapters.forEach(({ button }, i) => {
        button.style.setProperty('--fill', clamp(position + 1 - i));
      });
      const tint = Math.round(213 - 38 * Math.sin(position * Math.PI / 2));
      steps.style.setProperty('--haze', 'hsla(' + tint + ',90%,65%,.16)');

      const a = chapters[from], b = chapters[from + 1];
      if (!ready(scene)) return;
      const ctx = scene.ctx;
      ctx.clearRect(0, 0, 500, 375);
      ctx.save();
      if (t > 0 && t < 1 && ready(a) && ready(b)) {
        transitions[from](ctx, a.images, b.images, t);
      } else {
        const intro = selected === 0 ? ease(1 + (offset + 1) / (innerHeight * .57)) : 1;
        scene.render(ctx, scene.images, intro, scene.pointer);
      }
      ctx.restore();
    }

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        window.removeEventListener('scroll', schedule);
        return;
      }
      for (const chapter of chapters) {
        if (chapter.images) continue;
        chapter.images = chapter.assets.split(' ').map(name => {
          const image = new Image();
          image.onload = schedule;
          const src = 'assets/images/home-tour/' + name + '.webp?v=original-1';
          // A missing layer prevents the entire scene from drawing.
          image.addEventListener('error', () => {
            setTimeout(() => { image.src = src + '&retry=1'; }, 300);
          }, { once: true });
          image.src = src;
          return image;
        });
      }
      if (!still.matches) window.addEventListener('scroll', schedule, { passive: true });
      schedule();
    }, { rootMargin: '80% 0px' }).observe(tour);
    still.addEventListener('change', layout);
    window.addEventListener('resize', schedule);
    new ResizeObserver(schedule).observe(tour);
    layout();
  }

  /* ── init ────────────────────────────────────────────────── */
  function init() {
    initReveal();
    initTwinTour();
    initCountUps();
    initHomeMetricsReplay();
    initQualityCards();
    initApiConsole();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
