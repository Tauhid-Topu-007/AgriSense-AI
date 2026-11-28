import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/auth.js';
import * as farms from '../controllers/farms.js';
import * as soil from '../controllers/soil.js';
import * as preds from '../controllers/predictions.js';
import * as analytics from '../controllers/analytics.js';
import { authenticate } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import * as v from '../validators/schemas.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    /\.csv$/i.test(file.originalname) ? cb(null, true) : cb(new Error('Only .csv files are allowed')),
});
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

router.get('/health', (_req, res) => res.json({ status: 'ok' }));

router.post('/auth/register', authLimiter, validate(v.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(v.loginSchema), auth.login);
router.post('/auth/refresh', authLimiter, validate(v.refreshSchema), auth.refresh);
router.post('/auth/logout', authenticate, auth.logout);
router.get('/auth/me', authenticate, auth.me);

router.use(authenticate); // everything below needs a valid access token

router.route('/farms').post(validate(v.farmSchema), farms.createFarm).get(farms.listFarms);
router.route('/farms/:id').get(farms.getFarm).put(validate(v.farmSchema.partial()), farms.updateFarm).delete(farms.deleteFarm);

router.post('/soil', validate(v.soilSchema), soil.createSoil);
router.get('/soil/record/:id', soil.getSoil);
router.put('/soil/record/:id', validate(v.soilSchema.partial()), soil.updateSoil);
router.get('/soil/:farmId', soil.soilHistory);

router.post('/predictions/crop', validate(v.predictionRequest(v.cropInput)), preds.predictOf('crop'));
router.post('/predictions/yield', validate(v.predictionRequest(v.yieldInput)), preds.predictOf('yield'));
router.post('/predictions/fertilizer', validate(v.predictionRequest(v.fertilizerInput)), preds.predictOf('fertilizer'));
router.post('/predictions/batch', rateLimit({ windowMs: 60_000, limit: 10 }), upload.single('file'), preds.batch);
router.get('/predictions/history', preds.history);
router.post('/predictions/:id/explain', preds.explainPrediction);
router.route('/predictions/:id').get(preds.getPrediction).delete(preds.deletePrediction);

router.get('/analytics/overview', analytics.overview);
router.get('/analytics/crops', analytics.crops);
router.get('/analytics/yield', analytics.yields);
router.get('/analytics/soil', analytics.soil);
router.get('/analytics/models', analytics.models);

export default router;
