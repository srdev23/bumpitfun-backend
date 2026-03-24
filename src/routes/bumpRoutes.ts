import { Router } from 'express';
import * as bumpController from "../controller/bumpController";
import requireAuth from "../middlewares/requiredAuth";

const router = Router();

router.get("/", bumpController.test);

router.post("/start", requireAuth, bumpController.start);
router.post("/stop", requireAuth, bumpController.stop);

export default router;