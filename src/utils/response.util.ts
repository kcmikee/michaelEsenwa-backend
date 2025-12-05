import { Response } from 'express';

export const successResponse = (
  res: Response,
  data: any,
  statusCode: number = 200,
) => {
  return res.status(statusCode).json({
    success: true,
    data,
  });
};

export const errorResponse = (
  res: Response,
  message: string,
  statusCode: number = 500,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

export const validationErrorResponse = (res: Response, errors: any[]) => {
  return res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors,
  });
};
