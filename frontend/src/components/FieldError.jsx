export default function FieldError({ errors, name }) {
  const item = errors?.find((error) => error.field === name);
  if (!item) return null;
  return <p className="field-error">{item.message}</p>;
}
