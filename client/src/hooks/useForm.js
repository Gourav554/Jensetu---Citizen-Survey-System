import { useEffect, useRef, useState } from 'react';
import { validate } from '../utils/validators.js';

// Form state, checks, submission and server errors.
// Returns `form` for <Form> and bind(name), which returns the props of a field.
// rules check single fields. check(values) returns extra errors, such as { 'members.0.fullName': code }.
export default function useForm({ initialValues, rules = {}, check, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef(null);

  // After a failed submit, take the person to the first field that needs attention.
  useEffect(() => {
    if (failedAttempts > 0) formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [failedAttempts]);

  function showErrors(found) {
    setErrors(found);
    setFailedAttempts((count) => count + 1);
  }

  // Editing a field clears its error; it is checked again on submit. For a nested value, errorKey
  // says which part changed: errors at that key and below it are cleared.
  function setValue(name, value, errorKey = name) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => key !== errorKey && !key.startsWith(`${errorKey}.`),
        ),
      ),
    );
  }

  const bind = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => setValue(name, event.target.value),
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const found = { ...validate(values, rules), ...check?.(values) };
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(values, { reset: () => setValues(initialValues) });
    } catch (error) {
      const known = {};
      for (const { field, code } of error.details ?? []) {
        if (field?.split('.')[0] in values && code) known[field] ??= code;
      }
      if (Object.keys(known).length > 0) showErrors(known);
      else setFormError(error);
    } finally {
      setSubmitting(false);
    }
  }

  return { values, errors, setValue, bind, form: { formRef, onSubmit: handleSubmit, formError, submitting } };
}
