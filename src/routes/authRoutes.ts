import { Router } from 'express';
import * as authController from "../controller/authController";

const router = Router();

router.post("/", authController.getUserData);
// router.get('/verify', authController.verify_email);

router.post("/login", authController.login);
router.post("/register", authController.register);
router.post("/verifyToken", authController.verifyAuthToken);

export default router;