# ML methodology

Crop: stratified 70/15/15 split, preprocessing fitted inside the pipeline (no leakage), candidates compared on validation macro-F1,
winner refit on train+val and scored once on test. Reports accuracy, macro/weighted F1, top-3 accuracy, log loss, confusion matrix. No calibration yet.
Yield: temporal split by year; `production` is never a feature; `prev_year_yield` is shifted within crop+district; interval = empirical
5th/95th percentile of validation residuals (coverage stored in metadata); district-grouped CV reported as a generalisation check.
Fertilizer: rule engine only; never invents doses; thresholds ship as unverified placeholders.
Do not merge SPAS-Dataset-BD, CropRec-BD and the Kaggle dataset unless feature definitions and units are harmonised; train separately and compare.
Never publish metrics from synthetic data.
