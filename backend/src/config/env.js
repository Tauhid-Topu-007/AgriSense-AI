const required = ['JWT_SECRET', 'JWT_REFRESH_SECRET', 'MONGODB_URI', 'ML_SERVICE_URL', 'ML_SERVICE_TOKEN'];

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  mlUrl: process.env.ML_SERVICE_URL,
  mlToken: process.env.ML_SERVICE_TOKEN,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

export function assertEnv() {
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
}
