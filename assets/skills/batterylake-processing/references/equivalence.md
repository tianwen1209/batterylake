# Benchmark equivalence contract for raw and standard paths

## Comparison setup

Fix one configuration per dataset and profile. Save its SHA-256. Match the following across both paths.

- Data version, physical cells and experiments, test windows, source record keys, validity masks and reasons for exclusions.
- Input channels and their order, units, time/voltage grids, interpolation, truncation, padding, window length, feature algorithms and dtype.
- Label provenance, reference capacity, EOL, RUL units, censoring treatment and label availability time.
- Split groups by cell, module or batch and fix their order. Keep overlapping windows within one split. Files, derived copies and life stages of the same physical cell must never span training and testing.
- Fit scalers, missing-value imputers and any learned preprocessing on the training set only. Exclude test statistics, future cycles, RUL/EOL and total lifetime length from input construction. Save author splits in a separate author profile. Flag leakage and create a separate strict profile if needed. Never silently replace splits in a reproduction comparison.
- Use identical initialization or checkpoint, seed list, batches and batch order, optimizer, loss, epochs, early stopping, code, dependencies, device precision and determinism settings.

Do not resample the fidelity layer. If a CNN needs fixed-length tensors, resample at the benchmark feature stage shared by both paths. Assign a new profile name when changing labels or input protocols for joint training across datasets. Its scores may differ from the author's task and cannot establish error-free conversion.

## Verification levels

1. **Full structural and numerical comparison.** Traverse all inputs and outputs. Check provenance mappings, record counts, IDs, ordering, duplicates, missingness patterns and coverage of every source field. Apply inverse unit transforms to standard columns before comparing with source values. Check binary arrays for dtype, shape and values. Specify matrix or splitting rules for non-bijective mappings. For each field report count, max_abs_error, max_rel_error, p50/p95/p99 and source locations of discrepancies.
2. **Independent raw loader.** Read original files directly following author instructions or an independent implementation. Never call the adapter's unit, boundary or label mapping functions. The other path reads only standard outputs. Both paths may share downstream feature and model code after comparison. Keep the conversion logic under test independent. Report `not_run` if the raw path is missing.
3. **Input and target agreement.** Align by source/sample key. Compare X, y, mask, time grid, split, sample order and sample count. IDs, dimensions and masks must match exactly. Use a fixed set of boundary cases only for quick debugging. Compare every target sample before release and never report a sample check as full verification.
4. **Fixed-model inference.** Feed both sets of tensors separately into the same frozen CNN/checkpoint. Compare each prediction and loss to isolate training randomness. Record the architecture and checkpoint hash. Label synthetic models explicitly as pipeline tests, distinct from reproductions of the author's model.
5. **Paired training.** Train both paths with matching seeds, initialization and batch order. For each seed record MAE/RMSE, maximum prediction difference, learning curves and paired differences. Prefer identical input tensor hashes and results when deterministic reproduction is possible. For unavoidable nondeterminism, first measure repeated raw→raw variation. Then evaluate raw→standard with a preregistered seed count and equivalence bounds. Similar means or statistically nonsignificant differences alone cannot demonstrate equivalence.

## Tolerances and reporting

Avoid a single loose epsilon across fields. Require exact IDs, record order, missingness masks and integers. Require equality for float64 values that undergo only renaming or no arithmetic. Evaluate unit conversion rounding against predeclared expressions. For float64 diagnostics, `atol=1e-12` in standard units and `rtol=1e-12` may serve as starting points. Review the range, source precision and transform chain before applying thresholds to each case. Use integer time ticks at the source resolution. Never arbitrarily relax the tolerance to one second.

Report errors in integrated capacity and derived features separately from direct storage errors. Never widen tolerances to compensate for an unknown author method. Save the threshold configuration before comparison. On failure, fix the method or document the actual difference. Never adjust thresholds after seeing results to obtain a pass.

Specify whether SOH MAE uses fractions or percentage points and whether RUL MAE uses cycles, EFC or hours. Base model tolerances on explicit application-level equivalence bounds and evidence of raw→raw variation. Avoid arbitrary percentages.

Each report must include the actual command, time, input/configuration/model/code fingerprints, software and hardware, comparison counts, numerical tolerances, results, worst samples, skipped checks and reasons. A passing model establishes equivalence only for that data version and profile. Do not generalize to arbitrary CNNs or raw processing methods.

PyTorch does not guarantee exact reproducibility across versions or platforms. Control random sources and deterministic algorithms as part of the comparison. See the [official guidance](https://docs.pytorch.org/docs/stable/notes/randomness.html).
