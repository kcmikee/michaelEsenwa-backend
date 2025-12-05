import { randomUUID } from 'crypto';

// Mock for uuid package that uses Node's built-in crypto for real UUID generation
export const v4 = () => randomUUID();
