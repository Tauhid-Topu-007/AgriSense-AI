# Data dictionary (model inputs)

Crop: N, P, K, ph, temperature (C), humidity (%), rainfall (mm), optional moisture, district, season (only those present in the training data are used).
Yield: crop, district, division, season, year, area, rainfall, temperature, humidity, prev_year_yield; target = yield per hectare.
Units must match the training dataset's documentation. Record dataset URL, licence, version, checksum and download date in a manifest per dataset.
