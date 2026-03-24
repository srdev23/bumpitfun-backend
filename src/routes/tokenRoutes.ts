import { Router } from 'express';
import * as tokenController from "../controller/tokenController";
import requireAuth from "../middlewares/requiredAuth";

const router = Router();
router.get("/", tokenController.getTokenInfo);

router.post("/add", requireAuth, tokenController.addToken);
router.post("/comment", requireAuth, tokenController.comment);

export default router;