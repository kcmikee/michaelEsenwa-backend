export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): boolean => {
  // Minimum 8 characters
  return password.length >= 8;
};

export const validatePhone = (phone: string): boolean => {
  // Basic phone validation - allows digits, spaces, dashes, parentheses, and +
  const phoneRegex =
    /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

export const sanitizePhone = (phone: string): string => {
  // Remove all non-digit characters except +
  return phone.replace(/[^\d+]/g, '');
};

export const validateTaskStatus = (status: string): boolean => {
  const validStatuses = ['pending', 'in_progress', 'completed'];
  return validStatuses.includes(status);
};

export const validateInvitationStatus = (status: string): boolean => {
  const validStatuses = ['pending', 'accepted', 'declined'];
  return validStatuses.includes(status);
};

export const validateRole = (role: string): boolean => {
  const validRoles = ['leader', 'member'];
  return validRoles.includes(role);
};
