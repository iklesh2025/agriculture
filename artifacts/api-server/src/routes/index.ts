import { Router, type IRouter } from "express";
import healthRouter from "./health";
import cropRouter from "./crop";
import yieldRouter from "./yield";
import soilRouter from "./soil";
import irrigationRouter from "./irrigation";
import weatherRouter from "./weather";
import marketRouter from "./market";
import diseaseRouter from "./disease";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(cropRouter);
router.use(yieldRouter);
router.use(soilRouter);
router.use(irrigationRouter);
router.use(weatherRouter);
router.use(marketRouter);
router.use(diseaseRouter);
router.use(dashboardRouter);

export default router;
