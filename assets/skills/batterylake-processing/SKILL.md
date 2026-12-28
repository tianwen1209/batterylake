---
name: batterylake-processing
description: Convert heterogeneous BatteryLake battery datasets into provenance-preserving standard data and explicit SOH/RUL benchmark views; use for dataset inventory, adapters, conversion, fidelity checks, and raw-versus-standard benchmark validation.
---

# BatteryLake data processing

Work in the BatteryLake repository. Locate the root containing `Raw_Dataset` and `Processed_Dataset_Standard`. If the location is unclear, use the current working directory as your starting point. Never hard-code a user path from another machine.

Read `Processed_Dataset_Standard/README.md` at the root and the dataset's `Processed_Dataset/dataset_xx/TODO.md`. The main standard is the sole authority for semantic rules. This skill specifies the execution sequence. Read the [schema](references/schema.md) before designing the adapter and the [equivalence contract](references/equivalence.md) when checking task equivalence.

## Execution

1. Inspect existing outputs and `status.json`. Resume at the first unfinished stage. Read the source README, protocols, metadata and author code. Never infer the experiment type from a cycle filename alone. Run `scripts/inventory_datasets.py --dataset dataset_xx` to refresh the read-only inventory. Add `--sha256` before production conversion.
2. Inspect every archive member, workbook and object structure. Map every field and establish physical cell identities, units, clocks, cycle boundaries and evidence for labels. Explicitly handle `.part` files, missing volumes, sample-only inputs, duplicate formats and release versions. Never modify the source data.
3. Implement a rerunnable adapter in `scripts/processing/`. Save **all source measurements and extra fields** to the canonical layer of the matching output directory. Preserve original order, missing values, anomalies, RPTs, author labels and module branch information. Record undecodable measurements as unconverted. Copying or extracting an archive alone never completes conversion.
4. Debug on boundary cases covering clock resets, gaps, repeated source cycle numbers, incomplete cycles and duplicate formats. Then run the full dataset. Write chunks to staging, reuse previous results only after verifying input, code, schema and configuration fingerprints, and publish atomically on success. Skip costly steps that already passed with unchanged inputs.
5. Check coverage, primary and foreign keys, ordering, missingness and raw versus standardized values across all records. Statistics and plots may supplement the mandatory record-by-record comparison. Document checks that did not run.
6. Define explicit profiles for applicable tasks. Keep internal cycle keys separate from the physical aging axis. Never calculate RUL from differences in filtered row numbers. Link RPT labels to SOH samples. Preserve the author's reference and avoid defaulting to the first cycle or an 80% EOL threshold. Leave unknown or inapplicable labels empty and explain why.
7. Compare independent raw and standard loaders under the equivalence contract. Check X/y/mask/split before model inference and paired training. Never claim matching CNN results without running training. If a profile does not apply, document the evidence and continue fidelity checks.
8. Update the dataset TODO/status, manifest, field mapping, validation reports and root TASKS. Report actual row counts, coverage, failures and next steps. If source components remain missing, continue processing other available data.

## Mandatory decisions

- Identify containers by actual format. Check the full payload and EOF. A `.pkl` may contain multiple Pickle objects. Exclude PyTorch headers and external tensor storage from samples. Cross-check with official readers. Invalidate and rebuild erroneous outputs.
- Never resample, clean, interpolate, truncate, downcast to float32 or remove diagnostic data in the fidelity layer. Apply any required operations in a configurable task view or feature stage.
- Distinguish original health capacity, partial discharge throughput, RPT capacity, rated capacity and author SOH. If provenance or definitions are unclear, retain the data and suspend publication of dependent views. Never guess labels.
- Right censoring does not establish EOL at the last row. Sparse RPTs may only bound the EOL interval. Document insufficient evidence without inventing cycles or RUL.
- Keep each physical cell, copies from the same source and overlapping windows within one split. Fit scalers and learn features only on training data.
- Treat `inventoried`, `converted`, `canonical_validated` and `benchmark_verified` as distinct stages. Advance only when the corresponding evidence exists. Never mark non-cycling datasets as having completed all SOH/RUL benchmarks.
