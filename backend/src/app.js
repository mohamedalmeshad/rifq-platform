import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { swaggerSpec } from './config/swagger.js';
import { NotFoundError } from './common/errors/NotFoundError.js';
import { sendSuccess, sendError } from './common/utils/response.js';
import { errorHandler } from './common/middlewares/errorHandler.js';
import authRoutes from './modules/auth/auth.routes.js';
import branchRoutes from './modules/branches/branch.routes.js';
import userRoutes from './modules/users/user.routes.js';
import studentRoutes from './modules/students/student.routes.js';
import teacherRoutes from './modules/teachers/teacher.routes.js';
import parentRoutes from './modules/parents/parent.routes.js';
import systemAuditRoutes from './modules/systemAudits/systemAudit.routes.js';
import groupRoutes from './modules/groups/group.routes.js';
import sessionRoutes from './modules/sessions/session.routes.js';
import attendanceRoutes from './modules/attendance/attendance.routes.js';
import onlineClassRoutes from './modules/onlineClasses/onlineClass.routes.js';
import assignmentRoutes, { submissionRoutes } from './modules/assignments/assignment.routes.js';
import quranProgressRoutes from './modules/quranProgress/quranProgress.routes.js';
import revisionPlanRoutes from './modules/revisionPlans/revisionPlan.routes.js';
import evaluationRoutes from './modules/evaluations/evaluation.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    sendError(res, {
      statusCode: 429,
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this client. Please try again later.',
    }),
});

app.use('/api/v1', apiRateLimiter);

app.get('/api/v1/health', (_req, res) =>
  sendSuccess(res, {
    statusCode: 200,
    message: 'Rifq Platform API is healthy',
    data: {
      status: 'UP',
      version: '1.6.0',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    },
  })
);

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/v1/auth', authRoutes);

// === TRACK 1 ROUTES (Governance & Users) ===
app.use('/api/v1/branches', branchRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/students', studentRoutes);
app.use('/api/v1/teachers', teacherRoutes);
app.use('/api/v1/parents', parentRoutes);
app.use('/api/v1/audits', systemAuditRoutes);

// === TRACK 2 ROUTES (Academics & Assignments) ===
app.use('/api/v1/groups', groupRoutes);
app.use('/api/v1/sessions', sessionRoutes);
app.use('/api/v1', attendanceRoutes);
app.use('/api/v1/online-classes', onlineClassRoutes);
app.use('/api/v1/assignments', assignmentRoutes);
app.use('/api/v1/submissions', submissionRoutes);

// === TRACK 3 ROUTES (Quran, RPI, Evaluations & Notifications) ===
app.use('/api/v1', quranProgressRoutes);
app.use('/api/v1', revisionPlanRoutes);
app.use('/api/v1', evaluationRoutes);
app.use('/api/v1/notifications', notificationRoutes);

app.use((req, _res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`, 'RESOURCE_NOT_FOUND'));
});

app.use(errorHandler);

export default app;
