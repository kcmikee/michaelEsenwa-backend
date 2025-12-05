import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const apiPrefix = process.env.API_PREFIX || '/api';
const serverUrl =
  process.env.SERVER_URL || `http://localhost:${process.env.PORT || 3300}`;

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Team Management API',
      version: '1.0.0',
      description:
        'API documentation for the Team Management backend (auth, invitations, team, tasks).',
    },
    servers: [
      {
        url: `${serverUrl}${apiPrefix === '/' ? '' : apiPrefix}`,
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        AuthLoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password' },
          },
        },
        AuthRegisterRequest: {
          type: 'object',
          required: ['email', 'password', 'name'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password' },
            name: { type: 'string' },
            phone: { type: 'string' },
            inviteCode: { type: 'string' },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            email: { type: 'string', format: 'email' },
            name: { type: 'string' },
            phone: { type: 'string' },
            role: { type: 'string', enum: ['leader', 'member'] },
            invitedBy: { type: 'integer', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            token: { type: 'string' },
            user: { $ref: '#/components/schemas/User' },
          },
        },
        Invitation: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            recipientPhone: { type: 'string' },
            recipientEmail: { type: 'string', format: 'email', nullable: true },
            recipientName: { type: 'string', nullable: true },
            status: {
              type: 'string',
              enum: ['pending', 'accepted', 'declined'],
            },
            inviteLink: { type: 'string' },
            sentAt: { type: 'string', format: 'date-time' },
            respondedAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
            },
          },
        },
        Task: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            title: { type: 'string' },
            description: { type: 'string', nullable: true },
            assignedBy: { type: 'integer' },
            assignedByName: { type: 'string', nullable: true },
            assignedTo: { type: 'integer' },
            assignedToName: { type: 'string', nullable: true },
            status: {
              type: 'string',
              enum: ['pending', 'in_progress', 'completed'],
            },
            dueDate: { type: 'string', format: 'date-time', nullable: true },
            completedAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
            },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        TeamMember: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            email: { type: 'string', format: 'email' },
            name: { type: 'string' },
            phone: { type: 'string', nullable: true },
            role: { type: 'string' },
            joinDate: { type: 'string', format: 'date-time' },
            tasksCompleted: { type: 'integer' },
            tasksTotal: { type: 'integer' },
          },
        },
        TeamStats: {
          type: 'object',
          properties: {
            totalMembers: { type: 'integer' },
            activeMembers: { type: 'integer' },
            totalTasks: { type: 'integer' },
            completedTasks: { type: 'integer' },
            completionRate: { type: 'number' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  // Include TypeScript route/controller files for JSDoc annotations
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

export const specs = swaggerJsdoc(options);
export { swaggerUi };
