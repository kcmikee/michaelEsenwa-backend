import { Response } from 'express';
import { query } from '../config/database';
import { AuthRequest } from '../types';

export const getTeamMembers = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Not authenticated',
      });
      return;
    }

    const result = await query(
      `SELECT 
        u.id, u.email, u.name, u.phone, u.role, u.created_at as join_date,
        COUNT(DISTINCT CASE WHEN t.status = 'accepted' THEN t.id END) as tasks_completed,
        COUNT(DISTINCT t.id) as tasks_total
       FROM users u
       LEFT JOIN tasks t ON t.assigned_to = u.id
       WHERE u.invited_by = $1
       GROUP BY u.id, u.email, u.name, u.phone, u.role, u.created_at
       ORDER BY u.created_at DESC`,
      [req.user.id],
    );

    const members = result.rows.map((member) => ({
      id: member.id,
      email: member.email,
      name: member.name,
      phone: member.phone,
      role: member.role,
      joinDate: member.join_date,
      tasksCompleted: parseInt(member.tasks_completed) || 0,
      tasksTotal: parseInt(member.tasks_total) || 0,
    }));

    res.status(200).json({
      success: true,
      data: members,
    });
  } catch (error) {
    console.error('Get team members error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching team members',
    });
  }
};

export const getMyTeam = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Not authenticated',
      });
      return;
    }

    const currentUserResult = await query(
      'SELECT invited_by FROM users WHERE id = $1',
      [req.user.id],
    );

    if (currentUserResult.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    const currentUserInvitedBy = currentUserResult.rows[0].invited_by;

    let result;

    if (currentUserInvitedBy === null) {
      // User is a leader - return all users they invited plus themselves
      result = await query(
        `SELECT 
          u.id, u.email, u.name, u.phone, u.role, u.created_at as join_date,
          u.invited_by
         FROM users u
         WHERE u.invited_by = $1 OR u.id = $1
         ORDER BY u.created_at ASC`,
        [req.user.id],
      );
    } else {
      // User is not a leader - return all users with same invited_by (team members) plus the leader and the logged-in user
      // Use explicit type casting to help PostgreSQL determine the parameter type
      result = await query(
        `SELECT 
          u.id, u.email, u.name, u.phone, u.role, u.created_at as join_date,
          u.invited_by
         FROM users u
         WHERE u.invited_by = $1::integer OR u.id = $1::integer OR u.id = $2::integer
         ORDER BY u.created_at ASC`,
        [currentUserInvitedBy as number, req.user.id],
      );
    }

    const teamMembers = result.rows.map((member) => ({
      id: member.id,
      email: member.email,
      name: member.name,
      phone: member.phone,
      role: member.role,
      joinDate: member.join_date,
      isLeader: member.invited_by === null,
    }));

    res.status(200).json({
      success: true,
      data: teamMembers,
    });
  } catch (error) {
    console.error('Get my team error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching team',
    });
  }
};

export const getTeamHierarchy = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Not authenticated',
      });
      return;
    }

    const result = await query(
      `WITH RECURSIVE team_tree AS (
        SELECT id, name, email, invited_by, 1 as level
        FROM users
        WHERE id = $1
        
        UNION ALL
        
        SELECT u.id, u.name, u.email, u.invited_by, tt.level + 1
        FROM users u
        INNER JOIN team_tree tt ON u.invited_by = tt.id
      )
      SELECT * FROM team_tree ORDER BY level, name`,
      [req.user.id],
    );

    const hierarchy = result.rows.map((member) => ({
      id: member.id,
      name: member.name,
      email: member.email,
      invitedBy: member.invited_by,
      level: member.level,
    }));

    res.status(200).json({
      success: true,
      data: hierarchy,
    });
  } catch (error) {
    console.error('Get team hierarchy error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching team hierarchy',
    });
  }
};

