import { useState } from 'react';

/**
 * A custom hook for managing form state, validation, and submission.
 *
 * @param {object} initialValues - The initial values for the form fields.
 * @param {function} onSubmit - The callback function to execute on form submission.
 * @param {function} [validate] - An optional function to validate form values.
 * @returns {object} An object containing form state and handlers.
 */
export function useForm(initialValues, onSubmit, validate) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setValues(prevValues => ({
      ...prevValues,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    // Optional: Add validation logic here using the `validate` function
    // setErrors(validate(values));
    onSubmit(values);
  };

  return { values, errors, isSubmitting, handleChange, handleSubmit, setValues };
}