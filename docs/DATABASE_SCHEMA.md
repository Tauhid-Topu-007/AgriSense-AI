# MongoDB collections implemented

users, farms, soilrecords, predictions (Mongoose models in `backend/src/models`).
Not implemented yet: datasets, model_registry (served live from the ML service), weather_records, prediction_history (use `predictions`).
Every farm/soil/prediction query filters by the authenticated user id.
