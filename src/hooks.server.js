export const handleError = ({ error, event, status }) => {
  console.error(status, event.url.pathname, error);
  // puts the stack on the error page: never deploy this
  return { message: error instanceof Error ? (error.stack ?? error.message) : String(error) };
};