import { Response } from 'express';
import { query } from '../config/database';
import { AuthRequest, CreateTaskRequest, UpdateTaskRequest } from '../types';

export const createTask = async (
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

    const { title, description, assignedTo, dueDate }: CreateTaskRequest =
      req.body;

    if (!title || !assignedTo) {
      res.status(400).json({
        success: false,
        message: 'Title and assignedTo are required',
      });
      return;
    }

    if (assignedTo !== req.user.id) {
      const memberCheck = await query(
        'SELECT id, name FROM users WHERE id = $1 AND invited_by = $2',
        [assignedTo, req.user.id],
      );

      if (memberCheck.rows.length === 0) {
        res.status(403).json({
          success: false,
          message: 'You can only assign tasks to yourself or your team members',
        });
        return;
      }
    }

    const result = await query(
      `INSERT INTO tasks (title, description, assigned_by, assigned_to, due_date, status) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *`,
      [title, description, req.user.id, assignedTo, dueDate, 'pending'],
    );

    const task = result.rows[0];

    if (assignedTo !== req.user.id) {
      const memberResult = await query('SELECT name FROM users WHERE id = $1', [
        assignedTo,
      ]);
      const memberName = memberResult.rows[0]?.name || 'Team member';

      await query(
        `INSERT INTO activities (type, user_id, user_name, description) 
         VALUES ($1, $2, $3, $4)`,
        [
          'task_assigned',
          assignedTo,
          memberName,
          `Task "${title}" assigned to ${memberName}`,
        ],
      );
    }

    res.status(201).json({
      success: true,
      data: {
        id: task.id,
        title: task.title,
        description: task.description,
        assignedBy: task.assigned_by,
        assignedTo: task.assigned_to,
        status: task.status,
        dueDate: task.due_date,
        createdAt: task.created_at,
      },
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating task',
    });
  }
};

export const getTasks = async (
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

    const { assignedTo, status } = req.query;

    let queryText = `
      SELECT t.*, 
        u1.name as assigned_by_name,
        u2.name as assigned_to_name
      FROM tasks t
      LEFT JOIN users u1 ON t.assigned_by = u1.id
      LEFT JOIN users u2 ON t.assigned_to = u2.id
      WHERE (t.assigned_by = $1 OR t.assigned_to = $1)
    `;
    const params: any[] = [req.user.id];

    if (assignedTo) {
      params.push(assignedTo);
      queryText += ` AND t.assigned_to = $${params.length}`;
    }

    if (status) {
      params.push(status);
      queryText += ` AND t.status = $${params.length}`;
    }

    queryText += ' ORDER BY t.created_at DESC';

    const result = await query(queryText, params);

    const tasks = result.rows.map((task) => ({
      id: task.id,
      title: task.title,
      description: task.description,
      assignedBy: task.assigned_by,
      assignedByName: task.assigned_by_name,
      assignedTo: task.assigned_to,
      assignedToName: task.assigned_to_name,
      status: task.status,
      dueDate: task.due_date,
      completedAt: task.completed_at,
      createdAt: task.created_at,
      updatedAt: task.updated_at,
    }));

    res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tasks',
    });
  }
};

export const updateTask = async (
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

    const { id } = req.params;
    const { title, description, status, dueDate }: UpdateTaskRequest = req.body;

    const taskCheck = await query('SELECT * FROM tasks WHERE id = $1', [id]);

    if (taskCheck.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Task not found',
      });
      return;
    }

    const task = taskCheck.rows[0];

    if (task.assigned_by !== req.user.id && task.assigned_to !== req.user.id) {
      res.status(403).json({
        success: false,
        message: 'You do not have permission to update this task',
      });
      return;
    }

    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (title !== undefined) {
      params.push(title);
      updates.push(`title = $${paramCount++}`);
    }

    if (description !== undefined) {
      params.push(description);
      updates.push(`description = $${paramCount++}`);
    }

    if (status !== undefined) {
      params.push(status);
      updates.push(`status = $${paramCount++}`);

      if (status === 'completed') {
        updates.push(`completed_at = CURRENT_TIMESTAMP`);
      }
    }

    if (dueDate !== undefined) {
      params.push(dueDate);
      updates.push(`due_date = $${paramCount++}`);
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(id);

    const result = await query(
      `UPDATE tasks SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      params,
    );

    const updatedTask = result.rows[0];

    if (status === 'completed') {
      const userResult = await query('SELECT name FROM users WHERE id = $1', [
        task.assigned_to,
      ]);
      const userName = userResult.rows[0]?.name || 'Team member';

      await query(
        `INSERT INTO activities (type, user_id, user_name, description) 
         VALUES ($1, $2, $3, $4)`,
        [
          'task_completed',
          task.assigned_to,
          userName,
          `${userName} completed task "${task.title}"`,
        ],
      );
    }

    res.status(200).json({
      success: true,
      data: {
        id: updatedTask.id,
        title: updatedTask.title,
        description: updatedTask.description,
        assignedBy: updatedTask.assigned_by,
        assignedTo: updatedTask.assigned_to,
        status: updatedTask.status,
        dueDate: updatedTask.due_date,
        completedAt: updatedTask.completed_at,
        createdAt: updatedTask.created_at,
        updatedAt: updatedTask.updated_at,
      },
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating task',
    });
  }
};

export const deleteTask = async (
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

    const { id } = req.params;

    const taskCheck = await query(
      'SELECT * FROM tasks WHERE id = $1 AND assigned_by = $2',
      [id, req.user.id],
    );

    if (taskCheck.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Task not found or you do not have permission to delete it',
      });
      return;
    }

    await query('DELETE FROM tasks WHERE id = $1', [id]);

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting task',
    });
  }
};
