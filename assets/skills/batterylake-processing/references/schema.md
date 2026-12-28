# Schema 2.0.0

## File layout and versioning

```text
Processed_Dataset/dataset_xx/
  README.md                     # Scope, evidence, conversion command and limits
  TODO.md                       # Dataset stage checklist
  status.json                   # Current stage. File presence alone cannot prove completion.
  source_inventory.csv          # Input file paths, sizes and SHA-256
  archive_members.csv           # Initial inventory of top-level ZIP members
  inventory_report.json
  manifest.json                 # Actual outputs, fingerprints and coverage statistics
  field_mapping.json            # Source fields, types, units, transforms and destinations
  canonical/
    entities.parquet            # Cell/module identities and aliases
    experiments.parquet         # Experiment types, protocols and source evidence
    source_tables/              # All source fields in original order and structure
    time_series/                # Common logical time series table, optionally sharded
    cycles.parquet              # Reliably identified cycles, including incomplete cycles
    labels.parquet              # Separate author and derived labels
    label_links.parquet         # Explicit links between labels and samples
    extras/                     # Extra fields, arrays, object structures and raw representations
    assets/                     # Protocols, documentation and non-time-series assets
  views/<profile_id>/
    profile.json                # Task definition, fields, labels, filters and preprocessing
    cycle_summary.parquet       # Where applicable. CSV is also allowed.
    sample_index.parquet        # Stable keys and windows into the fidelity layer
    splits.csv                  # Training, validation and test entities in fixed order
  validation/
    coverage.json
    fidelity.json
    benchmark_<profile_id>.json
```

Files may be absent during planning or processing until generated. List only actual outputs in the manifest. Do not create empty data for unexecuted stages. Declare formats explicitly in the manifest and match extensions to physical storage. You may shard `canonical/source_tables` by source schema. Benchmarks depend only on unified logical tables and must avoid direct dependencies on heterogeneous source tables.

Use strings for common identifiers to preserve leading zeros. Set `dataset_id` to the directory name. Use `entity_id` for the measured object and `entity_kind` for cell/module/branch/unknown. For confirmed individual cells, `cell_id` is unique within a dataset. Use `physical_cell_id` to link records for the same physical cell across files and stages. Never infer cross-dataset cell identity without confirmation.

Use `source_id` to identify the source container and object. The recommended identifier is the SHA-256 of the relative path, member occurrence index and object path combined. Include the occurrence index for duplicate ZIP member names. Encode `source_locator` as structured JSON with archive_chain, member_index, sheet, object_path, record_index and physical_line as needed. CSV records start at 0 and physical lines at 1. Distinguish them for quoted multiline fields. Escape `/` and `~` in JSON Pointer. Preserve HDF5 object paths and reference relationships.

## Common canonical time series

The logical primary key is `dataset_id, source_id, record_index`. Add `channel_id` when a single source row contains independent measurements from multiple sensors. Normalize each source record only once. Exclude duplicate task samples from aliases in multiple release formats.

| Field | Type/nullable | Meaning |
|---|---|---|
| dataset_id, source_id | string/no | Source keys |
| record_index | int64/no | Zero-based record order within the source object |
| entity_id, cell_id, physical_cell_id | string/yes | Leave unconfirmed identities null. Never guess physical cell identity from arbitrary file numbers. |
| experiment_id, experiment_type | string/yes | Type: cycling_aging/rpt/capacity/diagnostic/soc/calendar/safety/formation/unknown |
| segment_id | string/yes | Continuous clock segment, assigned after confirmation |
| cycle_id | int64/yes | Internal key for a reliably identified cycle. Never assign 0 to diagnostic or safety records. |
| source_cycle_id, step_id, source_step_type | string/yes | Preserve original author identifiers |
| step_type | string/yes | charge_cc/charge_cv/discharge/rest/pulse/drive/unknown |
| timestamp | string/yes | Lossless ISO time. Leave unknown time zones unspecified and keep the source representation in extras. |
| source_time, source_time_unit | string/yes | Original time value and unit |
| time_s, elapsed_test_s | float64/yes | Segment-relative and cumulative experiment seconds, nullable when unconfirmed |
| current_A, voltage_V | float64/yes | Positive charging current, negative discharging current and terminal voltage of the cell or measured object |
| temperature_C, ambient_temperature_C | float64/yes | Measured temperatures. Store additional sensors in extras. |
| charge_capacity_Ah, discharge_capacity_Ah | float64/yes | Normalized source cumulative counters. Preserve accumulation scope and reset semantics. |
| charge_energy_Wh, discharge_energy_Wh | float64/yes | Same cumulative counter rules as capacity |
| soc | float64/yes | Author value normalized to a fraction. Document derived SOC separately. |
| sampling_interval_s | float64/yes | Time since the previous point within a confirmed segment. Null for the first point. |
| source_file, source_locator | string/no | Relative path and structured location |
| data_quality_flag | string/no | `ok` or semicolon-separated flags. Keep unknown distinct from ok. |

