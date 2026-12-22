/* Verified experimental curves are rendered on the server as PNGs.
 * The browser loads display metadata and pixels, never numerical results. */
(() => {
  'use strict';
  const author = 'Author-published data → canonical';
  const observedRul = 'Remaining life to the first observed capacity-threshold event on the frozen life axis. Censored histories do not supply point-value labels.';
  const copySource = 'BatteryLife processed copy → canonical';
  const copyScope = 'Selected full-depth-of-discharge histories from the BatteryLife release. This comparison does not validate the unavailable BatteryArchive original CSV files.';
  const copySoh = 'Source discharge capacity relative to the source nominal capacity.';
  const datasets = [
    {id: 'dataset_01', name: 'NASA PCoE', source: author,
      scope: 'Selected local discharge histories with author capacity measurements.',
      soh: 'Author discharge capacity relative to nominal capacity.', rul: observedRul},
    {id: 'dataset_03', name: 'Stanford / MIT / TRI · MATR', source: author,
      scope: 'The main batch and the author-linked continuation subset are separate SOH cases.',
      soh: 'Source discharge capacity relative to nominal capacity. Continued histories retain their own frozen profile.',
      rul: 'Author-reported cycle life minus the source cycle index. This is an author-endpoint track; it does not establish an independently observed threshold event.'},
    {id: 'dataset_04', name: 'Oxford · Degradation Dataset', source: author,
      scope: 'Selected diagnostic reference-discharge histories. The example discharge file is not counted as another cell.',
      soh: 'Diagnostic discharge capacity relative to nominal capacity.', rul: observedRul},
    {id: 'dataset_05', name: 'RWTH Aachen', source: author,
      scope: 'Available cells with ageing logs and complete reference discharges. Partial-range diagnostics are excluded; the scope does not imply a complete upstream release.',
      soh: 'Complete reference-discharge capacity relative to the first eligible capacity.', rul: observedRul},
    {id: 'dataset_06', name: 'SNL · BatteryArchive', source: copySource, scope: copyScope, soh: copySoh, rul: observedRul},
    {id: 'dataset_07', name: 'HNEI · BatteryArchive', source: copySource, scope: copyScope, soh: copySoh, rul: observedRul},
    {id: 'dataset_08', name: 'UL-PUR · BatteryArchive', source: copySource, scope: copyScope, soh: copySoh, rul: observedRul},
    {id: 'dataset_09', name: 'XJTU', source: author,
      scope: 'Selected cycling histories, supervised only at author-designated capacity tests. Capacity labels are not interpolated.',
      soh: 'Author capacity-test discharge capacity relative to nominal capacity.', rul: observedRul},
    {id: 'dataset_11', name: 'KIT', source: 'Author v2 results → canonical',
      scope: 'Selected cyclic/profile cells from v2 results. Temperature endpoint features only; voltage and current waveforms are missing. This is not a waveform benchmark.',
      soh: 'Measured checkup discharge capacity relative to nominal capacity.',
      rul: 'Observed capacity-threshold events on the author operation-count axis, using the same restricted endpoint-feature profile.'},
    {id: 'dataset_17', name: 'A123 · HEV / WLTP', source: author,
      scope: 'Selected case-cell diagnostic histories. Repeated diagnostics are resolved at each recorded WLTP count.',
      soh: 'Eligible diagnostic discharge capacity relative to nominal capacity.',
      rul: 'Remaining recorded WLTP repetitions to an observed capacity-threshold event.'},
    {id: 'dataset_18', name: 'A123 · Calendar / Cycle Ageing', source: author,
      scope: 'Selected reference-performance-test records. The benchmark does not include all cycling waveform records.',
      soh: 'Eligible reference-test charge capacity relative to the first eligible reference-test capacity.', rul: observedRul},
    {id: 'dataset_19', name: 'Oxford · Path Dependent Ageing', source: author,
      scope: 'Group 5 continuous-cycling control cohort only. Coupled calendar groups and the pure-calendar group are excluded.',
      soh: 'Selected diagnostic discharge capacity relative to nominal capacity.',
      rul: 'Observed capacity-threshold events on a recorded-discharge-operation axis. Operations are not asserted to be complete physical cycles.'},
    {id: 'dataset_21', name: 'CMU · eVTOL', source: author,
      scope: 'Selected mission-cell histories with eligible reference tests; incomplete diagnostics are masked and repeats are resolved per mission count.',
      soh: 'Reference-test discharge capacity relative to nominal capacity.',
      rul: 'Remaining recorded mission operations to an observed capacity-threshold event.'},
    {id: 'dataset_23', name: 'EVERLASTING · 4TU', source: author,
      scope: 'Selected cycling/driving cells shared with the EVERLASTING source alias. Elapsed-time and recorded-operation profiles are separate experiments.',
      soh: 'Complete reference-discharge capacity relative to nominal capacity, with the profiles kept separate.',
      rul: 'The primary profile measures remaining elapsed days; a separate constant-current subset measures completed discharge operations. Their errors are not pooled.'},
    {id: 'dataset_27', name: 'Stanford Onori · Second Life', source: author,
      scope: 'Selected second-life diagnostic histories from a fixed-duration experiment. Calendar pauses do not advance the recorded-operation axis.',
      soh: 'Eligible diagnostic discharge capacity relative to the frozen nominal reference.',
      rul: null,
      unavailable: 'The selected histories are right-censored: no eligible fixed capacity-threshold endpoint is observed. The experiment end is not substituted for an end-of-life event.'},
    {id: 'dataset_36', name: 'Imperial · Kirkaldy', source: 'Author diagnostic CSV and performance summary → canonical',
      scope: 'Selected diagnostic curves matched to the author performance summary. Duplicate file formats and other diagnostic protocols are excluded.',
      soh: 'Author diagnostic capacity relative to the first eligible diagnostic capacity.', rul: observedRul},
    {id: 'dataset_37', name: 'HM · Multistage Ageing', source: author,
      scope: 'Incident-screened v7 cycling subset only. The frozen discharge-capacity and recorded-operation definitions are retained.',
      soh: 'Integrated diagnostic discharge capacity relative to nominal capacity. This profile does not use the author charge/discharge mean or an equivalent-full-cycle axis.',
      rul: null,
      unavailable: 'After incident screening, the retained histories have no eligible observed threshold endpoints for point-value RUL evaluation. They remain right-censored under the frozen definition.'},
    {id: 'dataset_38', name: 'ISU / ILCC', source: author,
      scope: 'Selected author diagnostic records. SOH and the timestamp-matched RUL extension use distinct frozen profiles.',
      soh: 'Author reference-test discharge capacity relative to the same cell’s first reference-test capacity.',
      rul: 'Observed reference-capacity threshold events joined to unambiguous ageing-discharge slots. Missing slots retain their positions on the life axis.'},
    {id: 'dataset_41', name: 'HUST', source: author,
      scope: 'Selected source cycling histories, with separate relative-capacity and author-reported remaining-life tracks.',
      soh: 'Source discharge-capacity proxy relative to the same cell’s first value; this is not a nominal-capacity SOH claim.',
      rul: 'Native author-reported remaining cycle counts. The author endpoint is kept separate from a locally observed capacity-threshold event.'}
  ];
  const root = document.getElementById('published-benchmarks');
  const button = document.getElementById('pbr-preview-play');
  if (!root || !button) return;
  const datasetSelect = document.getElementById('pbr-dataset');
  const taskSelect = document.getElementById('pbr-task');
  const modelSelect = document.getElementById('pbr-model');
  const chart = document.getElementById('pbr-real-chart');
  const curveImage = document.getElementById('pbr-curve-image');
  const message = document.getElementById('pbr-chart-message');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let companion = null;
  let animation = null, started = false, inView = false, generation = 0, catalog = null;
  datasets.forEach(dataset => datasetSelect.add(new Option(`${dataset.id.replace('dataset_', '')} · ${dataset.name}`, dataset.id)));
  function text(id, value) {document.getElementById(id).textContent = value;}
  datasetSelect.value = 'dataset_03';
  modelSelect.value = 'xgboost';
  const focusGroup = document.getElementById('pbr-focus');
  const byId = id => document.getElementById(id);
  const page = byId('page-benchmarks');
  const other = byId('lab-other');
  const input = byId('lab-input');
  const secondImage = byId('lab-image');
  const modes = byId('lab-mode').children;
  let paired = false;
  for (const option of modelSelect.options) other.add(option.cloneNode(true));
  other.value = 'lstm';
  const search = byId('lab-search');
  const query = search.querySelector('input');
  const matches = search.querySelector('div');
  search.querySelector('form').addEventListener('submit', event => {
    if (!event.submitter) {
      event.preventDefault();
      matches.querySelector('button')?.click();
    }
  });
  for (const select of [datasetSelect, modelSelect, other]) {
    const name = select === datasetSelect ? 'datasets' : 'models';
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'lab-find';
    open.setAttribute('aria-label', 'Search ' + name);
    open.addEventListener('click', () => {
      query.value = '';
      query.placeholder = 'Search ' + name;
      query.oninput = () => {
        matches.replaceChildren();
        for (const option of select.options) {
          const row = select === datasetSelect && bwrRows().find(d => d.dataset_id === option.value);
          const chemistry = row?.cathode_chemistries?.join(' / ');
          const label = option.text + (chemistry ? ' · ' + chemistry : '');
          if (option.disabled || !label.toLowerCase().includes(query.value.trim().toLowerCase())) continue;
          const pick = document.createElement('button');
          pick.textContent = label;
          pick.onclick = () => {
            select.value = option.value;
            search.close();
            render();
          };
          matches.append(pick);
        }
        if (!matches.children.length) matches.textContent = 'No matches';
      };
      query.oninput();
      search.showModal();
    });
    select.before(open);
  }
  const subtitle = byId('lab-description').textContent;
  function showView() {
    const run = page.dataset.view === 'run';
    root.hidden = run;
    page.querySelector('.pbr-intro').hidden = run;
    byId('lab-builder').hidden = !run;
    text('lab-title', run ? 'Run Your Own Benchmark' : 'Benchmarks');
    text('lab-description', run ? 'Choose your data and models, download a training package and run it locally. Import your results here to explore the predictions.' : subtitle);
    page.querySelectorAll('.lab-nav a').forEach((link, i) => {
      link.setAttribute('aria-current', i === Number(run) ? 'page' : 'false');
    });
    if (run) pause();
  }
  new MutationObserver(showView).observe(page, {attributes:true, attributeFilter:['data-view']});
  showView();
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#benchmarks')) page.scrollIntoView({block:'start'});
  });
  const compact = matchMedia('(max-width: 1150px)');
  function sizeSummary() {page.querySelector('.lab-summary').open = !compact.matches;}
  sizeSummary();
  compact.addEventListener('change', sizeSummary);
  Array.from(modes).forEach((mode, index) => mode.addEventListener('click', () => {
    paired = index === 1;
    root.classList.toggle('is-paired', paired);
    for (const item of modes) item.setAttribute('aria-pressed', String(item === mode));
    other.parentElement.hidden = input.parentElement.hidden = !paired;
    byId('lab-second').hidden = byId('lab-a').hidden = !paired;
    text('lab-first', paired ? 'Model A' : 'Model · 7');
    render();
  }));
  other.addEventListener('change', render);
  input.addEventListener('change', render);
  function focusPrediction(mode) {
    curveImage.dataset.focus = mode;
    for (const control of focusGroup.children) {
      control.setAttribute('aria-pressed', String(control.dataset.focus === mode));
    }
  }
  focusGroup.addEventListener('click', event => {
    if (event.target.dataset.focus) focusPrediction(event.target.dataset.focus);
  });
  function startSetup(reuse) {
    if ((BWR.task || BWR.datasetId || BWR.models.size || BWR.uploaded) &&
        !confirm('Replace the current setup and clear any imported results from this page?')) return;
    bwRunAnotherBenchmark();
    let note = '';
    if (reuse) {
      bwSelectTask(taskSelect.value === 'soh_estimation' ? 'SOH Estimation' : 'RUL Prediction');
      bwToggleModel(document.querySelector('#bw-flow [data-model-id="' + modelSelect.value + '"]'));
      if (paired) bwToggleModel(document.querySelector('#bw-flow [data-model-id="' + other.value + '"]'));
      const id = datasetSelect.value;
      const index = bwrDetailsReady ? bwFlowFilteredDatasets().findIndex(row => row.dataset_id === id) : -1;
      if (index >= 0 && bwrDatasetRow(id)) {
        BWR.datasetPage = Math.floor(index / BWR.datasetPageSize) + 1;
        bwSelectDataset(id);
      } else {
        note = 'Dataset unavailable in the local builder. Choose a dataset and input signals.';
      }
      bwWizardNext();
    }
    text('pbr-setup', note);
    location.hash = 'benchmarks/run';
  }
  document.getElementById('pbr-reuse').addEventListener('click', () => startSetup(true));
  document.getElementById('pbr-new').addEventListener('click', () => startSetup(false));
  async function render() {
    const current = ++generation;
    if (animation) {animation.onfinish = null; animation.cancel();}
    companion?.cancel(); companion = null;
    animation = null; started = false;
    chart.hidden = true; button.disabled = true;
    button.textContent = 'Replay experiment'; button.setAttribute('aria-pressed', 'false');
    const dataset = datasets.find(d => d.id === datasetSelect.value);
    const isSoh = taskSelect.value === 'soh_estimation';
    const definition = isSoh ? dataset.soh : dataset.rul;
    const available = Boolean(definition);
    document.getElementById('pbr-reuse').disabled = !available;
    if (other.value === modelSelect.value) other.value = modelSelect.value === 'lstm' ? 'xgboost' : 'lstm';
    for (const option of other.options) option.disabled = option.value === modelSelect.value;
    other.disabled = input.disabled = !available;
    root.querySelectorAll('.lab-find').forEach(control => {
      control.disabled = control.nextElementSibling !== datasetSelect && !available;
    });
    text('pbr-selection-title', dataset.name);
    text('pbr-task-name', isSoh ? 'SOH estimation' : 'RUL prediction');
    text('pbr-status', available ? 'Experiments completed' : 'Point-value RUL unavailable');
    document.getElementById('pbr-status').dataset.state = available ? 'completed' : 'unavailable';
    text('pbr-source', dataset.source);
    text('pbr-scope-note', dataset.scope);
    text('pbr-task-note', definition || dataset.unavailable);
    text('pbr-unavailable-note', dataset.unavailable || '');

    document.getElementById('pbr-unavailable').hidden = available;
    document.getElementById('pbr-preview-controls').hidden = !available;
    document.getElementById('pbr-curve-note').hidden = !available;
    modelSelect.disabled = !available;
    message.hidden = !available;
    if (!available) return;
    message.textContent = 'Loading prediction curves…';
    const entry = catalog?.entries.find(e => e.dataset_id === dataset.id && e.task === taskSelect.value && e.model === modelSelect.value);
    if (!entry) {message.textContent = 'This prediction chart is currently unavailable.'; return;}
    const modelName = catalog.models[entry.model];
    const peer = paired && catalog.entries.find(e => e.dataset_id === entry.dataset_id &&
      e.task === entry.task && e.model === other.value && e.cell === entry.cell && e.protocol === entry.protocol);
    if (paired && !peer) {message.textContent = 'No matching test cell.'; return;}
    input.disabled = !entry.raw_comparison;
    if (input.disabled) input.value = 'processed';
    focusGroup.hidden = paired || !entry.raw_comparison;
    focusPrediction(paired ? input.value : 'both');
    secondImage.dataset.focus = input.value;
    text('lab-a', modelName);
    text('lab-b', paired ? catalog.models[peer.model] : '');
    text('lab-y', isSoh ? 'State of health' : 'Remaining useful life');
    text('lab-x', entry.axis_label);
    text('pbr-curve-context', entry.protocol);
    text('pbr-chart-title', `${isSoh ? 'SOH estimation' : 'RUL prediction'} · ${paired ? dataset.name : modelName}`);
    text('pbr-chart-subtitle', `Test cell ${entry.cell} · ${entry.profile}`);
    text('pbr-y-label', isSoh ? 'State of health' : 'Remaining useful life');
    text('pbr-x-label', entry.axis_label);
    document.getElementById('pbr-raw-legend').hidden = !entry.raw_comparison;
    text('pbr-raw-label', dataset.source === copySource ? 'Source-copy prediction' : 'Source prediction');
    text('pbr-curve-note', (paired ? 'Independent scales · Compare shapes only. ' : '') +
      (entry.raw_comparison ? 'One test cell · Focus dims the other line. Overlaps may hide predictions.' : 'Processed input only · No paired source run.'));
    try {
      const load = async item => {
        const image = new Image();
        image.src = 'assets/images/benchmark-curves/' + item.image + '?v=real-curves-1';
        await image.decode();
        return image.src;
      };
      const [first, second] = await Promise.all([load(entry), peer && load(peer)]);
      if (current !== generation) return;
      curveImage.src = first;
      if (peer) {
        secondImage.src = second;
        secondImage.alt = dataset.name + ', ' + catalog.models[peer.model] + ' predictions for cell ' + peer.cell;
      }
      curveImage.alt = `${dataset.name}, ${isSoh ? 'SOH' : 'RUL'}, ${modelName}: recorded reference targets and ${entry.raw_comparison ? 'raw-input and ' : ''}processed-input test predictions for cell ${entry.cell}.`;
      chart.hidden = false; message.hidden = true; button.disabled = false;
      if (inView && !reducedMotion.matches && !document.hidden) toggle();
    } catch (_) {
      if (current === generation) message.textContent = 'The prediction chart could not be loaded. Change the selection to retry.';
    }
  }
  function pause() {
    if (animation?.playState === 'running') {
      companion?.pause(); animation.pause(); button.textContent = 'Resume replay'; button.setAttribute('aria-pressed', 'false');
    }
  }
  function toggle() {
    if (button.disabled) return;
    if (animation?.playState === 'running') {pause(); return;}
    started = true;
    if (animation?.playState === 'paused') {animation.play(); companion?.play();}
    else {
      if (animation) animation.cancel();
      animation = curveImage.animate([{clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)'}],
        {duration: 7000, fill: 'forwards', easing: 'linear'});
      companion?.cancel();
      if (paired) companion = secondImage.animate(animation.effect.getKeyframes(), {duration:7000, fill:'forwards'});
      animation.onfinish = () => {button.textContent = 'Replay experiment'; button.setAttribute('aria-pressed', 'false');};
    }
    button.textContent = 'Pause replay'; button.setAttribute('aria-pressed', 'true');
  }
  datasetSelect.addEventListener('change', render);
  taskSelect.addEventListener('change', render);
  modelSelect.addEventListener('change', render);
  fetch('assets/images/benchmark-curves/index.json?v=real-curves-1')
    .then(response => {if (!response.ok) throw new Error('Unavailable curve index'); return response.json();})
    .then(data => {catalog = data; return render();})
    .catch(() => {message.textContent = 'Prediction charts are currently unavailable. Please reload to retry.';});
  button.addEventListener('click', toggle);
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    if (!inView) pause();
    else if (!started && !reducedMotion.matches && !document.hidden) toggle();
  }, {threshold: .25}).observe(chart);
  reducedMotion.addEventListener('change', () => {if (reducedMotion.matches) pause();});
  document.addEventListener('visibilitychange', () => {if (document.hidden) pause();});
  new MutationObserver(() => {
    if (!document.getElementById('page-benchmarks').classList.contains('active')) pause();
  }).observe(document.getElementById('page-benchmarks'), {attributes: true, attributeFilter: ['class']});
})();
