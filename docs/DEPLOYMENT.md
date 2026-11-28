# Deployment

Frontend: Vercel (`VITE_API_BASE_URL` = public API URL). Backend and ML service: Render/Railway (ML service must be private or token-protected).
Database: MongoDB Atlas. Model artifacts: object storage, mounted or downloaded at start (`MODEL_DIR`).
Set `CLIENT_URL` to the exact frontend origin (CORS). Use strong random secrets, HTTPS, backups and error monitoring.