Preserve every source field in `source_tables` or typed extras. Text tables may store each column as strings to preserve exact numeric spellings and missing markers alongside standard float64 columns. Preserve dtype, shape, order and hierarchy of binary arrays. This interim fidelity representation does not establish all experimental semantics. Keep parseable fields with unmapped units in the original table. Report them as unstandardized and leave standard columns unfilled.

Each extra entry must specify source_id, object_path, dtype, shape, encoding and storage_path. Avoid untyped string blobs. Encode strings, empty lists, null, NaN and Inf separately. Prevent default JSON handling from collapsing distinct values to null. For Excel preserve sheet names, cell addresses, formulas, cached values and source provenance. Keep source files or lossless packages for charts, comments and styles. Never evaluate or guess missing numeric caches. Preserve author code, videos, PDFs and unknown binaries as assets with content hashes. Mark undecoded measurements as `unsupported_measurement` and do not claim full standardization.

## Cycles, labels and links

The primary key of `cycles` is dataset_id + entity_id + cycle_id. Include at least source_cycle_id, experiment order, the segment list, completeness, aging_cycle_count, equivalent_full_cycles, elapsed_time_s and evidence for each value. Leave an unknown source aging axis null. Consecutive internal keys do not imply continuous source lifetime coverage.

The primary key of `labels` is dataset_id + label_id. Include entity_id, label_name (capacity/soh/rul/eol etc.), value, unit, origin (author/derived), method, reference_capacity_Ah, measurement_time, available_time, aging_axis_name/value, source_locator and quality. Use typed values for discrete or textual labels without forcing them to float. Preserve original author percentages in the source representation and explicitly document /100 in standardized labels.

The primary key of `label_links` is dataset_id + profile_id + sample_key + label_id. Record link types such as direct/previous/nearest/interpolated, causal constraints and time gaps. Never automatically average multiple labels or repeated capacity tests. Treat an RPT separately from aging cycles. It may serve as a supervised sample or provide a target for an aging sample.

For EOL labels add event_observed, censoring_type (none/right/interval/unknown), axis_unit, lower_bound, upper_bound, definition and definition_source. An unobserved event may have a null value. Always retain the censoring endpoint. Distinguish a missing label from zero RUL.

## cycling_aging_v2 view

Retain the common fields of the two historical tables. This document and the main README define their meanings.

- The primary key of `cycle_summary` is dataset_id + cell_id + cycle_id. Include source_cycle_id, start_time/end_time, nominal_capacity_Ah, soh_reference_capacity_Ah, capacity_Ah, charge/discharge_capacity_Ah, charge/discharge_energy_Wh, soh, eol_definition/eol_source/eol_cycle_id, rul_cycles/rul_method, temperature_max_C/temperature_avg_C, charge/discharge_duration_s, voltage_min/max_V, coulombic_efficiency, sample_count, source_file and data_quality_flag.
- Add profile_id, experiment_id, capacity_label_id, soh_label_id, rul_label_id, aging_axis_name, aging_axis_value, eol_axis_value, capacity_method, cycle_completeness and censoring_type. Set `sample_count` to the number of rows actually referenced by the view.
- Either emit `time_series.csv/parquet` or reference canonical time series through sample_index. Both are logically equivalent. Retain dataset_id, cell_id, segment_id, cycle_id, sample_id (zero-based within a segment), timestamp, time_s, step_id/type, current/voltage/temperature/capacity/energy/SOC, sampling_interval_s, source_file/source_row and data_quality_flag. Add source_id/record_index.
- In the summary, capacity_Ah represents the health capacity declared by the profile. It may come from an RPT label. Store partial cycle discharge throughput only in discharge_capacity_Ah. Never substitute it automatically for capacity_Ah. If valid health capacity is unavailable, the value may be null. Exclude that sample from tasks requiring an SOH target.
- Allow null eol_definition/eol_source until an EOL profile is selected. Never invent a default event to satisfy historical required columns.
- Require unique primary keys, valid foreign keys, correct referenced row counts and stable ordering. Fidelity tables allow rows without cycles. Every row in a cycle view must reference a valid cycle. Null cycles for non-cycling data must not trigger validation failure.

