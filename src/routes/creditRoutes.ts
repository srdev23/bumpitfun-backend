import { Router } from 'express';
import * as creditController from "../controller/creditController";
import requireAuth from "../middlewares/requiredAuth";

const router = Router();

router.get("/", creditController.test);
router.post("/add", requireAuth, creditController.addCredit);

export default router;