export const getTeamStats = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Not authenticated',
      });
      return;
    }

    const directInvitesCheck = await query(
      'SELECT COUNT(*) as count FROM users WHERE invited_by = $1',
      [req.user.id],
    );
    console.log('Direct invites count:', directInvitesCheck.rows[0]?.count);

    const membersResult = await query(
      `WITH RECURSIVE team_tree AS (
        SELECT id FROM users WHERE id = $1
        UNION ALL
        SELECT u.id FROM users u
        INNER JOIN team_tree tt ON u.invited_by = tt.id
      )
      SELECT 
        COUNT(*)::integer as total_members,
        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::integer as active_members
      FROM users
      WHERE id IN (SELECT id FROM team_tree) AND id != $1`,
      [req.user.id],
    );

    const tasksResult = await query(
      `WITH RECURSIVE team_tree AS (
        SELECT id FROM users WHERE id = $1
        UNION ALL
        SELECT u.id FROM users u
        INNER JOIN team_tree tt ON u.invited_by = tt.id
      )
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(*) FILTER (WHERE status = 'completed') as completed_tasks
      FROM tasks
      WHERE assigned_to IN (SELECT id FROM team_tree)`,
      [req.user.id],
    );

    const activityResult = await query(
      `WITH RECURSIVE team_tree AS (
        SELECT id FROM users WHERE id = $1
        UNION ALL
        SELECT u.id FROM users u
        INNER JOIN team_tree tt ON u.invited_by = tt.id
      )
      SELECT a.id, a.type, a.user_id, a.user_name, a.description, a.timestamp
      FROM activities a
      WHERE a.user_id IN (SELECT id FROM team_tree)
      ORDER BY a.timestamp DESC
      LIMIT 10`,
      [req.user.id],
    );

    const members = membersResult.rows[0] || {
      total_members: '0',
      active_members: '0',
    };
    const tasks = tasksResult.rows[0] || {
      total_tasks: '0',
      completed_tasks: '0',
    };

    console.log('Team stats query results:', {
      membersResult: membersResult.rows,
      tasksResult: tasksResult.rows,
      userId: req.user.id,
    });

    const totalMembers = parseInt(members.total_members) || 0;
    const activeMembers = parseInt(members.active_members) || 0;
    const totalTasks = parseInt(tasks.total_tasks) || 0;
    const completedTasks = parseInt(tasks.completed_tasks) || 0;

    const stats = {
      totalMembers,
      activeMembers,
      totalTasks,
      completedTasks,
      completionRate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
      recentActivity: activityResult.rows.map((activity) => ({
        id: activity.id,
        type: activity.type,
        userId: activity.user_id,
        userName: activity.user_name,
        description: activity.description,
        timestamp: activity.timestamp,
      })),
    };

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Get team stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching team stats',
    });
  }
};

export const getTeamLeader = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Not authenticated',
      });
      return;
    }

    const currentUserResult = await query(
      'SELECT id, email, name, phone, role, created_at, invited_by FROM users WHERE id = $1',
      [req.user.id],
    );

    if (currentUserResult.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    const currentUser = currentUserResult.rows[0];

    if (currentUser.invited_by === null) {
      res.status(200).json({
        success: true,
        data: {
          id: currentUser.id,
          email: currentUser.email,
          name: currentUser.name,
          phone: currentUser.phone,
          role: currentUser.role,
          joinDate: currentUser.created_at,
        },
        message: 'User is a team leader',
      });
      return;
    }

    const result = await query(
      `SELECT id, email, name, phone, role, created_at
       FROM users
       WHERE id = $1`,
      [currentUser.invited_by],
    );

    if (result.rows.length === 0) {
      res.status(200).json({
        success: true,
        data: null,
        message: 'Team leader not found',
      });
      return;
    }

    const leader = result.rows[0];

    res.status(200).json({
      success: true,
      data: {
        id: leader.id,
        email: leader.email,
        name: leader.name,
        phone: leader.phone,
        role: leader.role,
        joinDate: leader.created_at,
      },
    });
  } catch (error) {
    console.error('Get team leader error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching team leader',
    });
  }
};