## Manifest and status

Record schema_version, dataset_id, source_inventory fingerprint, adapter/version/hash, configuration fingerprint, software environment, command, scope (full/local sample/partial members), input and output files with SHA-256, row counts, sort keys, field mappings, exclusions, undecoded items and validation paths in the manifest. Use paths relative to the dataset output directory for portability.

Report `conversion`, `canonical_validation`, `benchmark_validation` and `upstream_completeness` separately. Never collapse them into a generic done flag. Require all measurements decoded and complete coverage and numerical checks for `canonical_validated`. Preserving an unknown raw package intact is insufficient. Bind `benchmark_verified` to a specific profile and training environment. For calendar/safety data mark only inapplicable profiles `not_applicable`. Complete fidelity checks regardless.

## Implemented read interfaces and native profiles

`scripts/processing/loader.py` provides `BatteryDataset` and `iter_profile_samples(dataset_path, profile_id)`. Each unified sample returns `X` (named NumPy arrays), `y`, `valid`, `group_id`, `sample_id` and `metadata`. Keep arrays at original length. Explicitly configure framework padding, interpolation, feature selection and scalers in the benchmark profile. Different tasks may use different channels. A shared interface alone cannot establish task equivalence. No train/validation/test assignments are provided. Use `group_id` only as a grouping basis.

- dataset_12 – `native_charging_snippet_v1` uses original 128×8 matrices and discrete author labels. Parquet rows in `canonical/native_samples` use dtype + shape + array_order + matrix_bytes with typed metadata. Never interpret the author's default capacity=0 as SOH. Obsolete header objects have been removed from the active catalogue. The loader rejects PyTorch MAGIC as a sample.
- dataset_18 – `author_rpt_soh_v1` preserves the author's Step 13 C/3 charge curves and RPT capacity normalization rule. Independently compare labels from the source MAT files.
- dataset_38 – `native_rpt_c5_relative_capacity_v1` uses original C/5 discharge curves. Define SOH explicitly as capacity relative to that cell's first RPT. Preserve original empty lists for missing capacity in `capacity_native_json` with `label_valid=false`. Keep `rpt_id` distinct from the aging cycle number.
- dataset_39 – `native_q_relative_capacity_v1` uses author Q/dQ curves and capacity relative to initial capacity. Keep native author capacity units. Namespace identical short cell names by source MAT file.
- dataset_41 – `native_cycle_relative_capacity_v1` uses original cycle curves and capacity relative to the author's first dq. Store original author RUL separately. The EOL definition remains unverified.

Validation reports for these profiles establish the scope of input/target comparisons. Paired model training has not run. Do not mark them `benchmark_verified`. Store author features, RPTs and charging snippets in logical tables such as `cycle_features`, `rpt_samples` and `native_samples`, respectively. Route through the manifest without creating empty cycle tables.

All source tables remain accessible through `BatteryDataset.source_table(source_id)`. By default, `iter_signal_batches()` requires canonical acceptance. Explicitly pass `allow_unreviewed=True` for exploratory access to unapproved projections. Inspect the actual schema before selecting columns. Retain extra source channels outside the standard column set.

The additional dataset_16 profile `author_pulse_soh_v1` uses U1–U21 and original SOH from the author's SOC ALL table. The dataset_41 profile `author_rul_native_v1` uses original author rul values. The latter supports only author label reproduction and does not imply a common physical EOL definition across datasets.

For dataset_29, `canonical/nested_tables` expands tables embedded in nested strings. JSON cells preserve original types and absent keys. For dataset_37, join `canonical/time_axes` to signals by source_id + record_index. The loader checks matching row indices in each batch. Store valid clocks as decimal seconds and retain numeric times with unknown units in source tables. Leave physical identities null when metadata conflicts.
