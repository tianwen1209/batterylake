/* ═══════════════════════════════════════════════════════════════
   Preprocessing page — hand-off to the BatteryLake processing skill.
   Serves the skill files under assets/skills/batterylake-processing/
   as a zip, builds the agent prompt for a catalog dataset, and renders
   a dataset's status.json against the five acceptance gates.
   Depends on globals from js/main.js: DATASETS, getCatalogDatasets,
   esc, showToast, bwZipBlob, BatteryLakeAnalytics.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var SKILL_ROOT = 'assets/skills/batterylake-processing/';
  var SKILL_NAME = 'batterylake-processing';
  var SKILL_FILES = [
    { path: 'SKILL.md', view: 'skill', desc: 'Execution routing for the agent (read first)' },
    { path: 'references/schema.md', view: 'schema', desc: 'Schema 2.0.0: file layout, canonical tables, labels, manifest' },
    { path: 'references/equivalence.md', view: 'equivalence', desc: 'Raw-versus-standard benchmark equivalence contract' },
    { path: 'standard/README.md', view: 'standard', desc: 'BatteryLake processing standard v2.0.0 (English)' },
    { path: 'standard/README.zh-CN.md', view: 'standard-zh', desc: 'BatteryLake processing standard v2.0.0 (Chinese)' }
  ];

  var AGENT_INSTALL = {
    claude: {
      code: 'unzip batterylake-processing.zip -d .claude/skills/'
    },
    codex: {
      code: 'unzip batterylake-processing.zip -d .agents/skills/'
    }
  };

  /* Server-side category folder for each catalog category key. */
  var CATEGORY_FOLDERS = {
    cycle_aging: 'cycle_aging',
    calendar_aging: 'calendar_aging',
    characterization: 'characterization',
    field_data: 'field_data',
    field_fault_diagnosis: 'field_data',
    soh_estimation: 'soh_estimation',
    soc_estimation: 'soc_estimation',
    relaxation: 'eis',
    eis: 'eis',
    thermal_runaway: 'thermal_runaway',
    safety: 'thermal_runaway',
    ev: 'ev'
  };
  var FOLDER_OVERRIDES = { dataset_12: 'ev', dataset_31: 'eis' };

  var GATES = [
    { key: 'I', name: 'Inventory' },
    { key: 'S', name: 'Semantics' },
    { key: 'C', name: 'Conversion' },
    { key: 'V', name: 'Fidelity' },
    { key: 'E', name: 'Equivalence' }
  ];
  var DIMENSIONS = [
    ['adapter', 'Adapter'],
    ['schema_version', 'Schema'],
    ['conversion', 'Conversion'],
    ['canonical_validation', 'Canonical validation'],
    ['benchmark_validation', 'Benchmark validation'],
    ['upstream_completeness', 'Upstream completeness']
  ];

  /* Real status.json from the data server (dataset_21, eVTOL), available in the example menu. */
  var EXAMPLE_STATUS = {
    dataset_id: 'dataset_21',
    schema_version: '2.0.0',
    status: 'needs_semantic_review',
    conversion: 'source_tables_converted',
    canonical_validation: 'measurement_fields_verified; cycle/protocol semantics pending',
    benchmark_validation: 'not_run',
    upstream_completeness: 'unverified',
    stages: { I: 'done', S: 'pending', C: 'local_source_decode_complete', V: 'storage_only', E: 'pending' },
    parser_errors: 0,
    source_table_rows: 15309852,
    standard_signal_rows: 15309317
  };

  var state = { agent: 'claude', status: null, isExample: false };

  function $(id) { return document.getElementById(id); }
  function escapeHtml(s) { return typeof window.esc === 'function' ? window.esc(s) : String(s == null ? '' : s); }
  function toast(msg, type) { if (typeof window.showToast === 'function') window.showToast(msg, type || 'info'); }
  function fmtInt(n) { return Number.isFinite(Number(n)) ? Number(n).toLocaleString('en-US') : String(n); }

  /* ── 1. Skill package ─────────────────────────────────────── */
  var previewFiles = [{ path: 'INSTALL.md' }].concat(SKILL_FILES);
  function renderFiles() {
    var list = $('px-skill-files');
    previewFiles.forEach(function (file, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = file.path;
      var language = document.createElement('small');
      language.textContent = file.view === 'standard-zh' ? '中文' : 'English';
      button.appendChild(language);
      button.onclick = function () { previewFile(index); };
      list.appendChild(button);
    });
  }

  async function previewFile(index) {
    var file = previewFiles[index];
    var content = $('px-file-content');
    var link = $('px-doc-link');
    Array.from($('px-skill-files').children).forEach(function (button, i) {
      button.setAttribute('aria-pressed', String(i === index));
    });
    $('px-file-name').textContent = file.path;
    link.hidden = !file.view;
    if (file.view) link.href = 'skill/?doc=' + file.view;
    content.textContent = 'Loading…';
    content.scrollTop = 0;
    var text;
    try {
      text = file.view ? await fetchSkillFile(file.path) : installMd();
    } catch (err) {
      text = 'Could not load this file. Select it again to retry.';
    }
    if ($('px-file-name').textContent === file.path) content.textContent = text;
  }

  function fetchSkillFile(path) {
    return fetch(SKILL_ROOT + path, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('Could not load ' + path + ' (' + res.status + ')');
      return res.text();
    });
  }

  function installMd() {
    return '# batterylake-processing skill\n\n'
      + 'Agent skill for converting raw BatteryLake datasets into the v2.0.0 processing standard.\n'
      + 'Downloaded from the BatteryLake platform (https://tianwen1209.github.io/batterylake/#preprocessing).\n\n'
      + '## Install\n\n'
      + 'Run inside the BatteryLake data repository (the folder containing Raw_Dataset/ and Processed_Dataset_Standard/).\n\n'
      + '- Claude Code: unzip into `.claude/skills/` so that `.claude/skills/batterylake-processing/SKILL.md` exists.\n'
      + '- Codex: unzip into `.agents/skills/` so that `.agents/skills/batterylake-processing/SKILL.md` exists.\n\n'
      + '## Files\n\n'
      + SKILL_FILES.map(function (f) { return '- `' + f.path + '` - ' + f.desc; }).join('\n') + '\n\n'
      + 'SKILL.md and the references are the execution routing; `standard/README.md` is the processing standard the skill defers to. '
      + 'In the data repository the standard lives at `Processed_Dataset_Standard/README.md`; the copy here is for reading offline.\n\n'
      + '## Example prompt\n\n'
      + '```\n' + buildPrompt(selectedDataset()) + '\n```\n';
  }

  function downloadSkill() {
    var btn = $('px-download-btn');
    if (typeof window.bwZipBlob !== 'function') { toast('Zip builder unavailable in this build.', 'error'); return; }
    if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = 'Preparing…'; }
    Promise.all(SKILL_FILES.map(function (f) { return fetchSkillFile(f.path); })).then(function (texts) {
      var files = SKILL_FILES.map(function (f, i) { return { name: SKILL_NAME + '/' + f.path, data: texts[i] }; });
      files.push({ name: SKILL_NAME + '/INSTALL.md', data: installMd() });
      var blob = window.bwZipBlob(files);
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = SKILL_NAME + '.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      if (window.BatteryLakeAnalytics && typeof window.BatteryLakeAnalytics.trackSkillDownload === 'function') {
        window.BatteryLakeAnalytics.trackSkillDownload({ skill_source: 'preprocessing_skill' });
      }
      toast('Downloading ' + SKILL_NAME + '.zip', 'success');
    }).catch(function (err) {
      toast('Download failed: ' + (err && err.message || 'unknown error'), 'error');
    }).then(function () {
      if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || 'Download skill (.zip)'; }
    });
  }

  function setAgent(agent) {
    if (!AGENT_INSTALL[agent]) return;
    state.agent = agent;
    document.querySelectorAll('#page-preprocessing .px-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.agent === agent);
      tab.setAttribute('aria-selected', tab.dataset.agent === agent ? 'true' : 'false');
    });
    var code = $('px-install-code');
    $('px-agent-label').textContent = agent === 'claude' ? 'Claude Code' : 'Codex';
    if (code) code.textContent = AGENT_INSTALL[agent].code;
    $('px-install-agent').textContent = $('px-agent-label').textContent;
  }

  /* ── 2. Prompt builder ────────────────────────────────────── */
  function catalog() {
    var list = typeof window.getCatalogDatasets === 'function' ? window.getCatalogDatasets() : (window.DATASETS || []);
    return list.slice().sort(function (a, b) { return String(a.id).localeCompare(String(b.id), undefined, { numeric: true }); });
  }
  function folderFor(d) {
    if (!d) return 'cycle_aging';
    return FOLDER_OVERRIDES[d.id] || CATEGORY_FOLDERS[d.category] || 'cycle_aging';
  }
  function selectedDataset() {
    var sel = $('px-dataset-select');
    var id = sel ? sel.value : '';
    return catalog().find(function (d) { return d.id === id; }) || null;
  }
  function buildPrompt(d) {
    var id = d ? d.id : 'dataset_xx';
    var folder = folderFor(d);
    var ref = d && d.ref_name && d.ref_name !== '—' ? d.ref_name : '';
    var lines = [
      'Use the batterylake-processing skill.',
      'Dataset: Raw_Dataset/' + folder + '/' + id + (ref ? ' (' + ref + ')' : ''),
      'Output:  Processed_Dataset/' + folder + '/' + id + '/',
      'Read Processed_Dataset_Standard/README.md and the dataset TODO.md, then continue from the first unfinished gate in status.json.',
      'Never modify Raw_Dataset. When you stop, report row counts, coverage, failures and the next step.'
    ];
    return lines.join('\n');
  }
  function renderDatasetOptions() {
    var sel = $('px-dataset-select');
    if (!sel) return;
    var current = sel.value;
    var items = catalog();
    sel.innerHTML = items.map(function (d) {
      var label = d.id + ' · ' + (d.ref_name && d.ref_name !== '—' ? d.ref_name : d.name);
      return '<option value="' + escapeHtml(d.id) + '">' + escapeHtml(label) + '</option>';
    }).join('');
    if (!items.length) sel.add(new Option('No matching datasets', ''));
    if (current && items.some(function (d) { return d.id === current; })) sel.value = current;
    else if (items.some(function (d) { return d.id === 'dataset_03'; })) sel.value = 'dataset_03';
    renderPrompt();
  }
  function renderPrompt() {
    var d = selectedDataset();
    $('px-copy-prompt').disabled = !d;
    $('px-prompt').textContent = d ? buildPrompt(d) : 'Select a dataset from the list to generate a prompt.';
  }

  /* ── 2b. Output explorer ──────────────────────────────────── */
  var OUTPUT_NODES = [
    { key: 'root', depth: 0, dir: true, name: 'dataset_xx/', title: 'Processed_Dataset/<category>/dataset_xx/', desc: 'One output folder per dataset, next to the raw one. Everything the agent writes lands here; nothing is written back into Raw_Dataset.', chips: ['README.md', 'TODO.md', 'status.json', 'manifest.json'], gate: 'I' },
    { key: 'status', depth: 1, name: 'status.json', title: 'status.json', desc: 'The scoreboard. Records the I / S / C / V / E stage results and the four status axes: conversion, canonical_validation, benchmark_validation, upstream_completeness.', chips: ['stages', 'conversion', 'canonical_validation', 'benchmark_validation'], gate: 'I → E' },
    { key: 'inventory', depth: 1, name: 'source_inventory.csv', title: 'source_inventory.csv', desc: 'Every original file with its size and SHA-256, taken before conversion and re-checked afterwards.', chips: ['path', 'bytes', 'sha256'], gate: 'I' },
    { key: 'manifest', depth: 1, name: 'manifest.json', title: 'manifest.json', desc: 'Catalogue of the outputs that actually exist: tables, shards, native objects, row counts, hashes and the command that produced them.', chips: ['tables', 'row_count', 'sha256', 'command'], gate: 'C' },
    { key: 'mapping', depth: 1, name: 'field_mapping.json', title: 'field_mapping.json', desc: 'How each source column became a standard column: unit conversion, sign convention and the evidence for it. Unmapped fields are listed, not dropped.', chips: ['source_field', 'standard_column', 'unit', 'evidence'], gate: 'S' },
    { key: 'canonical', depth: 1, dir: true, name: 'canonical/', title: 'canonical/', desc: 'The fidelity layer. Every source measurement and extra field, in original order and precision. No resampling, cleaning or label guessing happens here.', chips: ['source_tables/', 'time_series/', 'entities', 'cycles', 'labels', 'extras/', 'assets/'], gate: 'C · V' },
    { key: 'entities', depth: 2, name: 'entities.parquet', title: 'canonical/entities.parquet', desc: 'Who was measured: cell, module or branch identities, aliases and the evidence linking records of the same physical cell.', chips: ['entity_id', 'cell_id', 'physical_cell_id', 'entity_kind'], gate: 'S' },
    { key: 'source_tables', depth: 2, dir: true, name: 'source_tables/', title: 'canonical/source_tables/<source_id>/', desc: 'One Parquet table per source object with all original columns and a schema.json that records headers, sheet or object path and the mapping to standard columns.', chips: ['data.parquet', 'schema.json'], gate: 'C' },
    { key: 'time_series', depth: 2, dir: true, name: 'time_series/', title: 'canonical/time_series/', desc: 'The common signal table projected from the source tables, sharded by source: voltage, current, temperature, capacities, energies and step types with a locator back to the source record.', chips: ['voltage_V', 'current_A', 'temperature_C', 'charge_capacity_Ah', 'source_locator'], gate: 'C' },
    { key: 'cycles', depth: 2, name: 'cycles.parquet', title: 'canonical/cycles.parquet', desc: 'Cycles that could be identified reliably, including incomplete ones, with completeness and the aging axis when the source supports it.', chips: ['cycle_id', 'source_cycle_id', 'completeness', 'aging_cycle_count'], gate: 'S' },
    { key: 'labels', depth: 2, name: 'labels.parquet', title: 'canonical/labels.parquet + label_links.parquet', desc: 'Author labels and derived labels kept apart, each with origin, method, reference capacity and availability time; links say which sample a label belongs to and how it was matched.', chips: ['label_links.parquet', 'capacity', 'soh', 'rul', 'eol', 'origin', 'censoring_type'], gate: 'S · V' },
    { key: 'extras', depth: 2, dir: true, name: 'extras/ + assets/', title: 'canonical/extras/ + assets/', desc: 'Typed arrays, nested objects and raw representations that do not fit a table, plus protocols, PDFs, code and videos kept for provenance.', chips: ['dtype', 'shape', 'storage_path', 'protocol.pdf'], gate: 'C' },
    { key: 'views', depth: 1, dir: true, name: 'views/<profile_id>/', title: 'views/<profile_id>/', desc: 'One task view per benchmark profile: which samples, inputs and targets are used, with fixed splits. Each profile names its SOH reference and EOL definition explicitly.', chips: ['profile.json', 'sample_index.parquet', 'splits.csv'], gate: 'E' },
    { key: 'validation', depth: 1, dir: true, name: 'validation/', title: 'validation/', desc: 'Conversion checks, not a machine-learning validation set: coverage, record-by-record fidelity reports and per-profile benchmark equivalence reports.', chips: ['coverage.json', 'fidelity.json', 'benchmark_<profile>.json'], gate: 'V · E' }
  ];
  var outputSelected = 'canonical';
  function renderOutputTree() {
    var box = $('px-out-tree');
    if (!box) return;
    function isLast(i) {
      var d = OUTPUT_NODES[i].depth;
      for (var k = i + 1; k < OUTPUT_NODES.length; k++) {
        if (OUTPUT_NODES[k].depth < d) return true;
        if (OUTPUT_NODES[k].depth === d) return false;
      }
      return true;
    }
    function parentIndex(i) {
      for (var k = i - 1; k >= 0; k--) if (OUTPUT_NODES[k].depth < OUTPUT_NODES[i].depth) return k;
      return -1;
    }
    box.innerHTML = OUTPUT_NODES.map(function (n, i) {
      var branch = '';
      if (n.depth >= 1) {
        var p = parentIndex(i);
        var prefix = n.depth === 2 ? (isLast(p) ? '    ' : '│   ') : '';
        branch = prefix + (isLast(i) ? '└── ' : '├── ');
      }
      var icon = n.dir
        ? '<svg class="px-out-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>'
        : '<svg class="px-out-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>';
      return '<div class="px-out-row' + (n.dir ? ' is-dir' : '') + (n.key === outputSelected ? ' active' : '') + '" role="option" tabindex="0" data-key="' + n.key + '" aria-selected="' + (n.key === outputSelected) + '">'
        + '<span class="px-out-branch">' + branch + '</span>' + icon + '<span class="px-out-name">' + escapeHtml(n.name) + '</span></div>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('.px-out-row'), function (row) {
      row.addEventListener('click', function () { selectOutput(row.dataset.key); });
      row.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectOutput(row.dataset.key); } });
    });
    renderOutputDetail();
  }
  function selectOutput(key) {
    outputSelected = key;
    Array.prototype.forEach.call(document.querySelectorAll('#px-out-tree .px-out-row'), function (row) {
      var on = row.dataset.key === key;
      row.classList.toggle('active', on);
      row.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderOutputDetail();
  }
  function renderOutputDetail() {
    var box = $('px-out-detail');
    var n = OUTPUT_NODES.find(function (m) { return m.key === outputSelected; });
    if (!box || !n) return;
    box.innerHTML = '<h4>' + escapeHtml(n.title) + '</h4><p>' + escapeHtml(n.desc) + '</p>'
      + '<div class="px-out-chips">' + n.chips.map(function (c) { return '<span>' + escapeHtml(c) + '</span>'; }).join('') + '</div>'
      + '<span class="px-out-gate">Produced at gate <b>' + escapeHtml(n.gate) + '</b></span>';
  }

  /* ── 3. Copy helper ───────────────────────────────────────── */
  function copy(id, btn) {
    var el = $(id);
    var text = el ? el.textContent.trim() : '';
    if (!text) return;
    function done(ok) {
      if (btn) {
        var old = btn.textContent;
        btn.textContent = ok ? 'Copied' : 'Select text';
        setTimeout(function () { btn.textContent = old; }, 1500);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove();
      done(ok);
    }
  }

  /* ── 4. status.json viewer ────────────────────────────────── */
  var DONE_RE = /done|complete|verified|passed|validated|inventoried|decoded|converted|checked/i;
  var PARTIAL_RE = /pending|not_run|not run|only|partial|converting|error|sample|unverified|unavailable|separate|needs|review|subset/i;
  function classify(value) {
    var v = String(value == null ? '' : value).trim();
    if (!v || v === 'None' || v === 'null') return 'pending';
    if (/not_applicable|n\/a/i.test(v)) return 'na';
    if (/^(pending|not_run|not run|no_measurements|unverified|none)$/i.test(v) || /^blocked/i.test(v)) return 'pending';
    if (/(^|[ _-])(failed|failure|error|invalid)([ _-]|$)/i.test(v)) return 'failed';
    if (/incomplete|not_verified|not_validated/i.test(v)) return 'partial';
    if (PARTIAL_RE.test(v)) return 'partial';
    if (DONE_RE.test(v)) return 'done';
    return 'partial';
  }
  var EXTRA_COUNT_KEYS = ['feature_sample_count', 'batterylife_cells', 'batterylife_cycles'];
  function labelize(key) { return String(key).replace(/_/g, ' ').replace(/^\w/, function (c) { return c.toUpperCase(); }); }
  function renderStatus() {
    var st = state.status || {};
    var badge = $('px-status-badge');
    if (badge) badge.hidden = !state.isExample;
    var idEl = $('px-status-id');
    if (idEl) idEl.textContent = st.dataset_id || 'unknown dataset';
    var overall = $('px-status-overall');
    if (overall) {
      overall.textContent = st.status ? labelize(st.status) : '—';
      overall.className = 'px-status-overall is-' + classify(st.status);
    }
    var stages = st.stages || {};
    var track = $('px-stage-track');
    if (track) {
      var descriptions = ['Source files and archives', 'Cells, units and cycle boundaries', 'Standard tables', 'Agreement with raw values', 'Agreement between benchmark runs'];
      var labels = {done:'Passed', pending:'Pending', partial:'Review', failed:'Failed', na:'N/A'};
      track.innerHTML = GATES.map(function (g, i) {
        var raw = stages[g.key];
        var cls = classify(raw);
        var label = raw == null ? 'Not recorded' : labelize(raw);
        return '<button type="button" class="px-stage is-' + cls + '" aria-pressed="false" title="' + escapeHtml(label) + '"' + (state.status ? '' : ' disabled') + '>'
          + '<b>' + g.name + '</b><span>' + descriptions[i] + '</span>'
          + (state.status ? '<em>' + (raw == null ? 'Missing' : labels[cls]) + '</em>' : '')
          + '</button>';
      }).join('');
      var detail = $('px-stage-detail');
      detail.hidden = true;
      track.querySelectorAll('button').forEach(function (button, index) {
        button.onclick = function () {
          var show = button.getAttribute('aria-pressed') !== 'true';
          track.querySelectorAll('button').forEach(function (item) {
            item.setAttribute('aria-pressed', String(show && item === button));
          });
          var gate = GATES[index];
          detail.textContent = gate.name + ' · status.json → stages.' + gate.key + ' = ' + button.title;
          detail.hidden = !show;
        };
      });
    }
    var dims = $('px-status-dims');
    if (dims) {
      dims.innerHTML = DIMENSIONS.map(function (pair) {
        var raw = st[pair[0]];
        var text = raw === undefined || raw === null || raw === '' ? 'not recorded' : String(raw);
        return '<div class="px-dim is-' + classify(raw) + '"><dt>' + pair[1] + '</dt><dd>' + escapeHtml(text) + '</dd></div>';
      }).join('');
    }
    var counts = $('px-status-counts');
    if (counts) {
      var items = [];
      if (st.source_table_rows !== undefined && st.source_table_rows !== null) items.push(['Source table rows', fmtInt(st.source_table_rows)]);
      if (st.standard_signal_rows !== undefined && st.standard_signal_rows !== null) items.push(['Standard signal rows', fmtInt(st.standard_signal_rows)]);
      if (st.parser_errors !== undefined) items.push(['Parser errors', fmtInt(st.parser_errors)]);
      var metrics = items;
      items = [];
      if (st.incremental_processing) {
        var ip = st.incremental_processing;
        items.push(['Sources processed / failed / pending', fmtInt(ip.processed_sources || 0) + ' / ' + fmtInt(ip.failed_sources || 0) + ' / ' + fmtInt(ip.pending_sources || 0)]);
      }
      EXTRA_COUNT_KEYS.forEach(function (k) { if (st[k] !== undefined && st[k] !== null) items.push([labelize(k), fmtInt(st[k])]); });

      if (dims) dims.insertAdjacentHTML('beforeend', items.map(function (it) {
        return '<div class="px-dim"><dt>' + escapeHtml(it[0]) + '</dt><dd>' + escapeHtml(it[1]) + '</dd></div>';
      }).join(''));
      counts.innerHTML = metrics.map(function (it) {
        return '<div class="px-count"><span>' + escapeHtml(it[0]) + '</span><strong>' + escapeHtml(it[1]) + '</strong></div>';
      }).join('');
    }
  }
  function applyStatus(data, label, example) {
    if (!data || typeof data !== 'object') throw new Error('not an object');
    if (!data.stages && !data.status && !data.conversion) throw new Error('no status fields');
    state.status = data;
    state.isExample = !!example;
    $('px-status-panel').querySelector('.px-status-head').hidden = false;
    $('px-metadata').hidden = false;
    renderStatus();
    toast('Loaded status for ' + (data.dataset_id || label), 'success');
    var panel = $('px-status-panel');
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function loadExample(id) {
    if (id === 'dataset_21') return applyStatus(EXAMPLE_STATUS, id, true);
    fetch('assets/examples/status/' + id + '.json', { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (data) { applyStatus(data, id, true); }).catch(function () {
      toast('Could not load the example for ' + id + '.', 'error');
    });
  }
  /* Walk a dropped directory (depth-limited) and return the first status.json File. */
  function findStatusInEntry(entry, depth) {
    if (!entry) return Promise.resolve(null);
    if (entry.isFile) {
      if (entry.name.toLowerCase() !== 'status.json') return Promise.resolve(null);
      return new Promise(function (resolve) { entry.file(resolve, function () { resolve(null); }); });
    }
    if (!entry.isDirectory || depth > 3) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var reader = entry.createReader();
      var all = [];
      (function readMore() {
        reader.readEntries(function (batch) {
          if (!batch.length) { resolve(all); return; }
          all = all.concat(Array.prototype.slice.call(batch));
          readMore();
        }, function () { resolve(all); });
      })();
    }).then(function (entries) {
      // Prefer a status.json directly inside this folder before descending.
      var direct = entries.filter(function (e) { return e.isFile && e.name.toLowerCase() === 'status.json'; });
      var queue = direct.length ? direct : entries.filter(function (e) { return e.isDirectory && !/^(canonical|validation|views|source_tables|extras|assets)$/i.test(e.name); });
      var chain = Promise.resolve(null);
      queue.forEach(function (e) {
        chain = chain.then(function (found) { return found || findStatusInEntry(e, depth + 1); });
      });
      return chain;
    });
  }
  function loadStatusFile(file) {
    if (!file) return;
    file.text().then(function (text) {
      var data = JSON.parse(text);
      applyStatus(data, file.name);
    }).catch(function () {
      toast('This file is not a BatteryLake status.json.', 'error');
    });
  }
  function handleStatusFile(event) {
    var file = event && event.target && event.target.files && event.target.files[0];
    loadStatusFile(file);
    if (event && event.target) event.target.value = '';
  }
  function initDropZone() {
    var zone = $('px-status-drop');
    if (!zone) return;
    ['dragenter', 'dragover'].forEach(function (type) {
      zone.addEventListener(type, function (e) { e.preventDefault(); e.stopPropagation(); zone.classList.add('dragging'); });
    });
    ['dragleave', 'drop'].forEach(function (type) {
      zone.addEventListener(type, function (e) {
        e.preventDefault(); e.stopPropagation();
        if (type === 'dragleave' && zone.contains(e.relatedTarget)) return;
        zone.classList.remove('dragging');
      });
    });
    zone.addEventListener('drop', function (e) {
      var items = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.items) || []);
      var entries = items.map(function (it) { return it.webkitGetAsEntry ? it.webkitGetAsEntry() : null; }).filter(Boolean);
      var files = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []);
      var direct = files.find(function (f) { return f.name.toLowerCase() === 'status.json'; }) || (files.length === 1 && /\.json$/i.test(files[0].name) ? files[0] : null);
      if (direct) { loadStatusFile(direct); return; }
      if (entries.some(function (en) { return en.isDirectory; })) {
        var chain = Promise.resolve(null);
        entries.forEach(function (en) { chain = chain.then(function (found) { return found || findStatusInEntry(en, 0); }); });
        chain.then(function (found) {
          if (found) loadStatusFile(found);
          else toast('No status.json found in the dropped folder.', 'error');
        });
        return;
      }
      if (!files.length) { toast('No file was dropped.', 'error'); return; }
      loadStatusFile(files[0]);
    });
  }

  /* ── init ─────────────────────────────────────────────────── */
  function init() {
    if (!$('page-preprocessing')) return;
    renderFiles();
    setAgent(state.agent);
    renderDatasetOptions();
    renderOutputTree();
    renderStatus();
    $('px-example').onchange = function () {
      if (this.value) loadExample(this.value);
      this.value = '';
    };
    $('page-preprocessing').querySelectorAll('dialog').forEach(function (dialog) {
      dialog.addEventListener('click', function (event) {
        if (event.target !== dialog) return;
        var rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
      });
    });
    $('page-preprocessing').querySelectorAll('[data-output], [data-dialog]').forEach(function (button) {
      button.onclick = function () {
        if (button.dataset.dialog === 'px-package') previewFile(0);
        if (button.dataset.output) selectOutput(button.dataset.output);
        $(button.dataset.dialog || 'px-files').showModal();
      };
    });
    initDropZone();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.BatteryLakePreprocessing = {
    downloadSkill: downloadSkill,
    setAgent: setAgent,
    renderPrompt: renderPrompt,
    refreshDatasets: renderDatasetOptions,
    copy: copy,
    handleStatusFile: handleStatusFile,
    loadExample: loadExample
  };
})();
