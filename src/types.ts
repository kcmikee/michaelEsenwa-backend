import { Request } from 'express';

export interface User {
  id: number;
  email: string;
  password: string;
  name: string;
  phone?: string;
  role: 'leader' | 'member';
  invitedBy?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Invitation {
  id: number;
  inviterId: number;
  recipientPhone: string;
  recipientEmail?: string;
  recipientName?: string;
  status: 'pending' | 'accepted' | 'declined';
  inviteLink: string;
  sentAt: Date;
  respondedAt?: Date;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  assignedBy: number;
  assignedTo: number;
  status: 'pending' | 'in_progress' | 'completed';
  dueDate?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeamMember extends Omit<User, 'password'> {
  joinDate: Date;
  tasksCompleted: number;
  tasksTotal: number;
}

export interface TeamStats {
  totalMembers: number;
  activeMembers: number;
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  recentActivity: Activity[];
}

export interface Activity {
  id: number;
  type: 'member_joined' | 'task_completed' | 'task_assigned';
  userId: number;
  userName: string;
  description: string;
  timestamp: Date;
}

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: 'leader' | 'member';
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  phone?: string;
  inviteCode?: string;
}

export interface CreateInvitationRequest {
  recipientPhone: string;
  recipientEmail?: string;
  recipientName?: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  assignedTo: number;
  dueDate?: string;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: 'pending' | 'in_progress' | 'completed';
  dueDate?: string;
}
