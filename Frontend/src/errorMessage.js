// The text to show for an error answer of the API: the first validation problem if there is one
export const errorMessage = (json) =>
  json.errors?.[0]?.msg || json.message || "Something went wrong";
