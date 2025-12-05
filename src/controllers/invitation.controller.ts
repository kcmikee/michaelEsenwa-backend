import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { AuthRequest, CreateInvitationRequest } from '../types';

export const createInvitation = async (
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

    const {
      recipientPhone,
      recipientEmail,
      recipientName,
    }: CreateInvitationRequest = req.body;

    if (!recipientPhone) {
      res.status(400).json({
        success: false,
        message: 'Recipient phone number is required',
      });
      return;
    }

    const inviteCode = uuidv4();
    const inviteLink = `teamapp://register?inviteCode=${inviteCode}`;

    const result = await query(
      `INSERT INTO invitations (inviter_id, recipient_phone, recipient_email, recipient_name, invite_link, status) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *`,
      [
        req.user.id,
        recipientPhone,
        recipientEmail,
        recipientName,
        inviteLink,
        'pending',
      ],
    );

    const invitation = result.rows[0];

    res.status(201).json({
      success: true,
      data: {
        id: invitation.id,
        recipientPhone: invitation.recipient_phone,
        recipientEmail: invitation.recipient_email,
        recipientName: invitation.recipient_name,
        status: invitation.status,
        inviteLink: invitation.invite_link,
        sentAt: invitation.sent_at,
      },
    });
  } catch (error) {
    console.error('Create invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating invitation',
    });
  }
};

export const getInvitations = async (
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
      `SELECT * FROM invitations WHERE inviter_id = $1 ORDER BY sent_at DESC`,
      [req.user.id],
    );

    const invitations = result.rows.map((inv) => ({
      id: inv.id,
      recipientPhone: inv.recipient_phone,
      recipientEmail: inv.recipient_email,
      recipientName: inv.recipient_name,
      status: inv.status,
      inviteLink: inv.invite_link,
      sentAt: inv.sent_at,
      respondedAt: inv.responded_at,
    }));

    res.status(200).json({
      success: true,
      data: invitations,
    });
  } catch (error) {
    console.error('Get invitations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching invitations',
    });
  }
};

export const acceptInvitation = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await query(
      `UPDATE invitations 
       SET status = $1, responded_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING *`,
      ['accepted', id],
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Invitation not found',
      });
      return;
    }

    const invitation = result.rows[0];

    res.status(200).json({
      success: true,
      data: {
        id: invitation.id,
        status: invitation.status,
        respondedAt: invitation.responded_at,
      },
    });
  } catch (error) {
    console.error('Accept invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error accepting invitation',
    });
  }
};

export const declineInvitation = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await query(
      `UPDATE invitations 
       SET status = $1, responded_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING *`,
      ['declined', id],
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Invitation not found',
      });
      return;
    }

    const invitation = result.rows[0];

    res.status(200).json({
      success: true,
      data: {
        id: invitation.id,
        status: invitation.status,
        respondedAt: invitation.responded_at,
      },
    });
  } catch (error) {
    console.error('Decline invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error declining invitation',
    });
  }
};
