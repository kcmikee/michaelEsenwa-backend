import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import * as invitationController from '../controllers/invitation.controller';
import * as teamController from '../controllers/team.controller';
import * as taskController from '../controllers/task.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth routes
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/auth/me', authMiddleware, authController.getMe);

// Invitation routes
router.post(
  '/invitations',
  authMiddleware,
  invitationController.createInvitation,
);
router.get('/invitations', authMiddleware, invitationController.getInvitations);
router.put(
  '/invitations/:id/accept',
  authMiddleware,
  invitationController.acceptInvitation,
);
router.put(
  '/invitations/:id/decline',
  authMiddleware,
  invitationController.declineInvitation,
);

// Team routes
router.get('/team/members', authMiddleware, teamController.getTeamMembers);
router.get('/team/my-team', authMiddleware, teamController.getMyTeam);
router.get('/team/hierarchy', authMiddleware, teamController.getTeamHierarchy);
router.get('/team/stats', authMiddleware, teamController.getTeamStats);
router.get('/team/leader', authMiddleware, teamController.getTeamLeader);

// Task routes
router.post('/tasks', authMiddleware, taskController.createTask);
router.get('/tasks', authMiddleware, taskController.getTasks);
router.put('/tasks/:id', authMiddleware, taskController.updateTask);
router.delete('/tasks/:id', authMiddleware, taskController.deleteTask);

export default router;
