export const handleError = ({ error, event, status, message }) => {
  console.error(status, event.url.pathname, error);
  return { message };
};