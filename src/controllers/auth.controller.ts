import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/database';
import { generateToken } from '../utils/jwt.util';
import { AuthRequest, RegisterRequest, LoginRequest } from '../types';
import { AppError } from '../middleware/error.middleware';

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name, phone, inviteCode }: RegisterRequest =
      req.body;

    console.log(req.body);

    if (!email || !password || !name) {
      res.status(400).json({
        success: false,
        message: 'Email, password, and name are required',
      });
      return;
    }

    const existingUser = await query('SELECT id FROM users WHERE email = $1', [
      email,
    ]);

    if (existingUser.rows.length > 0) {
      res.status(409).json({
        success: false,
        message: 'User with this email already exists',
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let role = 'leader';
    let invitedBy = null;

    if (inviteCode) {
      console.log('Invite code received:', inviteCode);

      const allInvitations = await query(
        'SELECT id, invite_link, status FROM invitations WHERE status = $1',
        ['pending'],
      );
      console.log(
        'All pending invitations:',
        JSON.stringify(allInvitations.rows, null, 2),
      );

      let invitation = await query(
        'SELECT * FROM invitations WHERE invite_link = $1 AND status = $2',
        [`teamapp://register?inviteCode=${inviteCode}`, 'pending'],
      );

      if (invitation.rows.length === 0) {
        invitation = await query(
          'SELECT * FROM invitations WHERE invite_link LIKE $1 AND status = $2',
          [`%inviteCode=${inviteCode}%`, 'pending'],
        );
      }

      if (invitation.rows.length === 0) {
        invitation = await query(
          'SELECT * FROM invitations WHERE invite_link LIKE $1 AND status = $2',
          [`%${inviteCode}`, 'pending'],
        );
      }

      if (invitation.rows.length === 0) {
        invitation = await query(
          `SELECT * FROM invitations 
           WHERE SUBSTRING(invite_link FROM POSITION('inviteCode=' IN invite_link) + 11) = $1 
           AND status = $2`,
          [inviteCode, 'pending'],
        );
      }

      console.log('Invitation query result:', invitation.rows.length);
      if (invitation.rows.length > 0) {
        console.log(
          'Found invitation:',
          JSON.stringify(invitation.rows[0], null, 2),
        );
      }

      if (invitation.rows.length > 0) {
        role = 'member';
        invitedBy = invitation.rows[0].inviter_id;

        console.log(
          'Invitation found, setting role to member, invitedBy:',
          invitedBy,
        );

        await query(
          'UPDATE invitations SET status = $1, responded_at = CURRENT_TIMESTAMP WHERE id = $2',
          ['accepted', invitation.rows[0].id],
        );
      } else {
        console.log('No pending invitation found for invite code:', inviteCode);
        console.log(
          'Tried patterns: full URL, LIKE with inviteCode=, LIKE with UUID, SUBSTRING extraction',
        );
      }
    }

    const result = await query(
      `INSERT INTO users (email, password, name, phone, role, invited_by) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING id, email, name, phone, role, created_at`,
      [email, hashedPassword, name, phone, role, invitedBy],
    );

    const user = result.rows[0];

    if (invitedBy) {
      await query(
        `INSERT INTO activities (type, user_id, user_name, description) 
         VALUES ($1, $2, $3, $4)`,
        ['member_joined', user.id, user.name, `${user.name} joined the team`],
      );
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
          createdAt: user.created_at,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during registration',
    });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password }: LoginRequest = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
      return;
    }

    const result = await query(
      'SELECT id, email, password, name, phone, role, created_at FROM users WHERE email = $1',
      [email],
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
      return;
    }

    const user = result.rows[0];

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
      return;
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
          createdAt: user.created_at,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during login',
    });
  }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Not authenticated',
      });
      return;
    }

    const result = await query(
      'SELECT id, email, name, phone, role, invited_by, created_at FROM users WHERE id = $1',
      [req.user.id],
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    const user = result.rows[0];

    res.status(200).json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        invitedBy: user.invited_by,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user data',
    });
  }
};
