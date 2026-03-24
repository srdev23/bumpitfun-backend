import { Router } from 'express';
import * as walletController from "../controller/walletController";
import requireAuth from "../middlewares/requiredAuth";

const router = Router();

router.get("/", walletController.test);
router.get("/refresh", requireAuth, walletController.refresh);
router.post("/add", requireAuth, walletController.add);
router.post("/withdraw", requireAuth, walletController.withDraw);
router.post("/distribute", requireAuth, walletController.distribute);
router.post("/consolidate", requireAuth, walletController.consolidate);
router.delete("/delete", requireAuth, walletController.deleteWallet);

export default router;